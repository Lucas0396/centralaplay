import { useMemo } from "react";
import { Payment } from "@/hooks/usePayments";
import { AnimatedValue } from "@/components/AnimatedValue";
import { ExplainableCard } from "@/components/ExplainableCard";
import { Rocket, TrendingUp, Target, Timer, Repeat, ShoppingCart } from "lucide-react";

interface UnitvProjectionCardProps {
  payments: Payment[];
}

const CREDITOS_POR_CICLO = 10;
const RECEITA_POR_CREDITO = 35;
const INVESTIMENTO_POR_CICLO = 120;
const LUCRO_POR_CICLO = RECEITA_POR_CREDITO * CREDITOS_POR_CICLO - INVESTIMENTO_POR_CICLO; // 230

export function UnitvProjectionCard({ payments }: UnitvProjectionCardProps) {
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const stats = useMemo(() => {
    const unitvMes = payments.filter((p) => {
      const d = new Date(p.dataPagamento);
      return (
        d.getFullYear() === currentYear &&
        d.getMonth() === currentMonth &&
        (p.painel?.toUpperCase() ?? "UNITV") === "UNITV"
      );
    });

    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    const unitvMesAnterior = payments.filter((p) => {
      const d = new Date(p.dataPagamento);
      return (
        d.getFullYear() === prevYear &&
        d.getMonth() === prevMonth &&
        (p.painel?.toUpperCase() ?? "UNITV") === "UNITV"
      );
    });

    // 90-day historical average for smart cycle time
    const ninetyDaysAgo = new Date(today);
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const vendasUltimos90Dias = payments.filter((p) => {
      const d = new Date(p.dataPagamento);
      return d >= ninetyDaysAgo && d <= today && (p.painel?.toUpperCase() ?? "UNITV") === "UNITV";
    }).length;

    const mediaVendasDia = vendasUltimos90Dias / 90;
    const vendasRealizadas = unitvMes.length;
    const creditosFaltantes = CREDITOS_POR_CICLO - (vendasRealizadas % CREDITOS_POR_CICLO);
    const diasEstimadosProximoCiclo =
      vendasUltimos90Dias >= 5 && mediaVendasDia > 0
        ? Math.ceil(creditosFaltantes / mediaVendasDia)
        : null;

    const vendasMesAnterior = unitvMesAnterior.length;
    const ciclosConcluidos = Math.floor(vendasRealizadas / CREDITOS_POR_CICLO);
    const creditosRestantes = vendasRealizadas % CREDITOS_POR_CICLO;

    const lucroMensal = ciclosConcluidos * LUCRO_POR_CICLO;
    const lucroMedioPorCiclo = ciclosConcluidos > 0 ? lucroMensal / ciclosConcluidos : LUCRO_POR_CICLO;
    const projecaoAnual = lucroMensal * 12;

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const dayOfMonth = today.getDate();
    const daysRemaining = daysInMonth - dayOfMonth;

    const ciclosEstimadosRestantes =
      mediaVendasDia > 0 ? Math.floor((daysRemaining * mediaVendasDia) / CREDITOS_POR_CICLO) : 0;
    const ciclosTotalEstimado = ciclosConcluidos + ciclosEstimadosRestantes;

    const escalando = ciclosConcluidos > 5;

    const ciclosMesAnterior = Math.floor(vendasMesAnterior / CREDITOS_POR_CICLO);
    const lucroMesAnterior = ciclosMesAnterior * LUCRO_POR_CICLO;
    const crescimento = lucroMensal > lucroMesAnterior;
    const diferencaLucro = lucroMensal - lucroMesAnterior;

    return {
      vendasRealizadas,
      ciclosConcluidos,
      creditosRestantes,
      lucroMensal,
      lucroMedioPorCiclo,
      projecaoAnual,
      diasEstimadosProximoCiclo,
      ciclosEstimadosRestantes,
      ciclosTotalEstimado,
      escalando,
      daysRemaining,
      crescimento,
      diferencaLucro,
      vendasMesAnterior,
    };
  }, [payments, currentMonth, currentYear]);

  return (
    <div className="card-gradient border border-border rounded-xl overflow-hidden animate-fade-in">
      <div className="p-4 border-b border-border flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-amber-400/10 border border-amber-400/20 flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">📈 Projeção de Ganhos — UnitTV</h3>
          <p className="text-muted-foreground text-[10px]">Base: {CREDITOS_POR_CICLO} créditos = R$ {RECEITA_POR_CREDITO * CREDITOS_POR_CICLO} receita · R$ {INVESTIMENTO_POR_CICLO} investimento · R$ {LUCRO_POR_CICLO} lucro</p>
        </div>
      </div>

      <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <ExplainableCard
          explanation="Total de créditos vendidos neste mês. Cada 10 vendas formam um ciclo completo."
          className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <ShoppingCart className="w-3.5 h-3.5" />
            Vendas no mês
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.vendasRealizadas}</p>
          <p className="text-[10px] text-muted-foreground">mês anterior: {stats.vendasMesAnterior}</p>
        </ExplainableCard>

        <ExplainableCard
          explanation="Um ciclo é fechado a cada 10 créditos vendidos. O lucro só é gerado quando o ciclo completa."
          className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <Repeat className="w-3.5 h-3.5" />
            Ciclos concluídos
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.ciclosConcluidos}</p>
          <p className="text-[10px] text-muted-foreground">{stats.creditosRestantes}/{CREDITOS_POR_CICLO} p/ próximo</p>
        </ExplainableCard>

        <ExplainableCard
          explanation="O lucro do UnitTV é calculado por ciclo fechado. Enquanto não atingir 10 vendas, o lucro fica acumulado."
          className="bg-emerald-400/5 border border-emerald-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-emerald-400 text-[11px] uppercase tracking-wider font-medium">
            <Target className="w-3.5 h-3.5" />
            Lucro do mês
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            <AnimatedValue value={stats.lucroMensal} />
          </p>
          <p className="text-[10px] text-muted-foreground">Média R$ {stats.lucroMedioPorCiclo.toFixed(0)}/ciclo</p>
        </ExplainableCard>

        <ExplainableCard
          explanation={
            stats.diasEstimadosProximoCiclo !== null
              ? `Baseado na média de vendas dos últimos 90 dias, estima-se ${stats.diasEstimadosProximoCiclo} dia(s) para fechar o próximo ciclo.`
              : "Aguardando dados suficientes para estimativa inteligente."
          }
          className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <Timer className="w-3.5 h-3.5" />
            Tempo p/ ciclo
          </div>
          <p className="text-2xl font-bold text-foreground">
            {stats.diasEstimadosProximoCiclo !== null ? `${stats.diasEstimadosProximoCiclo}d` : "—"}
          </p>
          <p className="text-[10px] text-muted-foreground">
            {stats.diasEstimadosProximoCiclo !== null
              ? `${stats.daysRemaining} dias restantes`
              : "Dados insuficientes"}
          </p>
        </ExplainableCard>

        <ExplainableCard
          explanation="Estimativa de quanto você pode lucrar no ano mantendo o ritmo atual de ciclos."
          className="bg-amber-400/5 border border-amber-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-amber-400 text-[11px] uppercase tracking-wider font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            Projeção anual
          </div>
          <p className="text-2xl font-bold text-amber-400">
            <AnimatedValue value={stats.projecaoAnual} />
          </p>
          <p className="text-[10px] text-muted-foreground">lucro mensal × 12</p>
        </ExplainableCard>
      </div>

      <div className="px-4 pb-4 flex flex-wrap items-center gap-3">
        {stats.ciclosEstimadosRestantes > 0 && (
          <div className="text-xs text-muted-foreground bg-muted/20 border border-border rounded-lg px-3 py-2">
            📊 Estimativa: <span className="text-foreground font-semibold">{stats.ciclosTotalEstimado} ciclos</span> · Lucro: <span className="text-emerald-400 font-semibold">R$ {(stats.ciclosTotalEstimado * LUCRO_POR_CICLO).toFixed(0)}</span>
          </div>
        )}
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

      <div className="border-t border-border px-4 py-3">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mb-2">Tabela de referência</p>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-muted-foreground">
          {[1, 3, 5, 10].map((c) => (
            <span key={c}>
              {c} ciclo{c > 1 ? "s" : ""} = <span className="text-foreground font-medium">R$ {(c * LUCRO_POR_CICLO).toLocaleString("pt-BR")}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
