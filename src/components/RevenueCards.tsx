import { Client, getDaysUntilExpiration } from "@/types/client";
import { DollarSign, TrendingUp, Calendar, CalendarDays } from "lucide-react";
import { AnimatedValue } from "@/components/AnimatedValue";

interface RevenueCardsProps {
  clients: Client[];
}

const descriptions: Record<string, string> = {
  "Receita Hoje": "Vencimentos previstos para hoje",
  "Próximos 3 dias": "Receita esperada em até 3 dias",
  "Próximos 7 dias": "Receita esperada em até 7 dias",
  "Total do Mês": "Previsão total do mês atual",
};

export function RevenueCards({ clients }: RevenueCardsProps) {
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const receitaHoje = clients
    .filter((c) => getDaysUntilExpiration(c.expirationDate) === 0)
    .reduce((sum, c) => sum + c.valorPlano, 0);

  const receita3dias = clients
    .filter((c) => {
      const d = getDaysUntilExpiration(c.expirationDate);
      return d >= 0 && d <= 3;
    })
    .reduce((sum, c) => sum + c.valorPlano, 0);

  const receita7dias = clients
    .filter((c) => {
      const d = getDaysUntilExpiration(c.expirationDate);
      return d >= 0 && d <= 7;
    })
    .reduce((sum, c) => sum + c.valorPlano, 0);

  const receitaMes = clients
    .filter((c) => {
      const [y, m] = c.expirationDate.split("-").map(Number);
      return y === currentYear && m - 1 === currentMonth;
    })
    .reduce((sum, c) => sum + c.valorPlano, 0);

  const cards = [
    { label: "Receita Hoje", value: receitaHoje, icon: DollarSign, color: "text-green-400", bg: "bg-green-400/10 border-green-400/20" },
    { label: "Próximos 3 dias", value: receita3dias, icon: TrendingUp, color: "text-orange-400", bg: "bg-orange-400/10 border-orange-400/20" },
    { label: "Próximos 7 dias", value: receita7dias, icon: Calendar, color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/20" },
    { label: "Total do Mês", value: receitaMes, icon: CalendarDays, color: "text-primary", bg: "bg-primary/10 border-primary/20" },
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
