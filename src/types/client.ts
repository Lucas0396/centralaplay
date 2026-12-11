export type ClientStatus = "active" | "expiring" | "expired";

export type ClientPlan = "Basic" | "Standard" | "Premium" | "Ultra" | "Básico" | "Família" | "Gold" | "VIP" | "Plus";

export type ClientPainel = "UNITV" | "LIVE" | "XPRIME";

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
  XPRIME: [
    { nome: "Básico", duracaoDias: 31, valor: 30, descricao: "31 dias" },
  ],
  LIVE: [
    { nome: "Básico", duracaoDias: 31, valor: 25, descricao: "Mensal" },
    { nome: "Plus", duracaoDias: 90, valor: 98, descricao: "3 meses" },
    { nome: "Família", duracaoDias: 90, valor: 119, descricao: "3 meses" },
  ],
};

// Flat list of plan names per painel (for backwards compat)
export const PLANS_BY_PAINEL: Record<ClientPainel, readonly string[]> = {
  XPRIME: PLAN_CONFIGS.XPRIME.map((p) => p.nome),
  UNITV: PLAN_CONFIGS.UNITV.map((p) => p.nome),
  LIVE: PLAN_CONFIGS.LIVE.map((p) => p.nome),
};

// Helper to find plan config
export function getPlanConfig(painel: ClientPainel, planName: string): PlanConfig | undefined {
  return PLAN_CONFIGS[painel].find((p) => p.nome === planName);
}

// Default plan values (derived from configs)
export const DEFAULT_PLAN_VALUES: Record<ClientPainel, Record<string, number>> = {
  XPRIME: Object.fromEntries(PLAN_CONFIGS.XPRIME.map((p) => [p.nome, p.valor])),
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
  XPRIME: "",
  LIVE: "https://planosaplay.lovable.app",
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
  XPRIME: 12,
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

export type MessagePhase = "7dias" | "3dias" | "hoje" | "vencido";

export function getMessagePhase(expirationDate: string): MessagePhase {
  const days = getDaysUntilExpiration(expirationDate);
  if (days < 0) return "vencido";
  if (days === 0) return "hoje";
  if (days <= 3) return "3dias";
  return "7dias";
}

export function gerarMensagemWhatsApp(client: Client, tipoAviso?: MessagePhase): string {
  const link = client.painel === "LIVE" ? PAYMENT_LINKS.LIVE : (client.linkPagamento || PAYMENT_LINKS[client.painel]);
  const nome = client.name;
  const data = formatDateBR(client.expirationDate);
  const fase = tipoAviso || getMessagePhase(client.expirationDate);

  switch (fase) {
    case "7dias":
      return `Olá ${nome}\n\nPassando para avisar que sua assinatura vence em ${data}.\n\nPara evitar qualquer interrupção, você pode realizar a renovação pelo link abaixo:\n\n➡️ *LINK DE PAGAMENTO:* ${link}`;

    case "3dias":
      return `Olá ${nome}\n\nSua assinatura está próximo do vencimento (${data}).\n\nPara continuar utilizando normalmente, realize a renovação pelo link abaixo:\n\n➡️ *LINK DE PAGAMENTO:* ${link}`;

    case "hoje":
      return `Olá ${nome}\n\nSua assinatura vence hoje.\n\nNão perca sua programação favorita! Renove seu plano pelo link abaixo:\n\n➡️ *LINK DE PAGAMENTO:* ${link}`;

    case "vencido":
      return `Olá ${nome}\n\nVi que sua assinatura venceu recentemente 👀\n\nNão fique sem assistir sua programação favorita! Renove hoje mesmo 🔄\n\nPara renovar é bem simples, basta acessar o link de pagamento abaixo 👇🏻\n\n➡️ *LINK DE PAGAMENTO:* ${link}`;
  }
}

export function buildWhatsAppUrl(client: Client, tipoAviso?: MessagePhase): string {
  const phone = client.phone.replace(/\D/g, "");
  const message = gerarMensagemWhatsApp(client, tipoAviso);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/**
 * Link de pagamento atual do cliente: o link cadastrado dele ou,
 * se vazio, o link do painel (UniTV → planosunitv, Live → sempre planosaplay).
 */
export function getLinkPagamento(client: Client): string {
  return client.painel === "LIVE" ? PAYMENT_LINKS.LIVE : (client.linkPagamento || PAYMENT_LINKS[client.painel]);
}

/** Mensagem de cobrança de renovação — usada apenas em clientes VENCIDOS. */
export function gerarMensagemCobrarRenovacao(client: Client): string {
  const link = getLinkPagamento(client);
  return `Olá, ${client.name}! Tudo bem? 😊\n\nIdentificamos que sua assinatura venceu recentemente.\n\nPara voltar a aproveitar sua programação favorita, basta realizar a renovação pelo link abaixo:\n\n🔗 LINK DE PAGAMENTO:\n${link}\n\nQualquer dúvida, estamos à disposição!`;
}

/** Mensagem de recuperação de cliente — usada apenas em clientes VENCIDOS. */
export function gerarMensagemRecuperarCliente(client: Client): string {
  const link = getLinkPagamento(client);
  return `Olá, ${client.name}! Sentimos sua falta! 😊\n\nQue tal voltar a aproveitar nossos canais, filmes, séries, novelas e toda a programação?\n\nEstamos com tudo pronto para receber você novamente!\n\nPara reativar sua assinatura, acesse:\n\n🔗 ${link}\n\nConte com a APLAY! ❤️`;
}

export function buildCobrarRenovacaoUrl(client: Client): string {
  const phone = client.phone.replace(/\D/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(gerarMensagemCobrarRenovacao(client))}`;
}

export function buildRecuperarClienteUrl(client: Client): string {
  const phone = client.phone.replace(/\D/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(gerarMensagemRecuperarCliente(client))}`;
}
