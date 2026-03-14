import { useMemo } from "react";
import { Recharge } from "@/hooks/useRecharges";
import { Client } from "@/types/client";
import { AnimatedValue } from "@/components/AnimatedValue";
import { ExplainableCard } from "@/components/ExplainableCard";
import { TrendingUp, Target, Repeat, ShoppingCart } from "lucide-react";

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
    // Get current open cycle progress (clients registered since last recharge)
    const cicloAtual = recharges.find((r) => !r.cicloFechado);

    let progressoAtual = 0;
    if (cicloAtual) {
      const recargaDate = new Date(cicloAtual.dataRecarga + "T00:00:00");
      progressoAtual = clients.filter((c) => {
        const painel = c.painel?.toUpperCase() ?? "UNITV";
        if (painel !== "UNITV") return false;
        return new Date(c.createdAt) >= recargaDate;
      }).length;
    }

    // Projection = current cycle progress × R$23/sale (estimate only, not real profit)
    const projecaoAtual = progressoAtual * LUCRO_POR_VENDA;
    const projecaoAnual = projecaoAtual * 12;

    // Closed cycles this month (reference count only)
    const ciclosConcluidos = recharges.filter(
      (r) => r.cicloFechado && r.mesReferencia === currentMonth && r.anoReferencia === currentYear
    ).length;

    return {
      progressoAtual,
      projecaoAtual,
      projecaoAnual,
      ciclosConcluidos,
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
        {/* Ciclos concluídos este mês */}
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
          <p className="text-[10px] text-muted-foreground">neste mês</p>
        </ExplainableCard>

        {/* Projeção do ciclo atual */}
        <ExplainableCard
          explanation={`Estimativa baseada no ciclo atual: ${stats.progressoAtual} venda${stats.progressoAtual !== 1 ? "s" : ""} × R$${LUCRO_POR_VENDA} = R$${stats.projecaoAtual.toLocaleString("pt-BR")}. Atualiza a cada nova venda sem precisar fechar o ciclo.`}
          className="bg-amber-400/5 border border-amber-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-amber-400 text-[11px] uppercase tracking-wider font-medium">
            <Target className="w-3.5 h-3.5" />
            Projeção atual
          </div>
          <p className="text-2xl font-bold text-amber-400">
            R$ <AnimatedValue value={stats.projecaoAtual} />
          </p>
          <p className="text-[10px] text-muted-foreground">
            {stats.progressoAtual}/{CREDITOS_POR_CICLO} venda{stats.progressoAtual !== 1 ? "s" : ""} × R$ {LUCRO_POR_VENDA}
          </p>
        </ExplainableCard>

        {/* Projeção anual */}
        <ExplainableCard
          explanation="Estimativa anual: projeção do ciclo atual × 12 meses. Valor estimado, não representa lucro realizado."
          className="bg-muted/10 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            Projeção anual
          </div>
          <p className="text-2xl font-bold text-foreground">
            R$ <AnimatedValue value={stats.projecaoAnual} />
          </p>
          <p className="text-[10px] text-muted-foreground">projeção atual × 12</p>
        </ExplainableCard>

        {/* Tabela de referência */}
        <ExplainableCard
          explanation="Tabela de referência rápida de vendas vs projeção de ganho estimado."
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
    </div>
  );
}
