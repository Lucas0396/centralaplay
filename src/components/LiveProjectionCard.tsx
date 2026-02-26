import { useMemo, useState } from "react";
import { Payment } from "@/hooks/usePayments";
import { Client, getClientStatus, CUSTO_MENSAL_PAINEL } from "@/types/client";
import { AnimatedValue } from "@/components/AnimatedValue";
import { ExplainableCard } from "@/components/ExplainableCard";
import {
  TrendingUp, TrendingDown, Wallet,
  BarChart3, Calendar, Users,
} from "lucide-react";

interface LiveProjectionCardProps {
  payments: Payment[];
  clients: Client[];
}

const CUSTO_POR_CLIENTE = CUSTO_MENSAL_PAINEL.LIVE;

export function LiveProjectionCard({ payments, clients }: LiveProjectionCardProps) {
  const [totalClientesManual, setTotalClientesManual] = useState<number>(() => {
    const saved = localStorage.getItem("live21_total_clientes_ativos");
    return saved ? Number(saved) : 0;
  });
  const [editingClientes, setEditingClientes] = useState(false);
  const [clientesInput, setClientesInput] = useState(String(totalClientesManual));

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const stats = useMemo(() => {
    const liveClients = clients.filter(
      (c) => c.painel === "LIVE" && getClientStatus(c.expirationDate) !== "expired"
    );
    const clientesCadastrados = liveClients.length;
    const totalClientesAtivos = totalClientesManual > 0 ? totalClientesManual : clientesCadastrados;

    const livePagamentosMes = payments.filter((p) => {
      const d = new Date(p.dataPagamento);
      return (
        d.getFullYear() === currentYear &&
        d.getMonth() === currentMonth &&
        (p.painel?.toUpperCase() ?? "") === "LIVE"
      );
    });
    const clientesQuePagaram = livePagamentosMes.length;

    const avgLucroPerClient = clientesCadastrados > 0
      ? liveClients.reduce((sum, c) => sum + Math.max(0, (c.valorPlano || 0) - CUSTO_POR_CLIENTE), 0) / clientesCadastrados
      : 18;

    const receitaMensalPotencial = totalClientesAtivos * avgLucroPerClient;
    const receitaRecebida = livePagamentosMes.reduce(
      (sum, p) => sum + Math.max(0, p.valorPago - CUSTO_POR_CLIENTE), 0
    );

    const projecaoAnual = receitaMensalPotencial * 12;

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysRemaining = daysInMonth - today.getDate();

    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    const livePagamentosMesAnterior = payments.filter((p) => {
      const d = new Date(p.dataPagamento);
      return (
        d.getFullYear() === prevYear &&
        d.getMonth() === prevMonth &&
        (p.painel?.toUpperCase() ?? "") === "LIVE"
      );
    });
    const receitaMesAnterior = livePagamentosMesAnterior.reduce(
      (sum, p) => sum + Math.max(0, p.valorPago - CUSTO_POR_CLIENTE), 0
    );
    const crescimento = receitaRecebida > receitaMesAnterior;
    const diferencaReceita = receitaRecebida - receitaMesAnterior;

    return {
      totalClientesAtivos, clientesCadastrados, clientesQuePagaram,
      receitaMensalPotencial, receitaRecebida, projecaoAnual,
      daysRemaining, crescimento, diferencaReceita, receitaMesAnterior,
      avgLucroPerClient,
    };
  }, [payments, clients, currentMonth, currentYear, totalClientesManual]);

  const handleSaveClientes = () => {
    const val = Math.max(0, Number(clientesInput) || 0);
    setTotalClientesManual(val);
    localStorage.setItem("live21_total_clientes_ativos", String(val));
    setEditingClientes(false);
  };

  return (
    <div className="card-gradient border border-border rounded-xl overflow-hidden animate-fade-in">
      <div className="p-4 border-b border-border flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-blue-400/10 border border-blue-400/20 flex items-center justify-center">
          <BarChart3 className="w-5 h-5 text-blue-400" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">📈 Projeção de Ganhos — Live 21</h3>
          <p className="text-muted-foreground text-[10px]">
            Custo/cliente: R$ {CUSTO_POR_CLIENTE} · Clientes ativos: {stats.totalClientesAtivos}{totalClientesManual > 0 ? " (manual)" : " (cadastrados)"}
          </p>
        </div>
      </div>

      <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <ExplainableCard
          explanation={`${stats.totalClientesAtivos} clientes ativos × R$ ${stats.avgLucroPerClient.toFixed(0)} lucro líquido = R$ ${stats.receitaMensalPotencial.toFixed(0)} potencial mensal. Atualiza automaticamente ao ativar ou cancelar clientes.`}
          className="bg-blue-400/5 border border-blue-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-blue-400 text-[11px] uppercase tracking-wider font-medium">
            <Calendar className="w-3.5 h-3.5" />
            Potencial mês
          </div>
          <p className="text-2xl font-bold text-blue-400">
            <AnimatedValue value={stats.receitaMensalPotencial} />
          </p>
          <p className="text-[10px] text-muted-foreground">{stats.totalClientesAtivos} clientes ativos{totalClientesManual > 0 ? " (manual)" : ""}</p>
        </ExplainableCard>

        <ExplainableCard
          explanation="Total já pago pelos clientes neste mês. Considera apenas pagamentos confirmados do Live 21."
          className="bg-emerald-400/5 border border-emerald-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-emerald-400 text-[11px] uppercase tracking-wider font-medium">
            <Wallet className="w-3.5 h-3.5" />
            Recebida mês
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            <AnimatedValue value={stats.receitaRecebida} />
          </p>
          <p className="text-[10px] text-muted-foreground">{stats.clientesQuePagaram} pagamentos</p>
        </ExplainableCard>

        <ExplainableCard
          explanation={`${stats.totalClientesAtivos} clientes → ${stats.totalClientesAtivos} × R$ ${stats.avgLucroPerClient.toFixed(0)} = R$ ${stats.receitaMensalPotencial.toFixed(0)} por mês\nR$ ${stats.receitaMensalPotencial.toFixed(0)} × 12 = R$ ${stats.projecaoAnual.toFixed(0)}`}
          className="bg-violet-400/5 border border-violet-400/20 rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-violet-400 text-[11px] uppercase tracking-wider font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            Projeção anual
          </div>
          <p className="text-2xl font-bold text-violet-400">
            <AnimatedValue value={stats.projecaoAnual} />
          </p>
          <p className="text-[10px] text-muted-foreground">potencial mensal × 12</p>
        </ExplainableCard>

        <ExplainableCard
          explanation={`Clientes ativos ${totalClientesManual > 0 ? "informados manualmente" : "cadastrados no sistema"}. ${stats.clientesCadastrados} cadastrados no banco. Clique no ícone de usuário para ajustar manualmente.`}
          className="bg-muted/20 border border-border rounded-lg p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider font-medium">
            <Users className="w-3.5 h-3.5" />
            Clientes ativos
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.totalClientesAtivos}</p>
          <p className="text-[10px] text-muted-foreground">{stats.clientesCadastrados} cadastrados</p>
        </ExplainableCard>
      </div>

      {/* Configuração de clientes */}
      <div className="px-4 pb-3">
        <div className="flex items-center justify-end">
          <button
            onClick={() => { setClientesInput(String(totalClientesManual)); setEditingClientes(!editingClientes); }}
            className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
            title="Definir total de clientes ativos"
          >
            <Users className="w-3.5 h-3.5" />
          </button>
        </div>
        {editingClientes && (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[11px] text-muted-foreground">Total clientes ativos</span>
            <input
              type="number"
              value={clientesInput}
              onChange={(e) => setClientesInput(e.target.value)}
              className="w-20 px-2 py-1 text-sm bg-muted/30 border border-border rounded text-foreground"
              min={0}
            />
            <button
              onClick={handleSaveClientes}
              className="px-3 py-1 text-xs bg-primary text-primary-foreground rounded font-medium hover:opacity-90"
            >
              Salvar
            </button>
            <span className="text-[10px] text-muted-foreground">(0 = usar cadastrados)</span>
          </div>
        )}
      </div>

      {/* Análise Inteligente */}
      <div className="px-4 pb-4 flex flex-wrap items-center gap-3">
        {stats.diferencaReceita !== 0 && (
          <div className={`text-xs rounded-lg px-3 py-2 border ${
            stats.crescimento
              ? "bg-emerald-400/5 border-emerald-400/20 text-emerald-400"
              : "bg-red-400/5 border-red-400/20 text-red-400"
          }`}>
            {stats.crescimento ? (
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                📈 Crescimento de R$ {Math.abs(stats.diferencaReceita).toFixed(0)} vs mês passado
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5" />
                📉 Queda de R$ {Math.abs(stats.diferencaReceita).toFixed(0)} vs mês passado
              </span>
            )}
          </div>
        )}
        {stats.receitaMesAnterior > 0 && (
          <div className="text-xs text-muted-foreground bg-muted/20 border border-border rounded-lg px-3 py-2">
            Mês anterior: R$ {stats.receitaMesAnterior.toFixed(0)}
          </div>
        )}
      </div>
    </div>
  );
}
