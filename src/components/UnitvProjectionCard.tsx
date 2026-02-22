import { useMemo } from "react";
import { Payment } from "@/hooks/usePayments";
import { AnimatedValue } from "@/components/AnimatedValue";
import { Rocket, TrendingUp, Target, Timer, Repeat } from "lucide-react";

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
    // Filter UnitTV payments for current month
    const unitvMes = payments.filter((p) => {
      const d = new Date(p.dataPagamento);
      return (
        d.getFullYear() === currentYear &&
        d.getMonth() === currentMonth &&
        (p.painel?.toUpperCase() ?? "UNITV") === "UNITV"
      );
    });

    // Each Básico (31 days) payment = 1 credit sold
    const totalCreditos = unitvMes.length;
    const ciclosConcluidos = Math.floor(totalCreditos / CREDITOS_POR_CICLO);
    const creditosRestantes = totalCreditos % CREDITOS_POR_CICLO;

    const lucroAcumulado = ciclosConcluidos * LUCRO_POR_CICLO;
    const lucroMedioPorCiclo = ciclosConcluidos > 0 ? lucroAcumulado / ciclosConcluidos : LUCRO_POR_CICLO;
    const projecaoAnual = lucroAcumulado * 12;

    // Time to complete a cycle
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const dayOfMonth = today.getDate();
    const daysElapsed = dayOfMonth;
    const daysRemaining = daysInMonth - dayOfMonth;

    const tempoMedioPorCiclo = ciclosConcluidos > 0
      ? Math.round(daysElapsed / ciclosConcluidos)
      : totalCreditos > 0
        ? Math.round((daysElapsed / totalCreditos) * CREDITOS_POR_CICLO)
        : null;

    // Estimate cycles until end of month
    const ciclosEstimadosRestantes = tempoMedioPorCiclo && tempoMedioPorCiclo > 0
      ? Math.floor(daysRemaining / tempoMedioPorCiclo)
      : 0;
    const ciclosTotalEstimado = ciclosConcluidos + ciclosEstimadosRestantes;

    const escalando = ciclosConcluidos > 5;

    return {
      totalCreditos,
      ciclosConcluidos,
      creditosRestantes,
      lucroAcumulado,
      lucroMedioPorCiclo,
      projecaoAnual,
      tempoMedioPorCiclo,
      ciclosEstimadosRestantes,
      ciclosTotalEstimado,
      escalando,
      daysRemaining,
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

      <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {/* Ciclos Concluídos */}
        <div className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <Repeat className="w-3.5 h-3.5" />
            Ciclos concluídos
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.ciclosConcluidos}</p>
          <p className="text-[10px] text-muted-foreground">{stats.creditosRestantes}/{CREDITOS_POR_CICLO} créditos p/ próximo</p>
        </div>

        {/* Lucro Acumulado */}
        <div className="bg-emerald-400/5 border border-emerald-400/20 rounded-lg p-4 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-emerald-400 text-[11px] uppercase tracking-wider font-medium">
            <Target className="w-3.5 h-3.5" />
            Lucro do mês
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            <AnimatedValue value={stats.lucroAcumulado} />
          </p>
          <p className="text-[10px] text-muted-foreground">Média R$ {stats.lucroMedioPorCiclo.toFixed(0)}/ciclo</p>
        </div>

        {/* Tempo Médio */}
        <div className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <Timer className="w-3.5 h-3.5" />
            Tempo p/ ciclo
          </div>
          <p className="text-2xl font-bold text-foreground">
            {stats.tempoMedioPorCiclo ? `${stats.tempoMedioPorCiclo}d` : "—"}
          </p>
          <p className="text-[10px] text-muted-foreground">
            {stats.daysRemaining} dias restantes no mês
          </p>
        </div>

        {/* Projeção Anual */}
        <div className="bg-amber-400/5 border border-amber-400/20 rounded-lg p-4 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-amber-400 text-[11px] uppercase tracking-wider font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            Projeção anual
          </div>
          <p className="text-2xl font-bold text-amber-400">
            <AnimatedValue value={stats.projecaoAnual} />
          </p>
          <p className="text-[10px] text-muted-foreground">lucro mensal × 12</p>
        </div>
      </div>

      {/* Estimativa + Escalando */}
      <div className="px-4 pb-4 flex flex-wrap items-center gap-3">
        {stats.ciclosEstimadosRestantes > 0 && (
          <div className="text-xs text-muted-foreground bg-muted/20 border border-border rounded-lg px-3 py-2">
            📊 Estimativa até fim do mês: <span className="text-foreground font-semibold">{stats.ciclosTotalEstimado} ciclos</span> · Lucro estimado: <span className="text-emerald-400 font-semibold">R$ {(stats.ciclosTotalEstimado * LUCRO_POR_CICLO).toFixed(0)}</span>
          </div>
        )}
        {stats.escalando && (
          <div className="flex items-center gap-2 text-xs bg-amber-400/10 border border-amber-400/20 text-amber-400 font-semibold rounded-lg px-3 py-2">
            <Rocket className="w-4 h-4" />
            Escalando acima da média!
          </div>
        )}
      </div>

      {/* Reference table */}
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
