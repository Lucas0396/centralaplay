import { useMemo, useRef, useState } from "react";
import { Recharge } from "@/hooks/useRecharges";
import { Client } from "@/types/client";
import { AnimatedValue } from "@/components/AnimatedValue";
import { ExplainableCard } from "@/components/ExplainableCard";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Battery, Repeat, TrendingUp, DollarSign,
  PlusCircle, Zap, CalendarDays, ChevronDown, ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateBR } from "@/types/client";

interface Props {
  recharges: Recharge[];
  clients: Client[];
  onAddRecharge: () => void;
  onCloseRecharge: (
    id: string, vendas: number, diasParaFechar: number,
    receita: number, investimento: number, lucro: number
  ) => Promise<void>;
}

const CREDITOS_POR_CICLO = 10;
const LUCRO_POR_CICLO = 230;
const INVESTIMENTO_POR_CICLO = 120;

function groupByMonth(recharges: Recharge[]): Record<string, Recharge[]> {
  return recharges
    .filter((r) => r.cicloFechado)
    .reduce((acc, r) => {
      const key = `${String(r.mesReferencia).padStart(2, "0")}/${r.anoReferencia}`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(r);
      return acc;
    }, {} as Record<string, Recharge[]>);
}

const MONTH_NAMES = [
  "", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

export function UnitvRechargePanel({ recharges, clients, onAddRecharge, onCloseRecharge }: Props) {
  const today = new Date();
  const currentMonth = today.getMonth() + 1;
  const currentYear = today.getFullYear();
  const closingRef = useRef(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Count UNITV clients registered since last open recharge date
  const stats = useMemo(() => {
    const cicloAtual = recharges.find((r) => !r.cicloFechado);

    let progressoAtual = 0;
    let diasDesdeRecarga = 0;

    if (cicloAtual) {
      const recargaDate = new Date(cicloAtual.dataRecarga + "T00:00:00");
      const unitvClients = clients.filter((c) => {
        const painel = c.painel?.toUpperCase() ?? "UNITV";
        if (painel !== "UNITV") return false;
        const criado = new Date(c.createdAt);
        return criado >= recargaDate;
      });
      progressoAtual = unitvClients.length;
      diasDesdeRecarga = Math.max(1, Math.floor(
        (today.getTime() - recargaDate.getTime()) / (1000 * 60 * 60 * 24)
      ));
    }

    const ciclosFechadosMes = recharges.filter(
      (r) => r.cicloFechado && r.mesReferencia === currentMonth && r.anoReferencia === currentYear
    );

    const lucroMes = ciclosFechadosMes.length * LUCRO_POR_CICLO;
    const projecaoAnual = lucroMes * 12;

    const diasPorCiclo = ciclosFechadosMes.filter((r) => r.diasParaFechar != null);
    const mediaDias =
      diasPorCiclo.length > 0
        ? Math.round(diasPorCiclo.reduce((s, r) => s + (r.diasParaFechar ?? 0), 0) / diasPorCiclo.length)
        : null;

    return {
      cicloAtual,
      progressoAtual,
      diasDesdeRecarga,
      ciclosFechados: ciclosFechadosMes.length,
      lucroMes,
      projecaoAnual,
      mediaDias,
    };
  }, [recharges, clients, currentMonth, currentYear]);

  const handleCloseRecharge = async () => {
    if (!stats.cicloAtual) {
      toast.error("Nenhum ciclo aberto para fechar.");
      return;
    }
    if (stats.progressoAtual < CREDITOS_POR_CICLO) {
      toast.warning(
        `Você ainda não completou ${CREDITOS_POR_CICLO} vendas para fechar o ciclo. (${stats.progressoAtual}/${CREDITOS_POR_CICLO})`,
        { duration: 4000 }
      );
      return;
    }
    if (closingRef.current) return;
    closingRef.current = true;
    try {
      await onCloseRecharge(
        stats.cicloAtual.id,
        stats.progressoAtual,
        stats.diasDesdeRecarga,
        0,
        INVESTIMENTO_POR_CICLO,
        LUCRO_POR_CICLO
      );
      toast.success("✅ Ciclo fechado com sucesso!", { duration: 3000 });
      // Auto-open new cycle
      await onAddRecharge();
    } finally {
      closingRef.current = false;
    }
  };

  const groupedHistory = useMemo(() => groupByMonth(recharges), [recharges]);
  const historyMonths = Object.keys(groupedHistory).sort((a, b) => {
    const [ma, ya] = a.split("/").map(Number);
    const [mb, yb] = b.split("/").map(Number);
    return yb !== ya ? yb - ya : mb - ma;
  });

  const progressPct = Math.min((stats.progressoAtual / CREDITOS_POR_CICLO) * 100, 100);
  const isReady = stats.progressoAtual >= CREDITOS_POR_CICLO;

  return (
    <div className="card-gradient border border-border rounded-xl overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-violet-400/10 border border-violet-400/20 flex items-center justify-center">
            <Zap className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">⚡ Controle de Ciclo — UnitTV</h3>
            <p className="text-muted-foreground text-[10px]">
              {CREDITOS_POR_CICLO} clientes = 1 ciclo · Lucro fixo: R$ {LUCRO_POR_CICLO}/ciclo
            </p>
          </div>
        </div>

        {/* Action button — closes OR opens cycle */}
        {stats.cicloAtual ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                  isReady
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
                    : "bg-violet-500/10 border-violet-500/20 text-violet-400 hover:bg-violet-500/20"
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                {isReady ? "Fechar Ciclo & Nova Recarga" : `Fechar Ciclo (${stats.progressoAtual}/${CREDITOS_POR_CICLO})`}
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {isReady ? "Fechar ciclo e iniciar novo?" : "Ciclo incompleto"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {isReady
                    ? `O ciclo será fechado com lucro de R$ ${LUCRO_POR_CICLO}. Um novo ciclo será iniciado automaticamente.`
                    : `Você tem ${stats.progressoAtual} de ${CREDITOS_POR_CICLO} clientes necessários. Ainda não é possível fechar o ciclo.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                {isReady && (
                  <AlertDialogAction onClick={handleCloseRecharge}>
                    Confirmar Fechamento
                  </AlertDialogAction>
                )}
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-semibold hover:bg-violet-500/20 transition-colors">
                <PlusCircle className="w-3.5 h-3.5" />
                Registrar Recarga
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Registrar Recarga de Créditos</AlertDialogTitle>
                <AlertDialogDescription>
                  Isso iniciará um novo ciclo. Os próximos {CREDITOS_POR_CICLO} clientes UnitTV cadastrados serão contados.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={onAddRecharge}>Confirmar Recarga</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {/* KPI Cards */}
      <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Progress */}
        <ExplainableCard
          explanation="Quantidade de clientes UnitTV cadastrados desde a última recarga. Ao atingir 10, o botão 'Fechar Ciclo' libera o fechamento manual."
          className={`border rounded-lg p-4 flex flex-col gap-1 col-span-2 sm:col-span-1 ${
            isReady
              ? "bg-emerald-400/10 border-emerald-400/30"
              : "bg-violet-400/5 border-violet-400/20"
          }`}
        >
          <div className={`flex items-center gap-2 text-[11px] uppercase tracking-wider font-medium ${isReady ? "text-emerald-400" : "text-violet-400"}`}>
            <Battery className="w-3.5 h-3.5" />
            Progresso
          </div>
          <p className={`text-2xl font-bold ${isReady ? "text-emerald-400" : "text-foreground"}`}>
            {stats.cicloAtual ? `${stats.progressoAtual}/${CREDITOS_POR_CICLO}` : "—"}
          </p>
          {stats.cicloAtual && (
            <>
              <div className="w-full bg-muted/30 rounded-full h-2 mt-1">
                <div
                  className={`h-2 rounded-full transition-all duration-700 ${isReady ? "bg-emerald-400" : "bg-violet-400"}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground">
                {stats.diasDesdeRecarga} dia{stats.diasDesdeRecarga !== 1 ? "s" : ""} de ciclo
                {isReady && " · ✅ Pronto para fechar!"}
              </p>
            </>
          )}
          {!stats.cicloAtual && (
            <p className="text-[10px] text-muted-foreground">Registre uma recarga para iniciar</p>
          )}
        </ExplainableCard>

        {/* Ciclos fechados */}
        <ExplainableCard
          explanation="Ciclos completados e fechados manualmente neste mês (cada ciclo = 10 clientes)."
          className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <Repeat className="w-3.5 h-3.5" />
            Ciclos fechados
          </div>
          <p className="text-2xl font-bold text-foreground">
            <AnimatedValue value={stats.ciclosFechados} />
          </p>
          <p className="text-[10px] text-muted-foreground">neste mês</p>
        </ExplainableCard>

        {/* Lucro do mês */}
        <ExplainableCard
          explanation={`Lucro acumulado no mês. R$ ${LUCRO_POR_CICLO} fixo por ciclo fechado.`}
          className="bg-emerald-400/5 border border-emerald-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-emerald-400 text-[11px] uppercase tracking-wider font-medium">
            <DollarSign className="w-3.5 h-3.5" />
            Lucro do mês
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            <AnimatedValue value={stats.lucroMes} />
          </p>
          <p className="text-[10px] text-muted-foreground">
            {stats.ciclosFechados} ciclo{stats.ciclosFechados !== 1 ? "s" : ""} × R$ {LUCRO_POR_CICLO}
          </p>
        </ExplainableCard>

        {/* Projeção anual */}
        <ExplainableCard
          explanation="Projeção: Lucro do mês atual × 12 meses."
          className="bg-cyan-400/5 border border-cyan-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-cyan-400 text-[11px] uppercase tracking-wider font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            Projeção anual
          </div>
          <p className="text-2xl font-bold text-foreground">
            <AnimatedValue value={stats.projecaoAnual} />
          </p>
          <p className="text-[10px] text-muted-foreground">
            {stats.mediaDias ? `Média: ${stats.mediaDias}d/ciclo` : "baseado no mês atual"}
          </p>
        </ExplainableCard>
      </div>

      {/* Monthly History */}
      <div className="border-t border-border">
        <button
          onClick={() => setHistoryOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/20 transition-colors uppercase tracking-widest"
        >
          <span className="flex items-center gap-2">
            <CalendarDays className="w-3.5 h-3.5" />
            Histórico de Ciclos
          </span>
          {historyOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {historyOpen && (
          <div className="px-4 pb-4 space-y-4 animate-fade-in">
            {historyMonths.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">Nenhum ciclo fechado ainda.</p>
            ) : (
              historyMonths.map((monthKey) => {
                const [m, y] = monthKey.split("/").map(Number);
                const monthName = `${MONTH_NAMES[m]} ${y}`;
                const cycles = groupedHistory[monthKey];
                const totalMonth = cycles.length * LUCRO_POR_CICLO;
                return (
                  <div key={monthKey} className="bg-muted/10 border border-border rounded-lg overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-muted/20 border-b border-border">
                      <span className="text-xs font-bold text-foreground">{monthName}</span>
                      <span className="text-xs text-emerald-400 font-semibold">
                        R$ {totalMonth.toLocaleString("pt-BR")}
                      </span>
                    </div>
                    <div className="divide-y divide-border">
                      {cycles.map((r, idx) => (
                        <div key={r.id} className="flex items-center justify-between px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-violet-400/20 text-violet-400 text-[10px] flex items-center justify-center font-bold">
                              {idx + 1}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              Ciclo {idx + 1}
                              {r.dataFechamento && (
                                <span className="ml-1 text-[10px]">· {formatDateBR(r.dataFechamento)}</span>
                              )}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-emerald-400">
                            R$ {LUCRO_POR_CICLO}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
