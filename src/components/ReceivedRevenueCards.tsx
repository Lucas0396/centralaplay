import { useState } from "react";
import { Payment } from "@/hooks/usePayments";
import { BadgeCheck, CalendarCheck, CalendarRange, Wallet, PiggyBank } from "lucide-react";
import { AnimatedValue } from "@/components/AnimatedValue";
import { calcularCustoSistema } from "@/types/client";
import { CaixaLiquidoModal } from "@/components/CaixaLiquidoModal";
import { Client } from "@/types/client";

interface ReceivedRevenueCardsProps {
  payments: Payment[];
  clients: Client[];
}

const defaultDescriptions: Record<string, string> = {
  "Recebido 7 dias": "Últimos 7 dias corridos",
  "Recebido Mês": "Total recebido no mês atual",
  "Caixa Bruto": "Total bruto recebido no mês",
  "Caixa Líquido": "Lucro real após custos do sistema",
};

function getPaymentDuracaoDias(p: Payment): number {
  const plano = (p.plano ?? "").toLowerCase();
  if (plano.includes("ultra") || plano.includes("vip")) return 365;
  if (plano.includes("premium") || plano.includes("gold")) return 180;
  if (plano.includes("standard") || plano.includes("famíl") || plano.includes("familia") || plano.includes("plus")) return 90;
  return 31;
}

// Extrai a parte YYYY-MM-DD da string de data (sem converter timezone)
// O campo data_pagamento já armazena o dia correto do pagamento
function extractDatePart(dateStr: string): string {
  return dateStr.replace(" ", "T").split("T")[0];
}

function getTodayBrazil(): { todayStr: string; currentMonth: number; currentYear: number } {
  const now = new Date();
  const todayStr = now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const [y, m] = todayStr.split("-").map(Number);
  return { todayStr, currentMonth: m - 1, currentYear: y };
}

export function ReceivedRevenueCards({ payments, clients }: ReceivedRevenueCardsProps) {
  const [showLiquidoModal, setShowLiquidoModal] = useState(false);

  const clientsMap = new Map(clients.map((c) => [c.id, c]));

  const { todayStr, currentMonth, currentYear } = getTodayBrazil();

  // 7 dias atrás no fuso do Brasil
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sevenDaysAgoStr = sevenDaysAgo.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

  // Recalcular SEMPRE do zero - filter() pega TODOS os pagamentos de hoje
  const pagamentosHoje = payments.filter((p) => extractDatePart(p.dataPagamento) === todayStr);
  const receitaHoje = pagamentosHoje.reduce((sum, p) => sum + p.valorPago, 0);
  const quantidadeHoje = pagamentosHoje.length;

  // Recalcular do zero - últimos 7 dias
  const receitaSemana = payments
    .filter((p) => {
      const d = extractDatePart(p.dataPagamento);
      return d >= sevenDaysAgoStr && d <= todayStr;
    })
    .reduce((sum, p) => sum + p.valorPago, 0);

  const pagamentosMes = payments.filter((p) => {
    const d = extractDatePart(p.dataPagamento);
    const [y, m] = d.split("-").map(Number);
    return y === currentYear && (m - 1) === currentMonth;
  });

  const receitaMes = pagamentosMes.reduce((sum, p) => sum + p.valorPago, 0);
  const caixaBruto = receitaMes;

  const custoTotalMes = pagamentosMes.reduce((sum, p) => {
    const dias = getPaymentDuracaoDias(p);
    const devices = clientsMap.get(p.clientId)?.devices ?? 1;
    return sum + calcularCustoSistema(p.painel, dias, devices);
  }, 0);

  const caixaLiquido = caixaBruto - custoTotalMes;

  const descricaoHoje = quantidadeHoje > 0
    ? `${quantidadeHoje} pagamento${quantidadeHoje !== 1 ? "s" : ""} confirmado${quantidadeHoje !== 1 ? "s" : ""} hoje`
    : "Nenhum pagamento hoje";

  const cards = [
    { label: "Recebido Hoje", value: receitaHoje, icon: BadgeCheck, color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20", clickable: false, desc: descricaoHoje },
    { label: "Recebido 7 dias", value: receitaSemana, icon: CalendarCheck, color: "text-teal-400", bg: "bg-teal-400/10 border-teal-400/20", clickable: false, desc: defaultDescriptions["Recebido 7 dias"] },
    { label: "Recebido Mês", value: receitaMes, icon: CalendarRange, color: "text-cyan-400", bg: "bg-cyan-400/10 border-cyan-400/20", clickable: false, desc: defaultDescriptions["Recebido Mês"] },
    { label: "Caixa Bruto", value: caixaBruto, icon: Wallet, color: "text-blue-400", bg: "bg-blue-400/10 border-blue-400/20", clickable: false, desc: defaultDescriptions["Caixa Bruto"] },
    { label: "Caixa Líquido", value: caixaLiquido, icon: PiggyBank, color: "text-violet-400", bg: "bg-violet-400/10 border-violet-400/20", clickable: true, desc: defaultDescriptions["Caixa Líquido"] },
  ];

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {cards.map(({ label, value, icon: Icon, color, bg, clickable, desc }) => (
          <div
            key={label}
            onClick={clickable ? () => setShowLiquidoModal(true) : undefined}
            className={`card-gradient border border-border rounded-xl p-5 flex items-center gap-4 animate-fade-in hover:border-primary/30 transition-colors min-h-[88px] ${clickable ? "cursor-pointer" : ""}`}
          >
            <div className={`w-11 h-11 rounded-lg flex items-center justify-center border shrink-0 ${bg}`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <div className="min-w-0">
              <p className="text-muted-foreground text-[11px] uppercase tracking-wider font-medium">{label}</p>
              <p className="text-foreground font-semibold text-xl sm:text-2xl leading-tight whitespace-nowrap">
                <AnimatedValue value={value} />
              </p>
              <p className="text-muted-foreground text-[10px] mt-0.5 leading-tight">
                {desc}
                {clickable && " • Clique para detalhes"}
              </p>
            </div>
          </div>
        ))}
      </div>
      {showLiquidoModal && <CaixaLiquidoModal payments={payments} clients={clients} onClose={() => setShowLiquidoModal(false)} />}
    </>
  );
}
