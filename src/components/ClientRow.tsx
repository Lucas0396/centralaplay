import { Client, ClientStatus, getClientStatus, getDaysUntilExpiration, ClientPlan, getRenewalPriority, RenewalPriority, formatDateBR, buildWhatsAppUrl } from "@/types/client";
import { Edit2, Trash2, Eye, EyeOff, Copy, Check, MessageCircle } from "lucide-react";
import { useState } from "react";

interface ClientRowProps {
  client: Client;
  onEdit: (client: Client) => void;
  onDelete: (id: string) => void;
}

const statusLabel: Record<ClientStatus, string> = {
  active: "Ativo",
  expiring: "Expirando",
  expired: "Vencido",
};

const planColors: Record<ClientPlan, string> = {
  Basic: "text-muted-foreground border-border bg-muted/30",
  Standard: "text-primary border-primary/30 bg-primary/10",
  Premium: "text-accent border-accent/30 bg-accent/10",
  Ultra: "text-yellow-400 border-yellow-400/30 bg-yellow-400/10",
};

const priorityConfig: Record<RenewalPriority, { emoji: string; label: string; className: string }> = {
  high: { emoji: "🔴", label: "Alta", className: "text-destructive bg-destructive/10 border-destructive/20" },
  medium: { emoji: "🟠", label: "Média", className: "text-orange-400 bg-orange-400/10 border-orange-400/20" },
  low: { emoji: "🟡", label: "Baixa", className: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20" },
};

export function ClientRow({ client, onEdit, onDelete }: ClientRowProps) {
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
          <span className={`text-xs font-medium px-2 py-0.5 rounded border ${planColors[client.plan]}`}>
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
      <td className="py-3 px-4">
        <div>
          <p className="text-sm text-foreground">{formatDateBR(client.expirationDate)}</p>
          <p className="text-xs text-muted-foreground">
            {days < 0 ? `Venceu há ${Math.abs(days)}d` : `${days}d restantes`}
          </p>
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
          <a
            href={buildWhatsAppUrl(client)}
            target="_blank"
            rel="noopener noreferrer"
            title="Avisar Cliente"
            className="p-1.5 rounded-md text-green-400 hover:text-green-300 hover:bg-green-400/10 transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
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
