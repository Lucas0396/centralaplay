import { Client, getDaysUntilExpiration } from "@/types/client";
import { DollarSign, TrendingUp, Calendar, CalendarDays } from "lucide-react";
import { AnimatedValue } from "@/components/AnimatedValue";

interface RevenueCardsProps {
  clients: Client[];
}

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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map(({ label, value, icon: Icon, color, bg }) => (
        <div key={label} className="card-gradient border border-border rounded-lg p-5 flex items-center gap-4 animate-fade-in hover:border-primary/30 transition-colors">
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center border ${bg}`}>
            <Icon className={`w-6 h-6 ${color}`} />
          </div>
          <div>
            <p className="text-muted-foreground text-xs">{label}</p>
            <p className="text-xl font-bold text-foreground">
              <AnimatedValue value={value} />
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
