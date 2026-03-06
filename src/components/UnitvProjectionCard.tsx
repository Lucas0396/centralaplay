import { useMemo } from "react";
import { Recharge } from "@/hooks/useRecharges";
import { Client } from "@/types/client";
import { AnimatedValue } from "@/components/AnimatedValue";
import { ExplainableCard } from "@/components/ExplainableCard";
import { Rocket, TrendingUp, Target, Repeat, ShoppingCart } from "lucide-react";

interface UnitvProjectionCardProps {
  recharges: Recharge[];
  clients: Client[];
}

const CREDITOS_POR_CICLO = 10;
const LUCRO_POR_CICLO = 230;
const LUCRO_POR_VENDA = LUCRO_POR_CICLO / CREDITOS_POR_CICLO; // 23

export function UnitvProjectionCard({ recharges, clients }: UnitvProjectionCardProps) {
  const today = new Date();
  const currentMonth = today.getMonth() + 1;
  const currentYear = today.getFullYear();

  const stats = useMemo(() => {
    // Count UNITV clients registered this month (real-time partial cycle profit)
    const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
    const totalVendasMes = clients.filter((c) => {
      const painel = c.painel?.toUpperCase() ?? "UNITV";
      if (painel !== "UNITV") return false;
      const created = new Date(c.createdAt);
      return (
        created.getFullYear() === currentYear &&
        created.getMonth() + 1 === currentMonth
      );
    }).length;

    // Closed cycles this month (for reference count)
    const ciclosFechadosMes = recharges.filter(
      (r) => r.cicloFechado && r.mesReferencia === currentMonth && r.anoReferencia === currentYear
    );

    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    const ciclosMesAnterior = recharges.filter(
      (r) => r.cicloFechado && r.mesReferencia === prevMonth && r.anoReferencia === prevYear
    );
    const vendasMesAnterior = clients.filter((c) => {
      const painel = c.painel?.toUpperCase() ?? "UNITV";
      if (painel !== "UNITV") return false;
      const created = new Date(c.createdAt);
      return created.getFullYear() === prevYear && created.getMonth() + 1 === prevMonth;
    }).length;

    const ciclosConcluidos = ciclosFechadosMes.length;

    // Lucro = total vendas no mês * R$23 (each sale = partial cycle profit)
    const lucroMensal = totalVendasMes * LUCRO_POR_VENDA;
    const projecaoAnual = lucroMensal * 12;

    const lucroMesAnterior = vendasMesAnterior * LUCRO_POR_VENDA;
    const crescimento = lucroMensal > lucroMesAnterior;
    const diferencaLucro = Math.round(lucroMensal - lucroMesAnterior);
    const escalando = ciclosConcluidos > 5;

    const cicloAtual = recharges.find((r) => !r.cicloFechado);
    const progressoCicloAtual = cicloAtual?.vendasNoCiclo ?? 0;

    return {
      ciclosConcluidos,
      totalVendasMes,
      progressoCicloAtual,
      lucroMensal,
      projecaoAnual,
      escalando,
      crescimento,
      diferencaLucro,
      ciclosMesAnterior: ciclosMesAnterior.length,
    };
  }, [recharges, clients, currentMonth, currentYear]);

  return (
    <div className="card-gradient border border-border rounded-xl overflow-hidden animate-fade-in">
      <div className="p-4 border-b border-border flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-amber-400/10 border border-amber-400/20 flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">📈 Projeção de Ganhos — UnitTV</h3>
          <p className="text-muted-foreground text-[10px]">
            R$ {LUCRO_POR_VENDA}/venda · R$ {LUCRO_POR_CICLO} por ciclo de {CREDITOS_POR_CICLO} clientes
          </p>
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
          explanation={`Lucro calculado em tempo real: ${stats.totalVendasMes} vendas × R$${LUCRO_POR_VENDA} = R$${stats.lucroMensal.toLocaleString("pt-BR")}. Cada venda gera R$${LUCRO_POR_VENDA} (ciclo de ${CREDITOS_POR_CICLO} = R$${LUCRO_POR_CICLO}).`}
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
            {stats.totalVendasMes} venda{stats.totalVendasMes !== 1 ? "s" : ""} × R$ {LUCRO_POR_VENDA}
          </p>
        </ExplainableCard>

        <ExplainableCard
          explanation="Estimativa de quanto você pode lucrar no ano mantendo o ritmo atual de vendas mensais."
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
          explanation="Tabela de referência rápida de vendas vs lucro gerado."
          className="bg-muted/10 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <ShoppingCart className="w-3.5 h-3.5" />
            Referência
          </div>
          <div className="flex flex-col gap-0.5 mt-1">
            {[5, 10, 20, 30].map((v) => (
              <span key={v} className="text-[11px] text-muted-foreground">
                {v}× = <span className="text-foreground font-medium">R$ {(v * LUCRO_POR_VENDA).toLocaleString("pt-BR")}</span>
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
                : "bg-destructive/5 border-destructive/20 text-destructive"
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
