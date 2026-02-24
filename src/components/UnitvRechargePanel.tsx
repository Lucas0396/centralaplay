import { useMemo, useEffect, useRef } from "react";
import { Recharge } from "@/hooks/useRecharges";
import { Payment } from "@/hooks/usePayments";
import { PLAN_CONFIGS } from "@/types/client";
import { AnimatedValue } from "@/components/AnimatedValue";
import { ExplainableCard } from "@/components/ExplainableCard";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Battery, Repeat, TrendingUp, Timer, DollarSign, PlusCircle, Zap, Clock } from "lucide-react";
import { toast } from "sonner";

interface Props {
  recharges: Recharge[];
  payments: Payment[];
  onAddRecharge: () => void;
  onCloseRecharge: (id: string, vendas: number, diasParaFechar: number, receita: number, investimento: number, lucro: number) => Promise<void>;
}

const CREDITOS_POR_CICLO = 10;
const INVESTIMENTO_POR_CICLO = 120;

/** Get number of credits (months) consumed by a payment based on its plan */
function getCreditosFromPlano(plano: string | null): number {
  if (!plano) return 1;
  const config = PLAN_CONFIGS.UNITV.find((p) => p.nome === plano);
  if (!config) return 1;
  return Math.max(1, Math.round(config.duracaoDias / 31));
}

