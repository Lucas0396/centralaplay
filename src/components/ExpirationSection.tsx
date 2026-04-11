import { Client, getDaysUntilExpiration, formatDateBR, buildWhatsAppUrl, getRenewalPriority, PAYMENT_LINKS, type MessagePhase } from "@/types/client";
import { AlertTriangle, Clock, CalendarClock, RefreshCw, CheckCircle2, XCircle, MessageCircle, Gift } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

function buildRemarketingUrl(client: Client): string {
  const phone = client.phone.replace(/\D/g, "");
  const link = client.linkPagamento || PAYMENT_LINKS[client.painel];
  const message = `Olá ${client.name}\n\nVi que sua assinatura venceu recentemente 👀\n\nNão fique sem assistir sua programação favorita! Renove hoje mesmo 🔄\n\nPara renovar é bem simples, basta acessar o link de pagamento abaixo 👇🏻\n\n➡️ *LINK DE PAGAMENTO:* ${link}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function buildRecuperarUrl(client: Client): string {
  const phone = client.phone.replace(/\D/g, "");
  const message = `Olá ${client.name} 👋\n\nTenho uma condição especial pra você 🎁\n\nIndique um amigo e, se ele assinar, você ganha 1 mês totalmente grátis!\n\nAproveite! Comece a indicar a galera :)`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

interface ExpirationSectionProps {
  title: string;
  icon: React.ReactNode;
  clients: Client[];
  accentClass: string;
  onRenew?: (id: string) => void;
  variant?: "default" | "expired";
}

export function ExpirationSection({ title, icon, clients, accentClass, onRenew, variant = "default" }: ExpirationSectionProps) {
  if (clients.length === 0) return null;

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
          variant === "expired" ? (
            <ExpiredItem key={client.id} client={client} onRenew={onRenew} />
          ) : (
            <ExpirationItem key={client.id} client={client} onRenew={onRenew} />
          )
        ))}
      </div>
    </div>
  );
}

function ExpirationItem({ client, onRenew }: { client: Client; onRenew?: (id: string) => void }) {
  const [renewing, setRenewing] = useState(false);
  const [renewed, setRenewed] = useState(false);

  const handleRenew = async () => {
    if (!onRenew) return;
    setRenewing(true);
    await onRenew(client.id);
    setRenewed(true);
    setTimeout(() => { setRenewing(false); setRenewed(false); }, 3000);
  };

  return (
    <div className="flex flex-col gap-2 px-4 py-3 hover:bg-muted/20 transition-colors">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="break-words text-sm font-medium leading-5 text-foreground">{client.name}</p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          <span>{client.painel}</span>
          <span>•</span>
          <span>{client.plan}</span>
          <span>•</span>
          <span>{formatDateBR(client.expirationDate)}</span>
          {client.valorPlano > 0 && (
            <>
              <span>•</span>
              <span className="text-green-400">R$ {client.valorPlano.toFixed(2)}</span>
            </>
          )}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {onRenew && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                disabled={renewing}
                className="flex min-w-[120px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 transition-colors hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {renewed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 animate-bounce" />
                ) : (
                  <RefreshCw className={`w-3.5 h-3.5 ${renewing ? "animate-spin" : ""}`} />
                )}
                {renewed ? "Renovado ✅" : "Renovou"}
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmar renovação</AlertDialogTitle>
                <AlertDialogDescription>
                  Confirmar renovação de <strong>{client.name}</strong>?<br />
                  Plano: {client.plan} • Valor: R$ {client.valorPlano.toFixed(2)}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleRenew}>Confirmar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        <a
          href={buildWhatsAppUrl(client)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-w-[120px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-green-500/10 px-3 py-1.5 text-xs font-medium text-green-400 transition-colors hover:bg-green-500/20"
        >
          <WhatsAppIcon className="w-3.5 h-3.5" />
          Avisar
        </a>
      </div>
    </div>
  );
}

function ExpiredItem({ client, onRenew }: { client: Client; onRenew?: (id: string) => void }) {
  const [renewing, setRenewing] = useState(false);
  const [renewed, setRenewed] = useState(false);
  const daysExpired = Math.abs(getDaysUntilExpiration(client.expirationDate));

  const handleRenew = async () => {
    if (!onRenew) return;
    setRenewing(true);
    await onRenew(client.id);
    setRenewed(true);
    setTimeout(() => { setRenewing(false); setRenewed(false); }, 3000);
  };

  return (
    <div className="flex flex-col gap-2 px-4 py-4 hover:bg-muted/20 transition-colors border-b border-border/50 last:border-b-0">
      {/* Client Info — always first */}
      <div className="flex flex-col gap-1">
        <p className="text-sm font-bold text-foreground truncate">{client.name}</p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          <span>{client.painel}</span>
          <span>•</span>
          <span>{client.plan}</span>
          <span>•</span>
          <span>{formatDateBR(client.expirationDate)}</span>
        </div>
        <p className="text-xs font-semibold text-red-400">
          Vencido há {daysExpired} dia{daysExpired !== 1 ? "s" : ""}
        </p>
        {client.valorPlano > 0 && (
          <p className="text-xs font-bold text-emerald-400">
            R$ {client.valorPlano.toFixed(2)}
          </p>
        )}
      </div>

      {/* Buttons — always below, never overlapping */}
      <div className="flex flex-col gap-1.5 mt-2 pt-2 border-t border-border/30">
        {onRenew && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                disabled={renewing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {renewed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 animate-bounce" />
                ) : (
                  <RefreshCw className={`w-3.5 h-3.5 ${renewing ? "animate-spin" : ""}`} />
                )}
                {renewed ? "Renovado ✅" : "Renovou"}
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmar renovação</AlertDialogTitle>
                <AlertDialogDescription>
                  Confirmar renovação de <strong>{client.name}</strong>?<br />
                  Plano: {client.plan} • Valor: R$ {client.valorPlano.toFixed(2)}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleRenew}>Confirmar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        <a
          href={buildRemarketingUrl(client)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors text-xs font-medium"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          Remarketing
        </a>
        <a
          href={buildRecuperarUrl(client)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors text-xs font-medium"
        >
          <Gift className="w-3.5 h-3.5" />
          Recuperar Cliente 🎁
        </a>
      </div>
    </div>
  );
}

interface ExpirationDashboardProps {
  clients: Client[];
  onRenew?: (id: string) => void;
}

export function ExpirationDashboard({ clients, onRenew }: ExpirationDashboardProps) {
  const venceHoje = clients.filter((c) => getDaysUntilExpiration(c.expirationDate) === 0);
  const vencidos = clients.filter((c) => getDaysUntilExpiration(c.expirationDate) < 0);
  const vence3dias = clients.filter((c) => {
    const days = getDaysUntilExpiration(c.expirationDate);
    return days > 0 && days <= 3;
  });
  const vence7dias = clients.filter((c) => {
    const days = getDaysUntilExpiration(c.expirationDate);
    return days > 3 && days <= 7;
  });

  if (venceHoje.length === 0 && vencidos.length === 0 && vence3dias.length === 0 && vence7dias.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      <ExpirationSection
        title="Vencidos 🔴"
        icon={<XCircle className="w-4 h-4 text-destructive" />}
        clients={vencidos}
        accentClass="text-destructive"
        onRenew={onRenew}
        variant="expired"
      />
      <ExpirationSection
        title="Vence Hoje"
        icon={<AlertTriangle className="w-4 h-4 text-orange-500" />}
        clients={venceHoje}
        accentClass="text-orange-500"
        onRenew={onRenew}
      />
      <ExpirationSection
        title="Vence em 3 dias"
        icon={<Clock className="w-4 h-4 text-orange-400" />}
        clients={vence3dias}
        accentClass="text-orange-400"
        onRenew={onRenew}
      />
      <ExpirationSection
        title="Vence em 7 dias"
        icon={<CalendarClock className="w-4 h-4 text-yellow-400" />}
        clients={vence7dias}
        accentClass="text-yellow-400"
        onRenew={onRenew}
      />
    </div>
  );
}
