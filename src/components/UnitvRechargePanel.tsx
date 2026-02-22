import { useMemo } from "react";
import { Recharge } from "@/hooks/useRecharges";
import { Payment } from "@/hooks/usePayments";
import { AnimatedValue } from "@/components/AnimatedValue";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Battery, Repeat, TrendingUp, Timer, DollarSign, PlusCircle, Zap } from "lucide-react";

interface Props {
  recharges: Recharge[];
  payments: Payment[];
  onAddRecharge: () => void;
}

const CREDITOS_POR_CICLO = 10;
const LUCRO_POR_CICLO = 230;
const INVESTIMENTO_POR_CICLO = 120;
const RECEITA_POR_CICLO = 350;

export function UnitvRechargePanel({ recharges, payments, onAddRecharge }: Props) {
  const today = new Date();
  const currentMonth = today.getMonth() + 1;
  const currentYear = today.getFullYear();

  const stats = useMemo(() => {
    const ciclosFechadosMes = recharges.filter(
      (r) => r.cicloFechado && r.mesReferencia === currentMonth && r.anoReferencia === currentYear
    );

    // Find last open recharge (current cycle)
    const cicloAtual = recharges.find((r) => !r.cicloFechado);

    // Count UnitTV sales since last recharge
    let vendasDesdeRecarga = 0;
    if (cicloAtual) {
      vendasDesdeRecarga = payments.filter((p) => {
        const d = new Date(p.dataPagamento);
        return (
          d >= new Date(cicloAtual.dataRecarga) &&
          (p.painel?.toUpperCase() ?? "UNITV") === "UNITV"
        );
      }).length;
    }

    const diasDesdeRecarga = cicloAtual
      ? Math.floor((today.getTime() - new Date(cicloAtual.dataRecarga).getTime()) / (1000 * 60 * 60 * 24))
      : 0;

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
      vendasDesdeRecarga,
      diasDesdeRecarga,
      ciclosFechados: ciclosFechadosMes.length,
      lucroTotal,
      investimentoTotal,
      receitaTotal,
      mediaDias,
    };
  }, [recharges, payments, currentMonth, currentYear]);

  return (
    <div className="card-gradient border border-border rounded-xl overflow-hidden animate-fade-in">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-violet-400/10 border border-violet-400/20 flex items-center justify-center">
            <Zap className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">⚡ Controle de Ciclo — UnitTV</h3>
            <p className="text-muted-foreground text-[10px]">Baseado em recargas de créditos</p>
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
                Isso iniciará um novo ciclo com 10 créditos. As vendas serão contadas a partir de hoje.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={onAddRecharge}>Confirmar Recarga</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {/* Current cycle progress */}
        <div className="bg-violet-400/5 border border-violet-400/20 rounded-lg p-4 flex flex-col gap-1 col-span-2 sm:col-span-1">
          <div className="flex items-center gap-2 text-violet-400 text-[11px] uppercase tracking-wider font-medium">
            <Battery className="w-3.5 h-3.5" />
            Ciclo atual
          </div>
          <p className="text-2xl font-bold text-foreground">
            {stats.cicloAtual ? `${stats.vendasDesdeRecarga}/${CREDITOS_POR_CICLO}` : "—"}
          </p>
          {stats.cicloAtual && (
            <>
              <div className="w-full bg-muted/30 rounded-full h-2 mt-1">
                <div
                  className="bg-violet-400 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((stats.vendasDesdeRecarga / CREDITOS_POR_CICLO) * 100, 100)}%` }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground">{stats.diasDesdeRecarga} dias desde recarga</p>
            </>
          )}
          {!stats.cicloAtual && (
            <p className="text-[10px] text-muted-foreground">Registre uma recarga para iniciar</p>
          )}
        </div>

        <div className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <Repeat className="w-3.5 h-3.5" />
            Ciclos fechados
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.ciclosFechados}</p>
          <p className="text-[10px] text-muted-foreground">neste mês</p>
        </div>

        <div className="bg-emerald-400/5 border border-emerald-400/20 rounded-lg p-4 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-emerald-400 text-[11px] uppercase tracking-wider font-medium">
            <DollarSign className="w-3.5 h-3.5" />
            Lucro total
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            <AnimatedValue value={stats.lucroTotal} />
          </p>
          <p className="text-[10px] text-muted-foreground">Invest: R$ {stats.investimentoTotal}</p>
        </div>

        <div className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1">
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
        </div>
      </div>
    </div>
  );
}
