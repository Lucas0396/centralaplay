import { useState, useMemo, useEffect, useRef } from "react";
import { useClients } from "@/hooks/useClients";
import { usePayments } from "@/hooks/usePayments";
import { useXprimeRecharges } from "@/hooks/useXprimeRecharges";
import { useRecharges } from "@/hooks/useRecharges";
import { ClientRow } from "@/components/ClientRow";
import { ClientForm } from "@/components/ClientForm";
import { StatsCard } from "@/components/StatsCard";
import { ExpirationDashboard } from "@/components/ExpirationSection";
import { RevenueCards } from "@/components/RevenueCards";
import { ReceivedRevenueCards } from "@/components/ReceivedRevenueCards";
import { RenewedClientsCard } from "@/components/RenewedClientsCard";
import { FinancialHistoryCard } from "@/components/FinancialHistoryCard";
import { Client, getClientStatus, getRenewalPriority } from "@/types/client";
import { RevenueTrend } from "@/components/RevenueTrend";
import { LiveProjectionCard } from "@/components/LiveProjectionCard";
import { UnitvRechargePanel } from "@/components/UnitvRechargePanel";
import { Plus, Search, Tv2, Filter, LogOut, Loader2, BarChart3, Menu, LayoutDashboard, Wallet, RefreshCw, Users, CalendarClock, X, XCircle, ArrowLeft } from "lucide-react";
import { AdminProfileDialog, type DashboardLayout } from "@/components/AdminProfileDialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DashboardGreeting } from "@/components/DashboardGreeting";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "sonner";

type FilterStatus = "all" | "active" | "expiring" | "expired";

