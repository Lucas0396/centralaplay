import { Users, CheckCircle, AlertTriangle, XCircle, Tv } from "lucide-react";

interface StatsCardProps {
  label: string;
  value: number;
  icon: "total" | "active" | "expiring" | "expired";
}

const iconMap = {
  total: { Icon: Users, color: "text-primary", bg: "bg-primary/10 border-primary/20" },
  active: { Icon: CheckCircle, color: "text-status-active", bg: "bg-status-active/10 border-status-active/20" },
  expiring: { Icon: AlertTriangle, color: "text-status-expiring", bg: "bg-status-expiring/10 border-status-expiring/20" },
  expired: { Icon: XCircle, color: "text-status-expired", bg: "bg-status-expired/10 border-status-expired/20" },
};

export function StatsCard({ label, value, icon }: StatsCardProps) {
  const { Icon, color, bg } = iconMap[icon];

  return (
    <div className="card-gradient border border-border rounded-lg p-5 flex items-center gap-4 animate-fade-in hover:border-primary/30 transition-colors">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center border ${bg}`}>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      <div>
        <p className="text-muted-foreground text-sm">{label}</p>
        <p className="text-2xl font-bold text-foreground">{value}</p>
      </div>
    </div>
  );
}
