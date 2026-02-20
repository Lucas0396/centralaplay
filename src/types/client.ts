export type ClientStatus = "active" | "expiring" | "expired";

export type ClientPlan = "Basic" | "Standard" | "Premium" | "Ultra";

export type ClientPainel = "UniTV" | "Live";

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
  expirationDate: string;
  notes: string;
  createdAt: string;
  painel: ClientPainel;
  whatsapp: string;
  duracaoPlano: ClientDuracaoPlano;
  linkPagamento: string;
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
