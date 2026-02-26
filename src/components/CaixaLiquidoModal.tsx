import { useMemo } from "react";
import { Payment } from "@/hooks/usePayments";
import { Client, calcularCustoSistema, formatDateBR, CUSTO_MENSAL_PAINEL } from "@/types/client";
import { X } from "lucide-react";

interface CaixaLiquidoModalProps {
  payments: Payment[];
  clients: Client[];
  onClose: () => void;
}

function getPaymentDuracaoDias(p: Payment): number {
  const plano = (p.plano ?? "").toLowerCase();
  if (plano.includes("ultra") || plano.includes("vip")) return 365;
  if (plano.includes("premium") || plano.includes("gold")) return 180;
  if (plano.includes("standard") || plano.includes("famíl") || plano.includes("familia") || plano.includes("plus")) return 90;
  return 31;
}

export function CaixaLiquidoModal({ payments, clients, onClose }: CaixaLiquidoModalProps) {
  const today = new Date();
  const clientsMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const pagamentosMes = useMemo(() =>
    payments.filter((p) => {
      const d = new Date(p.dataPagamento);
      return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth();
    }).sort((a, b) => new Date(b.dataPagamento).getTime() - new Date(a.dataPagamento).getTime()),
  [payments]);

  const details = useMemo(() =>
    pagamentosMes.map((p) => {
      const dias = getPaymentDuracaoDias(p);
      const meses = Math.max(1, Math.round(dias / 31));
      const painel = (p.painel?.toUpperCase() ?? "UNITV") as "UNITV" | "LIVE";
      const custoMensal = CUSTO_MENSAL_PAINEL[painel] ?? 12;
      const client = clientsMap.get(p.clientId);
      const devices = client?.devices ?? 1;
      const custo = calcularCustoSistema(p.painel, dias, devices);
      const lucro = p.valorPago - custo;
      const clientName = client?.name ?? "Cliente removido";
      return { ...p, meses, custoMensal, custo, lucro, painel, dias, clientName, devices };
    }),
  [pagamentosMes, clientsMap]);

  const totalBruto = details.reduce((s, d) => s + d.valorPago, 0);
  const totalCusto = details.reduce((s, d) => s + d.custo, 0);
  const totalLiquido = totalBruto - totalCusto;

  // Summary per panel
  const resumoPorPainel = useMemo(() => {
    const paineis = ["LIVE", "UNITV"] as const;
    return paineis.map((painel) => {
      const items = details.filter((d) => d.painel === painel);
      const recebido = items.reduce((s, d) => s + d.valorPago, 0);
      const custo = items.reduce((s, d) => s + d.custo, 0);
      const lucro = recebido - custo;
      return { painel, recebido, custo, lucro, count: items.length };
    });
  }, [details]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-4xl card-gradient border border-border rounded-xl shadow-2xl animate-fade-in max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div>
            <h2 className="text-lg font-bold text-foreground">💰 Detalhes do Caixa Líquido</h2>
            <p className="text-muted-foreground text-sm">Lucro real após custos do sistema — mês atual</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-border bg-muted/10">
          <div className="flex flex-wrap gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Regra UniTV: </span>
              <span className="text-foreground font-medium">R$ {CUSTO_MENSAL_PAINEL.UNITV} × meses do plano</span>
            </div>
            <div>
              <span className="text-muted-foreground">Regra Live: </span>
              <span className="text-foreground font-medium">R$ {CUSTO_MENSAL_PAINEL.LIVE} × dispositivos × meses do plano</span>
            </div>
          </div>
        </div>

        <div className="overflow-auto flex-1 p-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Cliente</th>
                <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Painel</th>
                <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Plano</th>
                <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Valor Pago</th>
                <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Custo Sistema</th>
                <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Lucro Líquido</th>
                <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase">Data</th>
              </tr>
            </thead>
            <tbody>
              {details.map((d) => (
                <tr key={d.id} className="border-b border-border/50 hover:bg-muted/20">
                  <td className="py-2 px-3 text-foreground font-medium">{d.clientName}</td>
                  <td className="py-2 px-3 text-muted-foreground">{d.painel}</td>
                  <td className="py-2 px-3 text-foreground">
                    <div>{d.plano}</div>
                    <div className="text-[10px] text-muted-foreground">{d.meses} mês(es) • R${d.custoMensal}/mês</div>
                  </td>
                  <td className="py-2 px-3 text-right text-foreground">R$ {d.valorPago.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right text-destructive">-R$ {d.custo.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right text-emerald-400 font-medium">R$ {d.lucro.toFixed(2)}</td>
                  <td className="py-2 px-3 text-muted-foreground">{formatDateBR(d.dataPagamento.split("T")[0])}</td>
                </tr>
              ))}
              {details.length === 0 && (
                <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">Nenhum pagamento no mês atual.</td></tr>
              )}
            </tbody>
          </table>

          {/* Financial Summary by Panel */}
          {details.length > 0 && (
            <div className="mt-6 space-y-3">
              <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">📊 Resumo por Painel</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {resumoPorPainel.map(({ painel, recebido, custo, lucro, count }) => (
                  <div key={painel} className="border border-border rounded-lg p-4 bg-muted/10">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-bold text-foreground text-sm">{painel}</h4>
                      <span className="text-xs text-muted-foreground">{count} renovação(ões)</span>
                    </div>
                    <div className="space-y-1.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Recebido:</span>
                        <span className="text-foreground font-medium">R$ {recebido.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Custo sistema:</span>
                        <span className="text-destructive font-medium">-R$ {custo.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Seu lucro:</span>
                        <span className="text-emerald-400 font-bold">R$ {lucro.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between pt-1.5 border-t border-border">
                        <span className="text-muted-foreground">Repassar {painel}:</span>
                        <span className="text-amber-400 font-semibold">R$ {custo.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-border flex flex-wrap gap-6 text-sm">
          <div>
            <span className="text-muted-foreground">Bruto: </span>
            <span className="text-foreground font-semibold">R$ {totalBruto.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Custos: </span>
            <span className="text-destructive font-semibold">-R$ {totalCusto.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Líquido: </span>
            <span className="text-emerald-400 font-bold">R$ {totalLiquido.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