const Index = () => {
  const navigate = useNavigate();
  const { clients, loading, addClient, updateClient, deleteClient, renewClient } = useClients();
  const { payments, refetchPayments } = usePayments();
  const { recharges, addRecharge, closeRecharge, updateCycleProgress } = useRecharges();
  const xprime = useXprimeRecharges();
  const { user, signOut } = useAuth();
  const displayName = String(user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Administrador");
  const savedLayout = user?.user_metadata?.dashboard_layout;
  const dashboardLayout: DashboardLayout = savedLayout === "modern" || savedLayout === "executive" ? savedLayout : "classic";
  const [showForm, setShowForm] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const secao = searchParams.get("secao") || "dashboard";
  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id === "dashboard") next.delete("secao"); else next.set("secao", id);
      return next;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const menuItems = [
    { id: "dashboard", label: "Dashboard", desc: "Visão geral", icon: LayoutDashboard },
    { id: "clientes", label: "Clientes", desc: "Todos, ativos, expirando, pesquisa", icon: Users },
    { id: "vencimentos", label: "Vencimentos", desc: "Hoje, 3 dias, 7 dias", icon: CalendarClock },
    { id: "vencidos", label: "🔴 Clientes Vencidos", desc: "Renovação, cobrança, recuperação", icon: XCircle },
    { id: "financeiro", label: "Financeiro", desc: "Receita, histórico, indicadores", icon: Wallet },
    { id: "ciclos", label: "Controle de Ciclo", desc: "UniTV e Xprime TV: progresso, lucro, histórico", icon: RefreshCw },
  ];
  const currentItem = menuItems.find((m) => m.id === secao) ?? menuItems[0];

  // Click outside table to deselect
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (tableRef.current && !tableRef.current.contains(e.target as Node)) {
        setSelectedClientId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectClient = (id: string) => {
    setSelectedClientId((prev) => (prev === id ? null : id));
  };

  const stats = useMemo(() => ({
    total: clients.length,
    active: clients.filter((c) => getClientStatus(c.expirationDate) === "active").length,
    expiring: clients.filter((c) => getClientStatus(c.expirationDate) === "expiring").length,
    expired: clients.filter((c) => getClientStatus(c.expirationDate) === "expired").length,
  }), [clients]);

  const filtered = useMemo(() => {
    const result = clients.filter((c) => {
      const matchesSearch =
        !search ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search);
      const matchesStatus = filterStatus === "all" || getClientStatus(c.expirationDate) === filterStatus;
      return matchesSearch && matchesStatus;
    });

    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return result.sort((a, b) => {
      const pDiff = priorityOrder[getRenewalPriority(a)] - priorityOrder[getRenewalPriority(b)];
      if (pDiff !== 0) return pDiff;
      return new Date(a.expirationDate).getTime() - new Date(b.expirationDate).getTime();
    });
  }, [clients, search, filterStatus]);

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    await deleteClient(id);
    refetchPayments();
    toast.success("Cliente excluído com sucesso");
  };

  const handleRenew = async (id: string) => {
    await renewClient(id);
    refetchPayments();
  };

  const handleSave = async (data: Omit<Client, "id" | "createdAt">): Promise<boolean> => {
    let success = false;
    if (editingClient) {
      success = await updateClient(editingClient.id, data);
    } else {
      success = await addClient(data);
      refetchPayments();
    }
    if (success) {
      setEditingClient(null);
    }
    return success;
  };

  const handleClose = () => {
    setShowForm(false);
    setEditingClient(null);
  };

  const filterButtons: { label: string; value: FilterStatus }[] = [
    { label: "Todos", value: "all" },
    { label: "Ativos", value: "active" },
    { label: "Expirando", value: "expiring" },
    { label: "Vencidos", value: "expired" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <button
                  aria-label="Abrir menu"
                  className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                >
                  <Menu className="w-5 h-5" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0 flex flex-col">
                <SheetHeader className="p-5 border-b border-border">
                  <SheetTitle className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center">
                      <Tv2 className="w-4 h-4 text-primary-foreground" />
                    </div>
                    <span>Play Central</span>
                  </SheetTitle>
                </SheetHeader>
                <nav className="flex-1 overflow-y-auto p-3">
                  <ul className="space-y-1">
                    {menuItems.map(({ id, label, desc, icon: Icon }) => (
                      <li key={id}>
                        <button
                          onClick={() => scrollToSection(id)}
                          aria-current={secao === id ? "page" : undefined}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors border ${
                            secao === id
                              ? "bg-primary/15 text-primary border-primary/30"
                              : "text-muted-foreground border-transparent hover:text-foreground hover:bg-muted/40"
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="flex flex-col items-start text-left">
                            <span>{label}</span>
                            <span className="text-[11px] font-normal text-muted-foreground">{desc}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                    <li>
                      <button
                        onClick={() => { setMenuOpen(false); navigate("/reports"); }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                      >
                        <BarChart3 className="w-4 h-4 shrink-0" />
                        <span>Relatórios</span>
                      </button>
                    </li>
                  </ul>
                </nav>
                <div className="p-3 border-t border-border">
                  <button
                    onClick={() => { setMenuOpen(false); signOut(); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-muted/40 transition-colors"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Sair</span>
                  </button>
                </div>
              </SheetContent>
            </Sheet>
            <div className="ml-1">
              <h1 className="font-bold text-foreground text-lg leading-none">APLAY Central</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AdminProfileDialog displayName={displayName} email={user?.email ?? ""} layout={dashboardLayout} onSaved={() => { /* Auth metadata is refreshed by Supabase */ }} />
            <button
              onClick={() => navigate("/reports")}
              className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/30 text-sm font-medium transition-colors"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Relatórios</span>
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity glow-primary animate-pulse-glow"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Novo Cliente</span>
            </button>
            <button
              onClick={signOut}
              title="Sair"
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main data-dashboard-layout={dashboardLayout} className={`dashboard-shell max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 layout-${dashboardLayout}`}>
        {secao !== "dashboard" && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => scrollToSection("dashboard")}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Dashboard
            </button>
            <h2 className="text-lg font-bold text-foreground">{currentItem.label}</h2>
          </div>
        )}

        {secao === "dashboard" && <DashboardGreeting name={displayName} />}

        {/* Stats */}
        {(secao === "dashboard" || secao === "clientes") && <div id="section-dashboard" className="grid grid-cols-2 lg:grid-cols-4 gap-3 scroll-mt-20">
          <StatsCard label="Total" value={stats.total} icon="total" />
          <StatsCard label="Ativos" value={stats.active} icon="active" />
          <StatsCard label="Expirando" value={stats.expiring} icon="expiring" />
          <StatsCard label="Vencidos" value={stats.expired} icon="expired" />
        </div>}

        {/* Revenue Cards */}
        {!loading && (
          <div className="space-y-8">
            {secao === "dashboard" && <div className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">📊 RECEITA PREVISTA</h3>
                <div className="h-px bg-border mt-2" />
              </div>
              <RevenueCards clients={clients} />
            </div>}
            {(secao === "dashboard" || secao === "financeiro") && <div id="section-receita" className="space-y-3 scroll-mt-20">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">💰 RECEITA RECEBIDA</h3>
                  <div className="h-px bg-border mt-2" />
                </div>
                <RevenueTrend payments={payments} />
              </div>
              <ReceivedRevenueCards payments={payments} clients={clients} />
              <div className="mt-3">
                <RenewedClientsCard payments={payments} clients={clients} />
              </div>
              <div className="mt-3">
                <FinancialHistoryCard payments={payments} clients={clients} />
              </div>
              <div className="mt-3">
                <LiveProjectionCard payments={payments} clients={clients} />
              </div>
            </div>}
            {(secao === "dashboard" || secao === "ciclos") && <div id="section-ciclos" className="space-y-3 scroll-mt-20">
              <UnitvRechargePanel recharges={recharges} clients={clients} onAddRecharge={addRecharge} onCloseRecharge={closeRecharge} onUpdateProgress={updateCycleProgress} />
              <UnitvRechargePanel product="XPRIME" monthlySales={xprime.monthlySales} recharges={xprime.recharges} clients={clients} onAddRecharge={xprime.addRecharge} onCloseRecharge={xprime.closeRecharge} onUpdateProgress={xprime.updateCycleProgress} />
            </div>}
          </div>
        )}

        {/* Expiration Dashboard */}
        {!loading && (secao === "dashboard" || secao === "vencimentos") && (
          <div id="section-vencimentos" className="scroll-mt-20">
            <ExpirationDashboard clients={clients} onRenew={handleRenew} only="proximos" />
          </div>
        )}
        {!loading && secao === "vencidos" && (
          <div id="section-vencidos" className="scroll-mt-20">
            <ExpirationDashboard clients={clients} onRenew={handleRenew} only="vencidos" />
          </div>
        )}

        {/* Table section */}
        {secao === "clientes" && <div id="section-clientes" ref={tableRef} className="card-gradient border border-border rounded-xl overflow-hidden scroll-mt-20">
          <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome ou telefone..."
                className="w-full pl-9 pr-4 py-2 bg-muted/30 border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-colors"
              />
            </div>
            <div className="flex items-center gap-1.5 p-1 bg-muted/30 rounded-lg border border-border">
              <Filter className="w-3.5 h-3.5 text-muted-foreground ml-1" />
              {filterButtons.map(({ label, value }) => (
                <button
                  key={value}
                  onClick={() => setFilterStatus(value)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    filterStatus === value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="py-16 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/20">
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Cliente</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Plano</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Disp.</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Valor</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Vencimento</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Prioridade</th>
                    <th className="py-3 px-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-muted-foreground text-sm">
                        {search || filterStatus !== "all"
                          ? "Nenhum cliente encontrado com esse filtro."
                          : "Nenhum cliente cadastrado ainda."}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((client) => (
                      <ClientRow
                        key={client.id}
                        client={client}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onRenew={handleRenew}
                        isSelected={selectedClientId === client.id}
                        onSelect={handleSelectClient}
                      />
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>

          {!loading && filtered.length > 0 && (
            <div className="px-4 py-3 border-t border-border">
              <p className="text-xs text-muted-foreground">
                Mostrando {filtered.length} de {clients.length} cliente{clients.length !== 1 ? "s" : ""}
              </p>
            </div>
          )}
        </div>}
      </main>

      {showForm && (
        <ClientForm
          client={editingClient}
          onSave={handleSave}
          onClose={handleClose}
          onRenew={handleRenew}
        />
      )}
    </div>
  );
};

export default Index;
