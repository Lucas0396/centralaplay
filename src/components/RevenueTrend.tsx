import { Payment } from "@/hooks/usePayments";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface RevenueTrendProps {
  payments: Payment[];
}

export function RevenueTrend({ payments }: RevenueTrendProps) {
  const today = new Date();

  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const fourteenDaysAgo = new Date(today);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

  const todayStr = today.toISOString().split("T")[0];
  const sevenStr = sevenDaysAgo.toISOString().split("T")[0];
  const fourteenStr = fourteenDaysAgo.toISOString().split("T")[0];

  const current = payments
    .filter((p) => {
      const d = p.dataPagamento.split("T")[0];
      return d >= sevenStr && d <= todayStr;
    })
    .reduce((sum, p) => sum + p.valorPago, 0);

  const previous = payments
    .filter((p) => {
      const d = p.dataPagamento.split("T")[0];
      return d >= fourteenStr && d < sevenStr;
    })
    .reduce((sum, p) => sum + p.valorPago, 0);

  const pct = previous > 0 ? ((current - previous) / previous) * 100 : current > 0 ? 100 : 0;
  const rounded = Math.round(pct);

  const isUp = rounded > 0;
  const isDown = rounded < 0;

  const Icon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;
  const colorClass = isUp ? "text-green-400" : isDown ? "text-destructive" : "text-muted-foreground";
  const bgClass = isUp ? "bg-green-400/10" : isDown ? "bg-destructive/10" : "bg-muted/30";

  return (
    <div className="flex items-center gap-2">
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ${colorClass} ${bgClass}`}>
        <Icon className="w-3 h-3" />
        {isUp ? "+" : ""}{rounded}%
      </span>
      <span className="text-[10px] text-muted-foreground">vs 7 dias anteriores</span>
    </div>
  );
}
