import { useState, useMemo } from "react";
import { useClients } from "@/hooks/useClients";
import { useAuth } from "@/contexts/AuthContext";
import { getClientStatus, getDaysUntilExpiration, Client } from "@/types/client";
import { Tv2, LogOut, ArrowLeft, TrendingUp, Users, PieChart, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart as RePieChart, Pie, Cell, BarChart, Bar, Legend,
} from "recharts";

type FilterRange = "7" | "30" | "90";

export default function Reports() {
  const { clients, loading } = useClients();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [range, setRange] = useState<FilterRange>("30");

  const rangeNum = parseInt(range);

  // Revenue by day (next N days)
  const revenueByDay = useMemo(() => {
    const data: { date: string; receita: number }[] = [];
    const today = new Date();
    for (let i = 0; i < rangeNum; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split("T")[0];
      const dayLabel = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
      const total = clients
        .filter((c) => c.expirationDate === dateStr)
        .reduce((s, c) => s + c.valorPlano, 0);
      data.push({ date: dayLabel, receita: total });
    }
    return data;
  }, [clients, rangeNum]);

  // Active vs Expiring vs Expired
  const statusData = useMemo(() => {
    const active = clients.filter((c) => getClientStatus(c.expirationDate) === "active").length;
    const expiring = clients.filter((c) => getClientStatus(c.expirationDate) === "expiring").length;
    const expired = clients.filter((c) => getClientStatus(c.expirationDate) === "expired").length;
    return [
      { name: "Ativos", value: active, color: "hsl(142, 70%, 45%)" },
      { name: "Expirando", value: expiring, color: "hsl(38, 92%, 50%)" },
      { name: "Vencidos", value: expired, color: "hsl(0, 72%, 55%)" },
    ];
  }, [clients]);

  // Renewals by panel
  const renewalsByPanel = useMemo(() => {
    const live = clients.filter((c) => c.painel === "LIVE").length;
    const unitv = clients.filter((c) => c.painel === "UNITV").length;
    return [
      { painel: "LIVE", clientes: live },
      { painel: "UNITV", clientes: unitv },
    ];
  }, [clients]);

  // Expiration forecast (next N days)
  const expirationForecast = useMemo(() => {
    const data: { date: string; vencimentos: number }[] = [];
    const today = new Date();
    const step = rangeNum <= 7 ? 1 : rangeNum <= 30 ? 1 : 3;
    for (let i = 0; i < rangeNum; i += step) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const endD = new Date(today);
      endD.setDate(endD.getDate() + i + step - 1);
      const label = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
      let count = 0;
      for (let j = 0; j < step; j++) {
        const checkD = new Date(today);
        checkD.setDate(checkD.getDate() + i + j);
        const checkStr = checkD.toISOString().split("T")[0];
        count += clients.filter((c) => c.expirationDate === checkStr).length;
      }
      data.push({ date: label, vencimentos: count });
    }
    return data;
  }, [clients, rangeNum]);

  const totalReceita = revenueByDay.reduce((s, d) => s + d.receita, 0);

  const filters: { label: string; value: FilterRange }[] = [
    { label: "7 dias", value: "7" },
    { label: "30 dias", value: "30" },
    { label: "90 dias", value: "90" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="w-9 h-9 rounded-lg bg-gradient-primary flex items-center justify-center glow-primary">
              <Tv2 className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold text-foreground text-lg leading-none">Relatórios</h1>
              <p className="text-muted-foreground text-xs">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-muted/30 rounded-lg border border-border">
              {filters.map(({ label, value }) => (
                <button
                  key={value}
                  onClick={() => setRange(value)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    range === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button onClick={signOut} title="Sair" className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <SummaryCard icon={<Users className="w-5 h-5" />} label="Total Clientes" value={String(clients.length)} color="text-primary" bg="bg-primary/10 border-primary/20" />
          <SummaryCard icon={<TrendingUp className="w-5 h-5" />} label={`Receita ${range}d`} value={`R$ ${totalReceita.toFixed(2)}`} color="text-green-400" bg="bg-green-400/10 border-green-400/20" />
          <SummaryCard icon={<PieChart className="w-5 h-5" />} label="Ativos" value={String(statusData[0].value)} color="text-green-400" bg="bg-green-400/10 border-green-400/20" />
          <SummaryCard icon={<BarChart3 className="w-5 h-5" />} label="Vencidos" value={String(statusData[2].value)} color="text-destructive" bg="bg-destructive/10 border-destructive/20" />
        </div>

        {/* Charts grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue trend */}
          <ChartCard title="Receita Prevista" subtitle={`Próximos ${range} dias`}>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={revenueByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 20%, 18%)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(215, 15%, 55%)" }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 11, fill: "hsl(215, 15%, 55%)" }} />
                <Tooltip contentStyle={{ background: "hsl(222, 28%, 11%)", border: "1px solid hsl(222, 20%, 18%)", borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="receita" stroke="hsl(207, 100%, 55%)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Status pie */}
          <ChartCard title="Status dos Clientes" subtitle="Distribuição atual">
            <ResponsiveContainer width="100%" height={280}>
              <RePieChart>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {statusData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(222, 28%, 11%)", border: "1px solid hsl(222, 20%, 18%)", borderRadius: 8, fontSize: 12 }} />
              </RePieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Renewals by panel */}
          <ChartCard title="Clientes por Painel" subtitle="LIVE vs UNITV">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={renewalsByPanel}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 20%, 18%)" />
                <XAxis dataKey="painel" tick={{ fontSize: 12, fill: "hsl(215, 15%, 55%)" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(215, 15%, 55%)" }} />
                <Tooltip contentStyle={{ background: "hsl(222, 28%, 11%)", border: "1px solid hsl(222, 20%, 18%)", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="clientes" fill="hsl(207, 100%, 55%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Expiration forecast */}
          <ChartCard title="Previsão de Vencimentos" subtitle={`Próximos ${range} dias`}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={expirationForecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 20%, 18%)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(215, 15%, 55%)" }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 11, fill: "hsl(215, 15%, 55%)" }} />
                <Tooltip contentStyle={{ background: "hsl(222, 28%, 11%)", border: "1px solid hsl(222, 20%, 18%)", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="vencimentos" fill="hsl(38, 92%, 50%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </main>
    </div>
  );
}

function SummaryCard({ icon, label, value, color, bg }: { icon: React.ReactNode; label: string; value: string; color: string; bg: string }) {
  return (
    <div className="card-gradient border border-border rounded-lg p-5 flex items-center gap-4 animate-fade-in hover:border-primary/30 transition-colors">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center border ${bg}`}>
        <span className={color}>{icon}</span>
      </div>
      <div>
        <p className="text-muted-foreground text-xs">{label}</p>
        <p className="text-xl font-bold text-foreground">{value}</p>
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="card-gradient border border-border rounded-xl p-6 animate-fade-in">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
