import { useMemo } from "react";
import { Recharge } from "@/hooks/useRecharges";
import { AnimatedValue } from "@/components/AnimatedValue";
import { ExplainableCard } from "@/components/ExplainableCard";
import { Rocket, TrendingUp, Target, Repeat, ShoppingCart } from "lucide-react";

interface UnitvProjectionCardProps {
  recharges: Recharge[];
}

const CREDITOS_POR_CICLO = 10;
const RECEITA_POR_CREDITO = 35;
const INVESTIMENTO_POR_CICLO = 120;
const LUCRO_POR_CICLO = RECEITA_POR_CREDITO * CREDITOS_POR_CICLO - INVESTIMENTO_POR_CICLO; // 230

export function UnitvProjectionCard({ recharges }: UnitvProjectionCardProps) {
  const today = new Date();
  const currentMonth = today.getMonth() + 1;
  const currentYear = today.getFullYear();

  const stats = useMemo(() => {
    // Ciclos fechados neste mês — única fonte de verdade: recharges
    const ciclosFechadosMes = recharges.filter(
      (r) => r.cicloFechado && r.mesReferencia === currentMonth && r.anoReferencia === currentYear
    );

    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    const ciclosMesAnterior = recharges.filter(
      (r) => r.cicloFechado && r.mesReferencia === prevMonth && r.anoReferencia === prevYear
    );

    const ciclosConcluidos = ciclosFechadosMes.length;
    const lucroMensal = ciclosConcluidos * LUCRO_POR_CICLO;
    const projecaoAnual = lucroMensal * 12;

    const lucroMesAnterior = ciclosMesAnterior.length * LUCRO_POR_CICLO;
    const crescimento = lucroMensal > lucroMesAnterior;
    const diferencaLucro = lucroMensal - lucroMesAnterior;
    const escalando = ciclosConcluidos > 5;

    // Progresso do ciclo atual (aberto)
    const cicloAtual = recharges.find((r) => !r.cicloFechado);
    const creditosRestantes = cicloAtual?.vendasNoCiclo ?? 0;

    return {
      ciclosConcluidos,
      creditosRestantes,
      lucroMensal,
      projecaoAnual,
      escalando,
      crescimento,
      diferencaLucro,
      ciclosMesAnterior: ciclosMesAnterior.length,
    };
  }, [recharges, currentMonth, currentYear]);

  return (
    <div className="card-gradient border border-border rounded-xl overflow-hidden animate-fade-in">
      <div className="p-4 border-b border-border flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-amber-400/10 border border-amber-400/20 flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">📈 Projeção de Ganhos — UnitTV</h3>
          <p className="text-muted-foreground text-[10px]">Base: {CREDITOS_POR_CICLO} clientes = R$ {INVESTIMENTO_POR_CICLO} investimento · R$ {LUCRO_POR_CICLO} lucro/ciclo</p>
        </div>
      </div>

      <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <ExplainableCard
          explanation="Ciclos completados e fechados manualmente neste mês (cada ciclo = 10 clientes UnitTV)."
          className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <Repeat className="w-3.5 h-3.5" />
            Ciclos concluídos
          </div>
          <p className="text-2xl font-bold text-foreground">
            <AnimatedValue value={stats.ciclosConcluidos} decimals={0} prefix="" />
          </p>
          <p className="text-[10px] text-muted-foreground">mês anterior: {stats.ciclosMesAnterior}</p>
        </ExplainableCard>

        <ExplainableCard
          explanation="O lucro do UnitTV é gerado por ciclo fechado manualmente. R$ 230 por ciclo."
          className="bg-emerald-400/5 border border-emerald-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-emerald-400 text-[11px] uppercase tracking-wider font-medium">
            <Target className="w-3.5 h-3.5" />
            Lucro do mês
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            R$ <AnimatedValue value={stats.lucroMensal} />
          </p>
          <p className="text-[10px] text-muted-foreground">
            {stats.ciclosConcluidos} ciclo{stats.ciclosConcluidos !== 1 ? "s" : ""} × R$ {LUCRO_POR_CICLO}
          </p>
        </ExplainableCard>

        <ExplainableCard
          explanation="Estimativa de quanto você pode lucrar no ano mantendo o ritmo atual de ciclos fechados."
          className="bg-amber-400/5 border border-amber-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-amber-400 text-[11px] uppercase tracking-wider font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            Projeção anual
          </div>
          <p className="text-2xl font-bold text-amber-400">
            R$ <AnimatedValue value={stats.projecaoAnual} />
          </p>
          <p className="text-[10px] text-muted-foreground">lucro mensal × 12</p>
        </ExplainableCard>

        <ExplainableCard
          explanation="Tabela de referência rápida de ciclos vs lucro."
          className="bg-muted/10 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <ShoppingCart className="w-3.5 h-3.5" />
            Referência
          </div>
          <div className="flex flex-col gap-0.5 mt-1">
            {[1, 2, 3, 5].map((c) => (
              <span key={c} className="text-[11px] text-muted-foreground">
                {c}× = <span className="text-foreground font-medium">R$ {(c * LUCRO_POR_CICLO).toLocaleString("pt-BR")}</span>
              </span>
            ))}
          </div>
        </ExplainableCard>
      </div>

      {(stats.diferencaLucro !== 0 || stats.escalando) && (
        <div className="px-4 pb-4 flex flex-wrap items-center gap-3">
          {stats.diferencaLucro !== 0 && (
            <div className={`text-xs rounded-lg px-3 py-2 border ${
              stats.crescimento
                ? "bg-emerald-400/5 border-emerald-400/20 text-emerald-400"
                : "bg-red-400/5 border-red-400/20 text-red-400"
            }`}>
              {stats.crescimento ? "📈" : "📉"} {stats.crescimento ? "Crescimento" : "Queda"} de R$ {Math.abs(stats.diferencaLucro)} vs mês anterior
            </div>
          )}
          {stats.escalando && (
            <div className="flex items-center gap-2 text-xs bg-amber-400/10 border border-amber-400/20 text-amber-400 font-semibold rounded-lg px-3 py-2">
              <Rocket className="w-4 h-4" />
              Escalando acima da média!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
