export type ClientStatus = "active" | "expiring" | "expired";

export type ClientPlan = "Basic" | "Standard" | "Premium" | "Ultra";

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
}

// System payment links based on painel
export const PAYMENT_LINKS: Record<ClientPainel, string> = {
  LIVE: "https://planosiptv.lovable.app",
  UNITV: "https://planosunitv.lovable.app",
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

export function getClientStatus(expirationDate: string): ClientStatus {
  const today = new Date();
  const expDate = new Date(expirationDate);
  const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "expired";
  if (diffDays <= 7) return "expiring";
  return "active";
}

export function getDaysUntilExpiration(expirationDate: string): number {
  const today = new Date();
  const expDate = new Date(expirationDate);
  return Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getRenewalPriority(client: Client): RenewalPriority {
  const status = getClientStatus(client.expirationDate);
  const days = getDaysUntilExpiration(client.expirationDate);

  // HIGH: active clients (renewed before expiration)
  if (status === "active" && days > 3) return "high";
  // MEDIUM: expiring soon (within 3 days) or just expired (within 3 days)
  if (days >= -3 && days <= 3) return "medium";
  // LOW: expired for more than 3 days
  return "low";
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

export function buildWhatsAppUrl(client: Client): string {
  const paymentLink = client.linkPagamento || PAYMENT_LINKS[client.painel];
  const vencimento = formatDateBR(client.expirationDate);
  const phone = client.phone.replace(/\D/g, "");

  const message = `Olá ${client.name} 👋

Seu acesso IPTV (${client.painel}) vence em ${vencimento}.

Para continuar sem interrupções, faça a renovação pelo link abaixo:

${paymentLink}

Assim que pagar, me envia o comprovante ✅`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
