import { useState, useMemo } from "react";
import { Payment } from "@/hooks/usePayments";
import { Client, calcularCustoSistema, formatDateBR } from "@/types/client";
import { RefreshCw, X, Search } from "lucide-react";
import { AnimatedValue } from "@/components/AnimatedValue";

interface RenewedClientsCardProps {
  payments: Payment[];
  clients: Client[];
}

function getPaymentDuracaoDias(p: Payment): number {
  const plano = (p.plano ?? "").toLowerCase();
  if (plano.includes("ultra") || plano.includes("vip")) return 365;
  if (plano.includes("premium") || plano.includes("gold")) return 180;
  if (plano.includes("standard") || plano.includes("famíl") || plano.includes("familia") || plano.includes("plus")) return 90;
  return 31;
}

interface RenewalDetail {
  id: string;
  clientId: string;
  clientName: string;
  painel: string;
  plano: string;
  valorPago: number;
  custoSistema: number;
  lucroLiquido: number;
  data: string;
}

function buildDetails(payments: Payment[], clientsMap: Map<string, Client>): RenewalDetail[] {
  return payments.map((p) => {
    const dias = getPaymentDuracaoDias(p);
    const client = clientsMap.get(p.clientId);
    const devices = client?.devices ?? 1;
    const custo = calcularCustoSistema(p.painel, dias, devices);
    return {
      id: p.id,
      clientId: p.clientId,
      clientName: client?.name ?? "Cliente removido",
      painel: p.painel ?? "UNITV",
      plano: p.plano ?? "Basic",
      valorPago: p.valorPago,
      custoSistema: custo,
      lucroLiquido: p.valorPago - custo,
      data: p.dataPagamento,
    };
  });
}

export function RenewedClientsCard({ payments, clients }: RenewedClientsCardProps) {
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");

  const clientsMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString().split("T")[0];

  const counts = useMemo(() => {
    const hoje = payments.filter((p) => p.dataPagamento.split("T")[0] === todayStr).length;
    const semana = payments.filter((p) => {
      const d = p.dataPagamento.split("T")[0];
      return d >= sevenDaysAgoStr && d <= todayStr;
    }).length;
    const mes = payments.filter((p) => {
      const date = new Date(p.dataPagamento);
      return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
    }).length;
    return { hoje, semana, mes };
  }, [payments, todayStr, sevenDaysAgoStr]);

  const allDetails = useMemo(() => {
    const details = buildDetails(payments, clientsMap).sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
    if (!search.trim()) return details;
    const q = search.toLowerCase();
    return details.filter((d) => d.clientName.toLowerCase().includes(q));
  }, [payments, clientsMap, search]);

  return (
    <>
      <div
        onClick={() => setShowModal(true)}
        className="card-gradient border border-border rounded-xl p-5 flex items-center gap-4 animate-fade-in hover:border-primary/30 transition-colors min-h-[88px] cursor-pointer"
      >
        <div className="w-11 h-11 rounded-lg flex items-center justify-center border shrink-0 bg-amber-400/10 border-amber-400/20">
          <RefreshCw className="w-5 h-5 text-amber-400" />
        </div>
        <div className="min-w-0">
          <p className="text-muted-foreground text-[11px] uppercase tracking-wider font-medium">Clientes Renovados 🔄</p>
          <div className="flex items-baseline gap-3">
            <span className="text-foreground font-semibold text-xl leading-tight">
              <AnimatedValue value={counts.hoje} prefix="" decimals={0} />
            </span>
            <span className="text-muted-foreground text-xs">hoje</span>
            <span className="text-muted-foreground text-[10px]">•</span>
            <span className="text-foreground font-medium text-sm">{counts.semana}</span>
            <span className="text-muted-foreground text-xs">7d</span>
            <span className="text-muted-foreground text-[10px]">•</span>
            <span className="text-foreground font-medium text-sm">{counts.mes}</span>
            <span className="text-muted-foreground text-xs">mês</span>
          </div>
          <p className="text-muted-foreground text-[10px] mt-0.5 leading-tight">Clique para ver detalhes</p>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative w-full max-w-4xl card-gradient border border-border rounded-xl shadow-2xl animate-fade-in max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div>
                <h2 className="text-lg font-bold text-foreground">Clientes Renovados 🔄</h2>
                <p className="text-muted-foreground text-sm">Histórico completo de renovações</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b border-border">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por nome do cliente..."
                  className="w-full pl-9 pr-4 py-2 bg-muted/30 border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-colors"
                />
              </div>
            </div>
            <div className="overflow-auto flex-1 p-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Cliente</th>
                    <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Painel</th>
                    <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Plano</th>
                    <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Valor</th>
                    <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Custo</th>
                    <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Lucro</th>
                    <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Data</th>
                  </tr>
                </thead>
                <tbody>
                  {allDetails.map((d) => (
                    <tr key={d.id} className="border-b border-border/50 hover:bg-muted/20">
                      <td className="py-2 px-3 text-foreground font-medium">{d.clientName}</td>
                      <td className="py-2 px-3 text-muted-foreground">{d.painel}</td>
                      <td className="py-2 px-3 text-foreground">{d.plano}</td>
                      <td className="py-2 px-3 text-right text-foreground">R$ {d.valorPago.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right text-destructive">-R$ {d.custoSistema.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right text-emerald-400 font-medium">R$ {d.lucroLiquido.toFixed(2)}</td>
                      <td className="py-2 px-3 text-muted-foreground">{formatDateBR(d.data.split("T")[0])}</td>
                    </tr>
                  ))}
                  {allDetails.length === 0 && (
                    <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">Nenhuma renovação encontrada.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
