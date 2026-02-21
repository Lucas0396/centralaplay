import { Payment } from "@/hooks/usePayments";
import { BadgeCheck, CalendarCheck, CalendarRange } from "lucide-react";
import { AnimatedValue } from "@/components/AnimatedValue";

interface ReceivedRevenueCardsProps {
  payments: Payment[];
}

const descriptions: Record<string, string> = {
  "Recebido Hoje": "Pagamentos confirmados hoje",
  "Recebido 7 dias": "Últimos 7 dias corridos",
  "Recebido Mês": "Total recebido no mês atual",
};

export function ReceivedRevenueCards({ payments }: ReceivedRevenueCardsProps) {
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString().split("T")[0];

  const receitaHoje = payments
    .filter((p) => p.dataPagamento.split("T")[0] === todayStr)
    .reduce((sum, p) => sum + p.valorPago, 0);

  const receitaSemana = payments
    .filter((p) => {
      const d = p.dataPagamento.split("T")[0];
      return d >= sevenDaysAgoStr && d <= todayStr;
    })
    .reduce((sum, p) => sum + p.valorPago, 0);

  const receitaMes = payments
    .filter((p) => {
      const date = new Date(p.dataPagamento);
      return date.getFullYear() === currentYear && date.getMonth() === currentMonth;
    })
    .reduce((sum, p) => sum + p.valorPago, 0);

  const cards = [
    { label: "Recebido Hoje", value: receitaHoje, icon: BadgeCheck, color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20" },
    { label: "Recebido 7 dias", value: receitaSemana, icon: CalendarCheck, color: "text-teal-400", bg: "bg-teal-400/10 border-teal-400/20" },
    { label: "Recebido Mês", value: receitaMes, icon: CalendarRange, color: "text-cyan-400", bg: "bg-cyan-400/10 border-cyan-400/20" },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {cards.map(({ label, value, icon: Icon, color, bg }) => (
        <div key={label} className="card-gradient border border-border rounded-xl p-5 flex items-center gap-4 animate-fade-in hover:border-primary/30 transition-colors min-h-[88px]">
          <div className={`w-11 h-11 rounded-lg flex items-center justify-center border shrink-0 ${bg}`}>
            <Icon className={`w-5 h-5 ${color}`} />
          </div>
          <div className="min-w-0">
            <p className="text-muted-foreground text-[11px] uppercase tracking-wider font-medium">{label}</p>
            <p className="text-foreground font-semibold text-xl sm:text-2xl leading-tight whitespace-nowrap">
              <AnimatedValue value={value} />
            </p>
            <p className="text-muted-foreground text-[10px] mt-0.5 leading-tight">{descriptions[label]}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
