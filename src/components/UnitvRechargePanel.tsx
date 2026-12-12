import { useEffect, useMemo, useRef, useState } from "react";
import { XPRIME_PROFIT_PER_SALE } from "@/lib/xprime";
import { Button } from "@/components/ui/button";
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
  Zap, CalendarDays, ChevronDown, ChevronUp, RefreshCw, ShoppingCart,
  Lock, Pencil, Check, X,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateBR } from "@/types/client";

interface Props {
  product?: "UNITV" | "XPRIME";
  monthlySales?: number;
  recharges: Recharge[];
  clients: Client[];
  onAddRecharge: () => void;
  onCloseRecharge: (
    id: string, vendas: number, diasParaFechar: number,
    receita: number, investimento: number, lucro: number
  ) => Promise<void>;
  onUpdateProgress: (id: string, atual: number, total: number) => Promise<boolean>;
}

const CREDITOS_POR_CICLO = 10;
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

export function UnitvRechargePanel({ recharges, clients, onAddRecharge, onCloseRecharge, onUpdateProgress, product = "UNITV", monthlySales = 0 }: Props) {
  const isXprime = product === "XPRIME";
  const productName = isXprime ? "Xprime TV" : "UniTV";
  const LUCRO_POR_VENDA = isXprime ? XPRIME_PROFIT_PER_SALE : 24.5;
  const today = isXprime ? new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" })) : new Date();
  const currentMonth = today.getMonth() + 1;
  const currentYear = today.getFullYear();
  const closingRef = useRef(false);
  const savingRef = useRef(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [editingProgress, setEditingProgress] = useState(false);
  const [editCurrent, setEditCurrent] = useState("");
  const [editTotal, setEditTotal] = useState("");

  const stats = useMemo(() => {
    const cicloAtual = recharges.find((r) => !r.cicloFechado);

    let diasDesdeRecarga = 0;
    if (cicloAtual) {
      const recargaDate = new Date(cicloAtual.dataRecarga + "T00:00:00");
      diasDesdeRecarga = Math.max(1, Math.floor(
        (today.getTime() - recargaDate.getTime()) / (1000 * 60 * 60 * 24)
      ));
    }

    // Single source of truth: the DB row of the open cycle.
    const totalCiclo = cicloAtual?.quantidadeCreditos ?? CREDITOS_POR_CICLO;
    const progressoAtual = cicloAtual?.vendasNoCiclo ?? 0;

    const ciclosFechadosMes = recharges.filter(
      (r) => r.cicloFechado && r.mesReferencia === currentMonth && r.anoReferencia === currentYear
    );

    const totalVendasMes = isXprime ? monthlySales : clients.filter((c) => {
      const painel = c.painel?.toUpperCase() ?? "UNITV";
      if (painel !== "UNITV") return false;
      const criado = new Date(c.createdAt);
      return criado.getFullYear() === currentYear && criado.getMonth() + 1 === currentMonth;
    }).length;

    const lucroMes = totalVendasMes * LUCRO_POR_VENDA;
    const projecaoAnual = lucroMes * 12;

    const diasPorCiclo = ciclosFechadosMes.filter((r) => r.diasParaFechar != null);
    const mediaDias =
      diasPorCiclo.length > 0
        ? Math.round(diasPorCiclo.reduce((s, r) => s + (r.diasParaFechar ?? 0), 0) / diasPorCiclo.length)
        : null;

    return {
      cicloAtual,
      progressoAtual,
      totalCiclo,
      diasDesdeRecarga,
      ciclosFechados: ciclosFechadosMes.length,
      totalVendasMes,
      lucroMes,
      projecaoAnual,
      mediaDias,
    };
  }, [recharges, clients, currentMonth, currentYear, isXprime, monthlySales, LUCRO_POR_VENDA]);

  // Initialize edit fields when opening editor — always from DB-backed stats
  useEffect(() => {
    if (editingProgress) {
      setEditCurrent(String(stats.progressoAtual));
      setEditTotal(String(stats.totalCiclo));
    }
  }, [editingProgress]);

  const saveProgressEdit = async () => {
    if (!stats.cicloAtual && !isXprime) {
      toast.error("Nenhum ciclo aberto para editar.");
      return;
    }
    const cur = parseInt(editCurrent, 10);
    const tot = parseInt(editTotal, 10);
    if (isNaN(cur) || isNaN(tot) || cur < 0 || tot < 1 || cur > tot) {
      toast.error("Valores inválidos. O atual deve ser ≥ 0 e ≤ total.");
      return;
    }
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      const ok = await onUpdateProgress(stats.cicloAtual?.id ?? "new", cur, tot);
      if (ok) {
        setEditingProgress(false);
        toast.success(`Progresso salvo: ${cur}/${tot}`);
      }
    } finally {
      savingRef.current = false;
    }
  };

  // "Registrar Recarga" — only when ciclo completo
  const handleRegistrarRecarga = async () => {
    if (!stats.cicloAtual) {
      await onAddRecharge();
      return;
    }
    if (stats.progressoAtual < stats.totalCiclo) {
      toast.warning(
        `Você ainda não completou ${stats.totalCiclo} vendas. (${stats.progressoAtual}/${stats.totalCiclo})`,
        { duration: 4000 }
      );
      return;
    }
    if (closingRef.current) return;
    closingRef.current = true;
    try {
      const vendas = stats.progressoAtual;
      const lucroProporcional = vendas * LUCRO_POR_VENDA;
      await onCloseRecharge(
        stats.cicloAtual.id,
        vendas,
        stats.diasDesdeRecarga,
        0,
        isXprime ? 0 : INVESTIMENTO_POR_CICLO,
        lucroProporcional
      );
      toast.success(`✅ Ciclo fechado: ${vendas} × R$ ${LUCRO_POR_VENDA} = R$ ${lucroProporcional.toLocaleString("pt-BR")}`, { duration: 3000 });
      await onAddRecharge();
    } catch {
      toast.error("Não foi possível concluir a operação do ciclo.");
    } finally {
      closingRef.current = false;
    }
  };

  // "Fechar Ciclo" manual — fecha mesmo incompleto, lucro proporcional
  const handleFecharCicloManual = async () => {
    if (!stats.cicloAtual) {
      toast.error("Nenhum ciclo aberto para fechar.");
      return;
    }
    if (closingRef.current) return;
    closingRef.current = true;
    try {
      const vendas = stats.progressoAtual;
      const lucroProporcional = vendas * LUCRO_POR_VENDA;
      await onCloseRecharge(
        stats.cicloAtual.id,
        vendas,
        stats.diasDesdeRecarga,
        0,
        isXprime ? 0 : INVESTIMENTO_POR_CICLO,
        lucroProporcional
      );
      toast.success(
        `🔒 Ciclo fechado: ${vendas} venda${vendas !== 1 ? "s" : ""} · R$ ${lucroProporcional.toLocaleString("pt-BR")}`,
        { duration: 3500 }
      );
      await onAddRecharge();
    } catch {
      toast.error("Não foi possível concluir a operação do ciclo.");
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

  const displayedSales = isXprime ? monthlySales : stats.progressoAtual;
  const progressPct = Math.min((stats.progressoAtual / stats.totalCiclo) * 100, 100);
  const isReady = stats.progressoAtual >= stats.totalCiclo;

  return (
    <div className="card-gradient border border-border rounded-xl overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-violet-400/10 border border-violet-400/20 flex items-center justify-center">
            <Zap className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">⚡ Controle de Ciclo — {productName}</h3>
            <p className="text-muted-foreground text-[10px]">
              {CREDITOS_POR_CICLO} clientes = 1 ciclo · Lucro proporcional: R$ {LUCRO_POR_VENDA.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/venda
            </p>
          </div>
        </div>

        {/* Action buttons (lado a lado) */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Registrar Recarga — VERDE */}
          {stats.cicloAtual ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="cycle" size="cycle"
                  className="
                    relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold
                    transition-all duration-150 cursor-pointer select-none
                    shadow-md hover:shadow-lg active:scale-95
                    bg-emerald-500 hover:bg-emerald-400 text-white shadow-emerald-500/30
                  "
                >
                  <RefreshCw className="w-4 h-4" />
                  Registrar Recarga
                  {isReady && (
                    <span className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-emerald-300 animate-ping" />
                  )}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {isReady ? "Registrar Recarga e fechar ciclo?" : "Ciclo incompleto"}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                                          {isReady
                        ? `O ciclo será fechado com lucro de R$ ${(stats.progressoAtual * LUCRO_POR_VENDA).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${stats.progressoAtual} × R$ ${LUCRO_POR_VENDA.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}). Um novo ciclo será iniciado automaticamente.`
                      : `Você tem ${stats.progressoAtual} de ${stats.totalCiclo} clientes necessários. Para fechar incompleto, use o botão "Fechar ciclo".`}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  {isReady && (
                    <AlertDialogAction onClick={handleRegistrarRecarga}>
                      Confirmar Recarga
                    </AlertDialogAction>
                  )}
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="cycle" size="cycle" className="
                  flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400
                  text-white text-sm font-bold shadow-md shadow-emerald-500/30
                  hover:shadow-lg transition-all duration-150 active:scale-95 cursor-pointer
                ">
                  <RefreshCw className="w-4 h-4" />
                  Registrar Recarga
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Registrar Recarga de Créditos</AlertDialogTitle>
                  <AlertDialogDescription>
                    Isso iniciará um novo ciclo. Os próximos {CREDITOS_POR_CICLO} clientes {productName} cadastrados serão contados.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={onAddRecharge}>Confirmar Recarga</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {/* Fechar Ciclo — ROXO (manual, qualquer quantidade) */}
          {stats.cicloAtual && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="cycle" size="cycle" className="
                  flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500
                  text-white text-sm font-bold shadow-md shadow-violet-600/30
                  hover:shadow-lg transition-all duration-150 active:scale-95 cursor-pointer
                ">
                  <Lock className="w-4 h-4" />
                  Fechar ciclo
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Fechar ciclo manualmente?</AlertDialogTitle>
                  <AlertDialogDescription>
                    O ciclo será fechado com {stats.progressoAtual} venda{stats.progressoAtual !== 1 ? "s" : ""}.
                    {" "}Um lucro proporcional de{" "}
                    <strong>R$ {(stats.progressoAtual * LUCRO_POR_VENDA).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                    {" "}({stats.progressoAtual} × R$ {LUCRO_POR_VENDA.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) {isXprime ? "será registrado no histórico Xprime, sem alterar os outros produtos." : "será adicionado ao Lucro do mês e ao histórico financeiro."} Um novo ciclo será iniciado automaticamente.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleFecharCicloManual}>
                    Confirmar fechamento
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Progress */}
        <ExplainableCard
          explanation={`Quantidade de vendas ${productName} desde a última recarga.`}
          className={`border rounded-lg p-4 flex flex-col gap-1 col-span-2 sm:col-span-1 ${
            isReady
              ? "bg-emerald-400/10 border-emerald-400/30"
              : "bg-violet-400/5 border-violet-400/20"
          }`}
        >
          <div className={`flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider font-medium ${isReady ? "text-emerald-400" : "text-violet-400"}`}>
            <span className="flex items-center gap-2">
              <Battery className="w-3.5 h-3.5" />
              Progresso
            </span>
            {(stats.cicloAtual || isXprime) && !editingProgress && (
              <Button variant="cycle" size="cycle"
                type="button"
                onClick={(e) => { e.stopPropagation(); setEditingProgress(true); }}
                className="text-muted-foreground hover:text-foreground transition-colors"
                title="Editar progresso"
              >
                <Pencil className="w-3 h-3" />
              </Button>
            )}
          </div>

          {editingProgress ? (
            <div className="flex flex-col gap-2 mt-1" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  value={editCurrent}
                  onChange={(e) => setEditCurrent(e.target.value)}
                  className="w-14 h-8 px-2 text-sm font-bold rounded-md bg-background border border-input text-foreground focus:outline-none focus:ring-2 focus:ring-violet-400"
                />
                <span className="text-foreground font-bold">/</span>
                <input
                  type="number"
                  min={1}
                  value={editTotal}
                  onChange={(e) => setEditTotal(e.target.value)}
                  className="w-14 h-8 px-2 text-sm font-bold rounded-md bg-background border border-input text-foreground focus:outline-none focus:ring-2 focus:ring-violet-400"
                />
                <Button variant="cycle" size="cycle"
                  type="button"
                  onClick={saveProgressEdit}
                  className="ml-1 w-7 h-7 flex items-center justify-center rounded-md bg-emerald-500 hover:bg-emerald-400 text-white transition-colors"
                  title="Salvar"
                >
                  <Check className="w-3.5 h-3.5" />
                </Button>
                <Button variant="cycle" size="cycle"
                  type="button"
                  onClick={() => setEditingProgress(false)}
                  className="w-7 h-7 flex items-center justify-center rounded-md bg-muted hover:bg-muted/70 text-muted-foreground transition-colors"
                  title="Cancelar"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground">Edite o valor atual e o total do ciclo</p>
            </div>
          ) : (
            <p className={`text-2xl font-bold ${isReady ? "text-emerald-400" : "text-foreground"}`}>
              {stats.cicloAtual || isXprime ? `${stats.progressoAtual}/${stats.totalCiclo}` : "—"}
            </p>
          )}

          {(stats.cicloAtual || isXprime) && !editingProgress && (
            <>
              <div className="w-full bg-muted/30 rounded-full h-2 mt-1">
                <div
                  className={`h-2 rounded-full transition-all duration-700 ${isReady ? "bg-emerald-400" : "bg-violet-400"}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground">
                {stats.diasDesdeRecarga} dia{stats.diasDesdeRecarga !== 1 ? "s" : ""} de ciclo
                {isReady && " · ✅ Pronto!"}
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
            Ciclos concluídos
          </div>
          <p className="text-2xl font-bold text-foreground">
            <AnimatedValue value={stats.ciclosFechados} prefix={isXprime ? "" : undefined} decimals={isXprime ? 0 : undefined} />
          </p>
          <p className="text-[10px] text-muted-foreground">neste mês</p>
        </ExplainableCard>

        {/* Lucro do mês — baseado APENAS no progresso do ciclo atual */}
        <ExplainableCard
          explanation={`Lucro ${isXprime ? "do mês" : "do ciclo atual"}: ${displayedSales} venda${displayedSales !== 1 ? "s" : ""} × R$${LUCRO_POR_VENDA.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} = R$${(displayedSales * LUCRO_POR_VENDA).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}. ${isXprime ? "Somente vendas e ajustes Xprime do mês atual." : "Reseta ao iniciar um novo ciclo."}`}
          className="bg-emerald-400/5 border border-emerald-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-emerald-400 text-[11px] uppercase tracking-wider font-medium">
            <DollarSign className="w-3.5 h-3.5" />
            Lucro do mês
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            R$ <AnimatedValue value={displayedSales * LUCRO_POR_VENDA} prefix={isXprime ? "" : undefined} />
          </p>
          <p className="text-[10px] text-muted-foreground">
            {displayedSales} venda{displayedSales !== 1 ? "s" : ""} × R$ {LUCRO_POR_VENDA.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
            R$ <AnimatedValue value={stats.projecaoAnual} prefix={isXprime ? "" : undefined} />
          </p>
          <p className="text-[10px] text-muted-foreground">
            {stats.mediaDias ? `Média: ${stats.mediaDias}d/ciclo` : "lucro mensal × 12"}
          </p>
        </ExplainableCard>
      </div>

      {/* Monthly History */}
      <div className="border-t border-border">
        <Button variant="cycle" size="cycle"
          onClick={() => setHistoryOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/20 transition-colors uppercase tracking-widest"
        >
          <span className="flex items-center gap-2">
            <CalendarDays className="w-3.5 h-3.5" />
            Histórico de Ciclos
            {historyMonths.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-violet-400/20 text-violet-400 text-[10px] font-bold normal-case tracking-normal">
                {recharges.filter(r => r.cicloFechado).length}
              </span>
            )}
          </span>
          {historyOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </Button>

        {historyOpen && (
          <div className="px-4 pb-4 space-y-4 animate-fade-in">
            {historyMonths.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">Nenhum ciclo fechado ainda.</p>
            ) : (
              historyMonths.map((monthKey) => {
                const [m, y] = monthKey.split("/").map(Number);
                const monthName = `${MONTH_NAMES[m]} ${y}`;
                const cycles = groupedHistory[monthKey];
                const totalMonth = cycles.reduce(
                  (sum, r) => sum + (Number(r.lucro) || r.vendasNoCiclo * LUCRO_POR_VENDA),
                  0
                );
                return (
                  <div key={monthKey} className="bg-muted/10 border border-border rounded-lg overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-muted/20 border-b border-border">
                      <span className="text-xs font-bold text-foreground">{monthName}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground">{cycles.length} ciclo{cycles.length !== 1 ? "s" : ""}</span>
                        <span className="text-xs text-emerald-400 font-semibold">
                          R$ {totalMonth.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                    <div className="divide-y divide-border">
                      {cycles.map((r, idx) => {
                        const lucroCiclo = Number(r.lucro) || r.vendasNoCiclo * LUCRO_POR_VENDA;
                        return (
                          <div key={r.id} className="flex items-center justify-between px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-violet-400/20 text-violet-400 text-[10px] flex items-center justify-center font-bold">
                                {idx + 1}
                              </span>
                              <div className="flex flex-col">
                                <span className="text-xs text-foreground font-medium">Ciclo {idx + 1}</span>
                                {r.dataFechamento && (
                                  <span className="text-[10px] text-muted-foreground">{formatDateBR(r.dataFechamento)}</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-muted-foreground">
                                {r.vendasNoCiclo} cliente{r.vendasNoCiclo !== 1 ? "s" : ""} × R$ {LUCRO_POR_VENDA.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                              <span className="text-xs font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-md">
                                R$ {lucroCiclo.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Reference Table */}
      <div className="border-t border-border px-4 py-4">
        <div className="flex items-center gap-2 mb-3">
          <ShoppingCart className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-[11px] font-bold text-foreground uppercase tracking-widest">Referência</span>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
          {[5, 10, 20, 30].map((v) => (
            <div key={v} className="flex items-center justify-between bg-muted/20 border border-border rounded-md px-3 py-1.5">
              <span className="text-[11px] text-muted-foreground font-medium">{v} vendas</span>
              <span className="text-[11px] text-foreground font-bold">
                R$ {(v * LUCRO_POR_VENDA).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
