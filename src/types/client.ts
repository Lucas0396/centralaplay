export type ClientStatus = "active" | "expiring" | "expired";

// Plans per painel
export const PLANS_BY_PAINEL = {
  UNITV: ["Básico", "Família", "Gold", "VIP"] as const,
  LIVE: ["Básico", "Plus", "Família"] as const,
};

export type ClientPlan = "Basic" | "Standard" | "Premium" | "Ultra" | "Básico" | "Família" | "Gold" | "VIP" | "Plus";

export type ClientPainel = "UNITV" | "LIVE";

export type ClientDuracaoPlano = "30 dias" | "90 dias";

export type RenewalPriority = "high" | "medium" | "low";

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  plan: ClientPlan;
  devices: number;
  username: string;
  password: string;
  startDate: string;
  dataRenovacao: string;
  expirationDate: string;
  notes: string;
  createdAt: string;
  painel: ClientPainel;
  whatsapp: string;
  duracaoPlano: ClientDuracaoPlano;
  linkPagamento: string;
  valorPlano: number;
  dataPagamento: string | null;
}

// System payment links based on painel
export const PAYMENT_LINKS: Record<ClientPainel, string> = {
  LIVE: "https://planosiptv.lovable.app",
  UNITV: "https://planosunitv.lovable.app",
};

// Default plan values
export const DEFAULT_PLAN_VALUES: Record<ClientPainel, Record<string, number>> = {
  LIVE: { "Básico": 25, "Plus": 25, "Família": 25 },
  UNITV: { "Básico": 35, "Família": 35, "Gold": 35, "VIP": 35 },
};

export function calcularVencimento(painel: ClientPainel, dataRenovacao: string): string {
  const [y, m, d] = dataRenovacao.split("-").map(Number);
  const renov = new Date(y, m - 1, d);

  if (painel === "LIVE") {
    const next = new Date(renov);
    next.setMonth(next.getMonth() + 1);
    return next.toISOString().split("T")[0];
  } else {
    const next = new Date(renov);
    next.setDate(next.getDate() + 31);
    return next.toISOString().split("T")[0];
  }
}

export function getDaysUntilExpiration(expirationDate: string): number {
  const [ey, em, ed] = expirationDate.split("-").map(Number);
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const expMidnight = new Date(ey, em - 1, ed);
  return Math.round((expMidnight.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
}

export function getClientStatus(expirationDate: string): ClientStatus {
  const diffDays = getDaysUntilExpiration(expirationDate);
  if (diffDays < 0) return "expired";
  if (diffDays <= 7) return "expiring";
  return "active";
}

export function getRenewalPriority(client: Client): RenewalPriority {
  const days = getDaysUntilExpiration(client.expirationDate);
  const status = getClientStatus(client.expirationDate);

  if (status === "active" && days > 3) return "high";
  if (days >= -3 && days <= 3) return "medium";
  return "low";
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

export type MessagePhase = "7days" | "3days" | "today" | "default";

export function getMessagePhase(expirationDate: string): MessagePhase {
  const days = getDaysUntilExpiration(expirationDate);
  if (days === 0) return "today";
  if (days > 0 && days <= 3) return "3days";
  if (days > 3 && days <= 7) return "7days";
  return "default";
}

export function buildWhatsAppUrl(client: Client): string {
  const paymentLink = client.linkPagamento || PAYMENT_LINKS[client.painel];
  const vencimento = formatDateBR(client.expirationDate);
  const phone = client.phone.replace(/\D/g, "");
  const phase = getMessagePhase(client.expirationDate);

  let message = "";

  switch (phase) {
    case "7days":
      message = `Olá ${client.name} 👋

Passando só pra avisar que seu acesso (${client.painel}) vence em ${vencimento}.

Pode renovar quando for melhor pra você pelo link abaixo:

${paymentLink}

Qualquer dúvida só me chamar 🙂`;
      break;

    case "3days":
      message = `Olá ${client.name} 👋

Seu acesso (${client.painel}) vence em ${vencimento}.

Para evitar interrupções, já pode renovar pelo link:

${paymentLink}

Após o pagamento, me envia o comprovante ✅`;
      break;

    case "today":
      message = `Olá ${client.name} ⚠️

Seu acesso (${client.painel}) vence HOJE.

Para não perder o acesso, faça a renovação agora:

${paymentLink}

Assim que pagar, me envia o comprovante para liberar imediatamente ✅`;
      break;

    default:
      message = `Olá ${client.name} 👋

Seu acesso IPTV (${client.painel}) vence em ${vencimento}.

Para continuar sem interrupções, faça a renovação pelo link abaixo:

${paymentLink}

Assim que pagar, me envia o comprovante ✅`;
      break;
  }

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
