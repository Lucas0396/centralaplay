export type ClientStatus = "active" | "expiring" | "expired";

export type ClientPlan = "Basic" | "Standard" | "Premium" | "Ultra" | "Básico" | "Família" | "Gold" | "VIP" | "Plus";

export type ClientPainel = "UNITV" | "LIVE";

export type RenewalPriority = "high" | "medium" | "low";

// Plan configuration with duration and default value
export interface PlanConfig {
  nome: string;
  duracaoDias: number;
  valor: number;
  descricao: string;
}

// Plans per painel with full config
export const PLAN_CONFIGS: Record<ClientPainel, PlanConfig[]> = {
  UNITV: [
    { nome: "Básico", duracaoDias: 31, valor: 35, descricao: "31 dias" },
    { nome: "Família", duracaoDias: 90, valor: 90, descricao: "3 meses" },
    { nome: "Gold", duracaoDias: 180, valor: 170, descricao: "6 meses" },
    { nome: "VIP", duracaoDias: 365, valor: 340, descricao: "12 meses" },
  ],
  LIVE: [
    { nome: "Básico", duracaoDias: 31, valor: 25, descricao: "Mensal" },
    { nome: "Plus", duracaoDias: 90, valor: 98, descricao: "3 meses" },
    { nome: "Família", duracaoDias: 90, valor: 119, descricao: "3 meses" },
  ],
};

// Flat list of plan names per painel (for backwards compat)
export const PLANS_BY_PAINEL: Record<ClientPainel, readonly string[]> = {
  UNITV: PLAN_CONFIGS.UNITV.map((p) => p.nome),
  LIVE: PLAN_CONFIGS.LIVE.map((p) => p.nome),
};

// Helper to find plan config
export function getPlanConfig(painel: ClientPainel, planName: string): PlanConfig | undefined {
  return PLAN_CONFIGS[painel].find((p) => p.nome === planName);
}

// Default plan values (derived from configs)
export const DEFAULT_PLAN_VALUES: Record<ClientPainel, Record<string, number>> = {
  UNITV: Object.fromEntries(PLAN_CONFIGS.UNITV.map((p) => [p.nome, p.valor])),
  LIVE: Object.fromEntries(PLAN_CONFIGS.LIVE.map((p) => [p.nome, p.valor])),
};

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
  duracaoPlano: string;
  duracaoDias: number;
  linkPagamento: string;
  valorPlano: number;
  dataPagamento: string | null;
}

// System payment links based on painel
export const PAYMENT_LINKS: Record<ClientPainel, string> = {
  LIVE: "https://planosiptv.lovable.app",
  UNITV: "https://planosunitv.lovable.app",
};

/**
 * Calculate expiration date based on duration in days.
 * No longer depends on painel — uses duracaoDias directly.
 */
export function calcularVencimento(_painel: ClientPainel, dataRenovacao: string, duracaoDias: number = 31): string {
  const [y, m, d] = dataRenovacao.split("-").map(Number);
  const renov = new Date(y, m - 1, d);
  renov.setDate(renov.getDate() + duracaoDias);
  return renov.toISOString().split("T")[0];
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
  if (days <= 0) return "high";
  if (days <= 3) return "medium";
  return "low";
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

// System cost per panel (monthly)
export const CUSTO_MENSAL_PAINEL: Record<ClientPainel, number> = {
  UNITV: 12,
  LIVE: 7,
};

/**
 * Calculate system cost for a payment based on panel, plan duration, and devices.
 * LIVE: R$7 × devices × months. UNITV: R$12 × months (devices not applied).
 */
export function calcularCustoSistema(painel: string | null, duracaoDias: number, devices: number = 1): number {
  const p = (painel?.toUpperCase() ?? "UNITV") as ClientPainel;
  const custoMensal = CUSTO_MENSAL_PAINEL[p] ?? 12;
  const meses = Math.max(1, Math.round(duracaoDias / 31));
  if (p === "LIVE") {
    const devs = Math.max(1, devices);
    return custoMensal * devs * meses;
  }
  return custoMensal * meses;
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
      message = `Olá ${client.name} 👋\n\nPassando para avisar que seu acesso vence em ${vencimento}.\n\nPara evitar qualquer interrupção, você já pode realizar a renovação pelo link abaixo:\n\n${paymentLink}\n\nQualquer dúvida estou por aqui 🙂`;
      break;
    case "3days":
      message = `Olá ${client.name} 👋\n\nSeu acesso está próximo do vencimento (${vencimento}).\n\nPara continuar utilizando normalmente, realize a renovação pelo link abaixo:\n\n${paymentLink}\n\nAssim que pagar, me envie o comprovante para confirmar ✅`;
      break;
    case "today":
      message = `Olá ${client.name} 👋\n\nSeu acesso vence hoje (${vencimento}).\n\nPara evitar a suspensão, faça a renovação pelo link abaixo:\n\n${paymentLink}\n\nApós o pagamento, me envie o comprovante para ativação imediata ✅`;
      break;
    default:
      message = `Olá ${client.name} 👋\n\nSeu acesso vence em ${vencimento}.\n\nPara continuar sem interrupções, faça a renovação pelo link abaixo:\n\n${paymentLink}\n\nAssim que pagar, me envie o comprovante ✅`;
      break;
  }

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
