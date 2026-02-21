import { Client, ClientStatus, getClientStatus, getDaysUntilExpiration, ClientPlan, getRenewalPriority, RenewalPriority, formatDateBR, buildWhatsAppUrl } from "@/types/client";
import { Edit2, Trash2, Eye, EyeOff, Copy, Check, RefreshCw } from "lucide-react";
import { useState } from "react";

interface ClientRowProps {
  client: Client;
  onEdit: (client: Client) => void;
  onDelete: (id: string) => void;
  onRenew: (id: string) => void;
}

const statusLabel: Record<ClientStatus, string> = {
  active: "Ativo",
  expiring: "Expirando",
  expired: "Vencido",
};

const priorityConfig: Record<RenewalPriority, { emoji: string; label: string; className: string }> = {
  high: { emoji: "🔴", label: "Alta", className: "text-destructive bg-destructive/10 border-destructive/20" },
  medium: { emoji: "🟠", label: "Média", className: "text-orange-400 bg-orange-400/10 border-orange-400/20" },
  low: { emoji: "🟡", label: "Baixa", className: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20" },
};

// WhatsApp SVG icon
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

export function ClientRow({ client, onEdit, onDelete, onRenew }: ClientRowProps) {
  const status = getClientStatus(client.expirationDate);
  const days = getDaysUntilExpiration(client.expirationDate);
  const priority = getRenewalPriority(client);
  const [showPass, setShowPass] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const pCfg = priorityConfig[priority];

  const daysLabel = days < 0
    ? `Venceu há ${Math.abs(days)}d`
    : days === 0
    ? "Vence hoje"
    : days === 1
    ? "Vence em 1 dia"
    : `Vence em ${days} dias`;

  return (
    <tr className="border-b border-border hover:bg-muted/20 transition-colors group animate-fade-in">
      <td className="py-3 px-4">
        <div>
          <p className="font-medium text-foreground text-sm">{client.name}</p>
          <p className="text-muted-foreground text-xs font-mono">{client.phone}</p>
        </div>
      </td>
      <td className="py-3 px-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium px-2 py-0.5 rounded border text-primary border-primary/30 bg-primary/10">
            {client.plan}
          </span>
          <span className="text-xs text-muted-foreground">{client.painel}</span>
        </div>
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-1.5">
          <code className="text-xs text-muted-foreground bg-muted/40 px-2 py-0.5 rounded">
            {client.username}
          </code>
          <div className="flex items-center gap-1">
            <code className="text-xs text-muted-foreground bg-muted/40 px-2 py-0.5 rounded">
              {showPass ? client.password : "••••••"}
            </code>
            <button
              onClick={() => setShowPass(!showPass)}
              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground transition-all"
            >
              {showPass ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            </button>
            <button
              onClick={() => handleCopy(`Usuário: ${client.username}\nSenha: ${client.password}`)}
              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-all"
            >
              {copied ? <Check className="w-3 h-3 text-status-active" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>
        </div>
      </td>
      <td className="py-3 px-4 text-sm text-muted-foreground">
        {client.devices}x
      </td>
      <td className="py-3 px-4 text-sm text-muted-foreground">
        R$ {client.valorPlano.toFixed(2)}
      </td>
      <td className="py-3 px-4">
        <div>
          <p className="text-sm text-foreground">{formatDateBR(client.expirationDate)}</p>
          <p className="text-xs text-muted-foreground">{daysLabel}</p>
        </div>
      </td>
      <td className="py-3 px-4">
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full status-${status}`}>
          {statusLabel[status]}
        </span>
      </td>
      <td className="py-3 px-4">
        <span className={`text-xs font-medium px-2 py-0.5 rounded border ${pCfg.className}`}>
          {pCfg.emoji} {pCfg.label}
        </span>
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onRenew(client.id)}
            title="Marcar como Renovado"
            className="p-1.5 rounded-md text-emerald-400 hover:text-emerald-300 hover:bg-emerald-400/10 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <a
            href={buildWhatsAppUrl(client)}
            target="_blank"
            rel="noopener noreferrer"
            title="Avisar Cliente"
            className="p-1.5 rounded-md text-green-400 hover:text-green-300 hover:bg-green-400/10 transition-colors"
          >
            <WhatsAppIcon className="w-4 h-4" />
          </a>
          <button
            onClick={() => onEdit(client)}
            className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors opacity-0 group-hover:opacity-100"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(client.id)}
            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
}