export function UnitvRechargePanel({ recharges, payments, onAddRecharge, onCloseRecharge }: Props) {
  const today = new Date();
  const currentMonth = today.getMonth() + 1;
  const currentYear = today.getFullYear();
  const closingRef = useRef<string | null>(null);

  const stats = useMemo(() => {
    const ciclosFechadosMes = recharges.filter(
      (r) => r.cicloFechado && r.mesReferencia === currentMonth && r.anoReferencia === currentYear
    );

    // Find last open recharge (current cycle)
    const cicloAtual = recharges.find((r) => !r.cicloFechado);

    // Count credits consumed since last recharge (NOT by month, but by recharge date)
    let creditosConsumidos = 0;
    let receitaCicloAtual = 0;
    let vendasCount = 0;
    let diasDesdeRecarga = 0;

    if (cicloAtual) {
      const recargaDate = new Date(cicloAtual.dataRecarga + "T00:00:00");

      const vendasDoCiclo = payments.filter((p) => {
        const d = new Date(p.dataPagamento);
        return (
          d >= recargaDate &&
          (p.painel?.toUpperCase() ?? "UNITV") === "UNITV"
        );
      });

      vendasCount = vendasDoCiclo.length;
      creditosConsumidos = vendasDoCiclo.reduce(
        (sum, p) => sum + getCreditosFromPlano(p.plano),
        0
      );
      receitaCicloAtual = vendasDoCiclo.reduce(
        (sum, p) => sum + p.valorPago,
        0
      );
      diasDesdeRecarga = Math.max(1, Math.floor(
        (today.getTime() - recargaDate.getTime()) / (1000 * 60 * 60 * 24)
      ));
    }

    // Cycle time estimation based on current cycle speed
    let tempoEstimado: number | null = null;
    if (cicloAtual && creditosConsumidos > 0 && diasDesdeRecarga > 0) {
      const mediaDiaria = creditosConsumidos / diasDesdeRecarga;
      const restantes = CREDITOS_POR_CICLO - creditosConsumidos;
      tempoEstimado = restantes > 0 ? Math.round(restantes / mediaDiaria) : 0;
    } else if (cicloAtual && creditosConsumidos === 0 && diasDesdeRecarga < 2) {
      // Less than 2 days of data, use default 1.5 credits/day
      tempoEstimado = Math.round(CREDITOS_POR_CICLO / 1.5);
    }

    const lucroTotal = ciclosFechadosMes.reduce((s, r) => s + r.lucro, 0);
    const investimentoTotal = ciclosFechadosMes.reduce((s, r) => s + r.investimento, 0);
    const receitaTotal = ciclosFechadosMes.reduce((s, r) => s + r.receita, 0);

    const diasPorCiclo = ciclosFechadosMes.filter((r) => r.diasParaFechar != null);
    const mediaDias =
      diasPorCiclo.length > 0
        ? Math.round(diasPorCiclo.reduce((s, r) => s + (r.diasParaFechar ?? 0), 0) / diasPorCiclo.length)
        : null;

    return {
      cicloAtual,
      creditosConsumidos,
      receitaCicloAtual,
      vendasCount,
      diasDesdeRecarga,
      ciclosFechados: ciclosFechadosMes.length,
      lucroTotal,
      investimentoTotal,
      receitaTotal,
      mediaDias,
      tempoEstimado,
    };
  }, [recharges, payments, currentMonth, currentYear]);

  // Auto-close cycle when credits reach threshold and auto-open new one
  useEffect(() => {
    if (
      stats.cicloAtual &&
      stats.creditosConsumidos >= CREDITOS_POR_CICLO &&
      closingRef.current !== stats.cicloAtual.id
    ) {
      closingRef.current = stats.cicloAtual.id;
      const lucro = stats.receitaCicloAtual - INVESTIMENTO_POR_CICLO;
      onCloseRecharge(
        stats.cicloAtual.id,
        stats.creditosConsumidos,
        stats.diasDesdeRecarga,
        stats.receitaCicloAtual,
        INVESTIMENTO_POR_CICLO,
        lucro
      ).then(() => {
        toast.success(`Ciclo fechado automaticamente! Lucro: R$ ${lucro.toFixed(0)}`);
        closingRef.current = null;
        // Auto-open new cycle
        onAddRecharge();
      });
    }
  }, [stats.cicloAtual, stats.creditosConsumidos, stats.receitaCicloAtual, stats.diasDesdeRecarga, onCloseRecharge, onAddRecharge]);

  return (
    <div className="card-gradient border border-border rounded-xl overflow-hidden animate-fade-in">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-violet-400/10 border border-violet-400/20 flex items-center justify-center">
            <Zap className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">⚡ Controle de Ciclo — UnitTV</h3>
            <p className="text-muted-foreground text-[10px]">Créditos por plano: Básico=1, Família=3, Gold=6, VIP=12 · Investimento: R$ {INVESTIMENTO_POR_CICLO}/ciclo</p>
          </div>
        </div>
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
                Isso iniciará um novo ciclo com {CREDITOS_POR_CICLO} créditos. As vendas serão contadas a partir de hoje.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={onAddRecharge}>Confirmar Recarga</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Current cycle progress - credits based */}
        <ExplainableCard
          explanation="Mostra quantos créditos foram consumidos no ciclo atual. Cada plano consome créditos proporcionais (Básico=1, Família=3, Gold=6, VIP=12)."
          className="bg-violet-400/5 border border-violet-400/20 rounded-lg p-4 flex flex-col gap-1 col-span-2 sm:col-span-1"
        >
          <div className="flex items-center gap-2 text-violet-400 text-[11px] uppercase tracking-wider font-medium">
            <Battery className="w-3.5 h-3.5" />
            Ciclo atual
          </div>
          <p className="text-2xl font-bold text-foreground">
            {stats.cicloAtual ? `${stats.creditosConsumidos}/${CREDITOS_POR_CICLO}` : "—"}
          </p>
          {stats.cicloAtual && (
            <>
              <div className="w-full bg-muted/30 rounded-full h-2 mt-1">
                <div
                  className="bg-violet-400 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((stats.creditosConsumidos / CREDITOS_POR_CICLO) * 100, 100)}%` }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground">
                {stats.diasDesdeRecarga} dias · {stats.vendasCount} venda{stats.vendasCount !== 1 ? "s" : ""} · Receita: R$ {stats.receitaCicloAtual.toFixed(0)}
              </p>
            </>
          )}
          {!stats.cicloAtual && (
            <p className="text-[10px] text-muted-foreground">Registre uma recarga para iniciar</p>
          )}
        </ExplainableCard>

        <ExplainableCard
          explanation="Quantidade de ciclos que foram completados (10 créditos cada) neste mês."
          className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <Repeat className="w-3.5 h-3.5" />
            Ciclos fechados
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.ciclosFechados}</p>
          <p className="text-[10px] text-muted-foreground">neste mês</p>
        </ExplainableCard>

        <ExplainableCard
          explanation="Lucro = receita real das vendas do ciclo − R$ 120 de investimento por ciclo. Varia conforme os planos vendidos."
          className="bg-emerald-400/5 border border-emerald-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-emerald-400 text-[11px] uppercase tracking-wider font-medium">
            <DollarSign className="w-3.5 h-3.5" />
            Lucro total
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            <AnimatedValue value={stats.lucroTotal} />
          </p>
          <p className="text-[10px] text-muted-foreground">Invest: R$ {stats.investimentoTotal} · Receita: R$ {stats.receitaTotal}</p>
        </ExplainableCard>

        <ExplainableCard
          explanation="Soma de toda a receita dos ciclos fechados neste mês, com a média de dias que cada ciclo levou para completar."
          className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            Receita total
          </div>
          <p className="text-2xl font-bold text-foreground">
            <AnimatedValue value={stats.receitaTotal} />
          </p>
          <p className="text-[10px] text-muted-foreground">
            {stats.mediaDias !== null ? (
              <span className="flex items-center gap-1">
                <Timer className="w-3 h-3" />
                Média: {stats.mediaDias}d/ciclo
              </span>
            ) : (
              "Aguardando dados"
            )}
          </p>
        </ExplainableCard>

        <ExplainableCard
          explanation="Estimativa baseada na velocidade real do ciclo atual. Calcula créditos por dia e projeta quantos dias faltam para completar 10 créditos."
          className="bg-cyan-400/5 border border-cyan-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-cyan-400 text-[11px] uppercase tracking-wider font-medium">
            <Clock className="w-3.5 h-3.5" />
            Tempo p/ ciclo
          </div>
          <p className="text-2xl font-bold text-foreground">
            {stats.tempoEstimado !== null ? `${stats.tempoEstimado}d` : "—"}
          </p>
          <p className="text-[10px] text-muted-foreground">
            {stats.tempoEstimado !== null
              ? stats.creditosConsumidos > 0
                ? `${(stats.creditosConsumidos / stats.diasDesdeRecarga).toFixed(1)} créd/dia`
                : "estimativa padrão"
              : "Aguardando dados"}
          </p>
        </ExplainableCard>
      </div>
    </div>
  );
}
