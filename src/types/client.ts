export type ClientStatus = "active" | "expiring" | "expired";

export type ClientPlan = "Basic" | "Standard" | "Premium" | "Ultra";

export type ClientPainel = "UNITV" | "LIVE";

export type ClientDuracaoPlano = "30 dias" | "90 dias";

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

export function calcularVencimento(painel: ClientPainel, dataRenovacao: string): string {
  const [y, m, d] = dataRenovacao.split("-").map(Number);
  const renov = new Date(y, m - 1, d);

  if (painel === "LIVE") {
    // Same day next month (calendar based)
    const next = new Date(renov);
    next.setMonth(next.getMonth() + 1);
    return next.toISOString().split("T")[0];
  } else {
    // UNITV: +31 days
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
