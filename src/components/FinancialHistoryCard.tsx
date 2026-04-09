import { useMemo, useState } from "react";
import { Payment } from "@/hooks/usePayments";
import { Client } from "@/types/client";
import { AnimatedValue } from "@/components/AnimatedValue";
import { ExplainableCard } from "@/components/ExplainableCard";
import { DollarSign, ChevronDown, ChevronUp, Calendar } from "lucide-react";

interface Props {
  payments: Payment[];
  clients: Client[];
}

type FilterOption = "30dias" | "esteMes" | "mesPassado" | "todo";

const MONTH_NAMES = [
  "", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

export function FinancialHistoryCard({ payments }: Props) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<FilterOption>("esteMes");
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const stats = useMemo(() => {
    const thisMonthPayments = payments.filter((p) => {
      const d = new Date(p.dataPagamento);
      return d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear;
    });
    const lastMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const lastMonthYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    const lastMonthPayments = payments.filter((p) => {
      const d = new Date(p.dataPagamento);
      return d.getMonth() + 1 === lastMonth && d.getFullYear() === lastMonthYear;
    });
    const thisYearPayments = payments.filter((p) => {
      const d = new Date(p.dataPagamento);
      return d.getFullYear() === currentYear;
    });

    const sum = (arr: Payment[]) => arr.reduce((s, p) => s + p.valorPago, 0);

    return {
      totalMesAtual: sum(thisMonthPayments),
      totalMesPassado: sum(lastMonthPayments),
      totalAno: sum(thisYearPayments),
      totalGeral: sum(payments),
    };
  }, [payments, currentMonth, currentYear]);

  const monthlyBreakdown = useMemo(() => {
    const map: Record<string, { month: number; year: number; total: number; count: number }> = {};
    payments.forEach((p) => {
      const d = new Date(p.dataPagamento);
      const m = d.getMonth() + 1;
      const y = d.getFullYear();
      const key = `${y}-${String(m).padStart(2, "0")}`;
      if (!map[key]) map[key] = { month: m, year: y, total: 0, count: 0 };
      map[key].total += p.valorPago;
      map[key].count += 1;
    });
    return Object.entries(map)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([key, val]) => ({ key, ...val }));
  }, [payments]);

  const filteredMonths = useMemo(() => {
    if (filter === "esteMes") {
      return monthlyBreakdown.filter((m) => m.month === currentMonth && m.year === currentYear);
    }
    if (filter === "mesPassado") {
      const lm = currentMonth === 1 ? 12 : currentMonth - 1;
      const ly = currentMonth === 1 ? currentYear - 1 : currentYear;
      return monthlyBreakdown.filter((m) => m.month === lm && m.year === ly);
    }
    if (filter === "30dias") {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 30);
      return monthlyBreakdown.filter((m) => {
        const d = new Date(m.year, m.month - 1, 1);
        return d >= new Date(cutoff.getFullYear(), cutoff.getMonth(), 1);
      });
    }
    if (selectedMonth) {
      return monthlyBreakdown.filter((m) => m.key === selectedMonth);
    }
    return monthlyBreakdown;
  }, [filter, monthlyBreakdown, currentMonth, currentYear, selectedMonth]);

  const filterButtons: { label: string; value: FilterOption }[] = [
    { label: "Últimos 30d", value: "30dias" },
    { label: "Este mês", value: "esteMes" },
    { label: "Mês passado", value: "mesPassado" },
    { label: "Todo período", value: "todo" },
  ];

  return (
    <div className="card-gradient border border-border rounded-xl overflow-hidden animate-fade-in">
      {/* Summary */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">📊 Histórico Financeiro</h3>
            <p className="text-muted-foreground text-[10px]">Receita total por período</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <ExplainableCard
            explanation="Total recebido no mês atual."
            className="bg-emerald-400/5 border border-emerald-400/20 rounded-lg p-3 flex flex-col gap-0.5"
          >
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Mês atual</span>
            <span className="text-lg font-bold text-emerald-400">
              R$ <AnimatedValue value={stats.totalMesAtual} />
            </span>
          </ExplainableCard>
          <ExplainableCard
            explanation="Total recebido no mês passado."
            className="bg-muted/20 border border-border rounded-lg p-3 flex flex-col gap-0.5"
          >
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Mês passado</span>
            <span className="text-lg font-bold text-foreground">
              R$ <AnimatedValue value={stats.totalMesPassado} />
            </span>
          </ExplainableCard>
          <ExplainableCard
            explanation="Total recebido neste ano."
            className="bg-muted/20 border border-border rounded-lg p-3 flex flex-col gap-0.5"
          >
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Total do ano</span>
            <span className="text-lg font-bold text-foreground">
              R$ <AnimatedValue value={stats.totalAno} />
            </span>
          </ExplainableCard>
          <ExplainableCard
            explanation="Total geral recebido em todos os períodos."
            className="bg-muted/20 border border-border rounded-lg p-3 flex flex-col gap-0.5"
          >
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Total geral</span>
            <span className="text-lg font-bold text-foreground">
              R$ <AnimatedValue value={stats.totalGeral} />
            </span>
          </ExplainableCard>
        </div>
      </div>

      {/* Expandable history */}
      <div>
        <button
          onClick={() => setOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/20 transition-colors uppercase tracking-widest"
        >
          <span className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5" />
            Ver histórico
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-400 text-[10px] font-bold normal-case tracking-normal">
              {monthlyBreakdown.length} meses
            </span>
          </span>
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {open && (
          <div className="px-4 pb-4 space-y-3 animate-fade-in">
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-muted/30 rounded-lg border border-border">
              {filterButtons.map(({ label, value }) => (
                <button
                  key={value}
                  onClick={() => { setFilter(value); setSelectedMonth(null); }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    filter === value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Month picker for "Todo período" */}
            {filter === "todo" && !selectedMonth && (
              <div className="text-[10px] text-muted-foreground">
                Clique em um mês para ver detalhes, ou veja todos abaixo.
              </div>
            )}

            {/* Monthly listing */}
            <div className="space-y-1.5">
              {filteredMonths.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">Nenhum registro neste período.</p>
              ) : (
                filteredMonths.map((m) => (
                  <button
                    key={m.key}
                    onClick={() => {
                      if (filter === "todo") setSelectedMonth(selectedMonth === m.key ? null : m.key);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border transition-colors text-left ${
                      selectedMonth === m.key
                        ? "bg-emerald-400/10 border-emerald-400/30"
                        : "bg-muted/10 border-border hover:bg-muted/20"
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-foreground">
                        {MONTH_NAMES[m.month]} {m.year}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {m.count} pagamento{m.count !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-emerald-400">
                      R$ {m.total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </span>
                  </button>
                ))
              )}
            </div>

            {selectedMonth && filter === "todo" && (
              <button
                onClick={() => setSelectedMonth(null)}
                className="text-xs text-primary hover:underline"
              >
                ← Ver todos os meses
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
