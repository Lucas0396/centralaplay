import { Client } from "@/types/client";
import { BadgeCheck, CalendarCheck, CalendarRange } from "lucide-react";
import { AnimatedValue } from "@/components/AnimatedValue";

interface ReceivedRevenueCardsProps {
  clients: Client[];
}

export function ReceivedRevenueCards({ clients }: ReceivedRevenueCardsProps) {
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString().split("T")[0];

  const paidClients = clients.filter((c) => c.dataPagamento);

  const receitaHoje = paidClients
    .filter((c) => c.dataPagamento === todayStr)
    .reduce((sum, c) => sum + c.valorPlano, 0);

  const receitaSemana = paidClients
    .filter((c) => c.dataPagamento! >= sevenDaysAgoStr && c.dataPagamento! <= todayStr)
    .reduce((sum, c) => sum + c.valorPlano, 0);

  const receitaMes = paidClients
    .filter((c) => {
      const [y, m] = c.dataPagamento!.split("-").map(Number);
      return y === currentYear && m - 1 === currentMonth;
    })
    .reduce((sum, c) => sum + c.valorPlano, 0);

  const cards = [
    { label: "Recebido Hoje", value: receitaHoje, icon: BadgeCheck, color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20" },
    { label: "Recebido 7 dias", value: receitaSemana, icon: CalendarCheck, color: "text-teal-400", bg: "bg-teal-400/10 border-teal-400/20" },
    { label: "Recebido Mês", value: receitaMes, icon: CalendarRange, color: "text-cyan-400", bg: "bg-cyan-400/10 border-cyan-400/20" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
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
