import { Client, getDaysUntilExpiration, formatDateBR, buildWhatsAppUrl, getRenewalPriority } from "@/types/client";
import { MessageCircle, AlertTriangle, Clock, CalendarClock } from "lucide-react";

interface ExpirationSectionProps {
  title: string;
  icon: React.ReactNode;
  clients: Client[];
  accentClass: string;
}

export function ExpirationSection({ title, icon, clients, accentClass }: ExpirationSectionProps) {
  if (clients.length === 0) return null;

  // Sort by priority (high first) then by nearest expiration
  const sorted = [...clients].sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    const pDiff = priorityOrder[getRenewalPriority(a)] - priorityOrder[getRenewalPriority(b)];
    if (pDiff !== 0) return pDiff;
    return new Date(a.expirationDate).getTime() - new Date(b.expirationDate).getTime();
  });

  return (
    <div className="card-gradient border border-border rounded-xl overflow-hidden">
      <div className={`px-4 py-3 border-b border-border flex items-center gap-2 ${accentClass}`}>
        {icon}
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="ml-auto text-xs font-medium bg-muted/40 px-2 py-0.5 rounded-full">
          {clients.length}
        </span>
      </div>
      <div className="divide-y divide-border">
        {sorted.map((client) => (
          <div key={client.id} className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{client.name}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{client.painel}</span>
                <span>•</span>
                <span>{formatDateBR(client.expirationDate)}</span>
              </div>
            </div>
            <a
              href={buildWhatsAppUrl(client)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors text-xs font-medium shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Avisar
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ExpirationDashboardProps {
  clients: Client[];
}

export function ExpirationDashboard({ clients }: ExpirationDashboardProps) {
  const today = new Date().toISOString().split("T")[0];

  const venceHoje = clients.filter((c) => c.expirationDate === today);
  const vence3dias = clients.filter((c) => {
    const days = getDaysUntilExpiration(c.expirationDate);
    return days > 0 && days <= 3;
  });
  const vence7dias = clients.filter((c) => {
    const days = getDaysUntilExpiration(c.expirationDate);
    return days > 3 && days <= 7;
  });

  if (venceHoje.length === 0 && vence3dias.length === 0 && vence7dias.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <ExpirationSection
        title="Vence Hoje"
        icon={<AlertTriangle className="w-4 h-4 text-destructive" />}
        clients={venceHoje}
        accentClass="text-destructive"
      />
      <ExpirationSection
        title="Vence em 3 dias"
        icon={<Clock className="w-4 h-4 text-orange-400" />}
        clients={vence3dias}
        accentClass="text-orange-400"
      />
      <ExpirationSection
        title="Vence em 7 dias"
        icon={<CalendarClock className="w-4 h-4 text-yellow-400" />}
        clients={vence7dias}
        accentClass="text-yellow-400"
      />
    </div>
  );
}
