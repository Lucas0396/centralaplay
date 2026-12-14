import { useState, useEffect } from "react";
import { Client, ClientPlan, ClientPainel, calcularVencimento, PLANS_BY_PAINEL, PLAN_CONFIGS, getPlanConfig, getClientStatus } from "@/types/client";
import { X, Save, User, Phone, Tv, Calendar, FileText, LayoutGrid, Clock, Link, DollarSign, Monitor, RefreshCw, CheckCircle2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ClientFormProps {
  client?: Client | null;
  onSave: (data: Omit<Client, "id" | "createdAt">) => Promise<boolean> | boolean;
  onClose: () => void;
  onRenew?: (id: string) => Promise<void>;
}

const paineis: ClientPainel[] = ["UNITV", "LIVE", "XPRIME"];

const defaultForm = {
  name: "",
  phone: "",
  email: "",
  plan: "Básico" as ClientPlan,
  devices: 1,
  username: "",

  startDate: new Date().toISOString().split("T")[0],
  dataRenovacao: new Date().toISOString().split("T")[0],
  expirationDate: "",
  notes: "",
  painel: "UNITV" as ClientPainel,
  whatsapp: "",
  duracaoPlano: "31 dias",
  duracaoDias: 31,
  linkPagamento: "",
  valorPlano: 35,
  dataPagamento: null as string | null,
};

export function ClientForm({ client, onSave, onClose, onRenew }: ClientFormProps) {
  const [form, setForm] = useState(defaultForm);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof defaultForm, string>>>({});
  const [renewing, setRenewing] = useState(false);
  const [renewed, setRenewed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canRenew = client && onRenew && ["expiring", "expired"].includes(getClientStatus(client.expirationDate));

  const handleRenew = async () => {
    if (!client || !onRenew) return;
    setRenewing(true);
    await onRenew(client.id);
    setRenewed(true);
    setTimeout(() => { setRenewing(false); setRenewed(false); onClose(); }, 2000);
  };

  useEffect(() => {
    if (client) {
      setForm({
        name: client.name,
        phone: client.phone,
        email: client.email,
        plan: client.plan,
        devices: client.devices,
        username: client.username || "",
        
        startDate: client.startDate,
        dataRenovacao: client.dataRenovacao,
        expirationDate: client.expirationDate,
        notes: client.notes,
        painel: client.painel,
        whatsapp: client.whatsapp,
        duracaoPlano: client.duracaoPlano,
        duracaoDias: client.duracaoDias || 31,
        linkPagamento: client.linkPagamento,
        valorPlano: client.valorPlano,
        dataPagamento: client.dataPagamento,
      });
    } else {
      const today = new Date().toISOString().split("T")[0];
      const config = PLAN_CONFIGS.UNITV[0];
      const vencimento = calcularVencimento("UNITV", today, config.duracaoDias);
      setForm({ ...defaultForm, dataRenovacao: today, expirationDate: vencimento, duracaoDias: config.duracaoDias, valorPlano: config.valor });
    }
  }, [client]);

  // Recalculate expiration when dataRenovacao or duracaoDias changes (only auto-calc, not when user manually edits)
  const [manualExpiration, setManualExpiration] = useState(false);
  useEffect(() => {
    if (form.dataRenovacao && !manualExpiration) {
      const vencimento = calcularVencimento(form.painel, form.dataRenovacao, form.duracaoDias);
      setForm((f) => ({ ...f, expirationDate: vencimento }));
    }
  }, [form.painel, form.dataRenovacao, form.duracaoDias, manualExpiration]);

  // Update plan config when painel or plan changes (only for new clients)
  useEffect(() => {
    if (!client) {
      const config = getPlanConfig(form.painel, form.plan);
      if (config) {
        setForm((f) => ({
          ...f,
          duracaoDias: config.duracaoDias,
          duracaoPlano: config.descricao,
          valorPlano: config.valor,
        }));
      }
    }
  }, [form.painel, form.plan, client]);

  // When painel changes, reset plan to first option (new clients only)
  const handlePainelChange = (newPainel: ClientPainel) => {
    const plans = PLANS_BY_PAINEL[newPainel];
    const firstPlan = plans[0] as ClientPlan;
    const config = getPlanConfig(newPainel, firstPlan);
    setForm((f) => ({
      ...f,
      painel: newPainel,
      plan: firstPlan,
      duracaoDias: config?.duracaoDias ?? 31,
      duracaoPlano: config?.descricao ?? "31 dias",
      valorPlano: config?.valor ?? 0,
    }));
  };

  const handlePlanChange = (newPlan: ClientPlan) => {
    const config = getPlanConfig(form.painel, newPlan);
    setForm((f) => ({
      ...f,
      plan: newPlan,
      duracaoDias: config?.duracaoDias ?? f.duracaoDias,
      duracaoPlano: config?.descricao ?? f.duracaoPlano,
      valorPlano: config?.valor ?? f.valorPlano,
    }));
  };

  const validate = () => {
    const errs: typeof errors = {};
    if (!form.name.trim()) errs.name = "Nome obrigatório";
    if (!form.phone.trim()) errs.phone = "Telefone obrigatório";
    if (!form.dataRenovacao) errs.dataRenovacao = "Data de renovação obrigatória";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const success = await onSave(form);
    setSubmitting(false);
    if (success !== false) {
      onClose();
    }
  };

  const set = (key: keyof typeof form, value: string | number | null) =>
    setForm((f) => ({ ...f, [key]: value }));

  const formatDateBR = (dateStr: string) => {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
  };

  const currentPlans = PLAN_CONFIGS[form.painel];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl card-gradient border border-border rounded-xl shadow-2xl animate-fade-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 card-gradient rounded-t-xl z-10">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              {client ? "Editar Cliente" : "Novo Cliente"}
            </h2>
            <p className="text-muted-foreground text-sm">Preencha os dados do cliente IPTV</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Personal info */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Dados Pessoais</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Nome completo" icon={<User className="w-4 h-4" />} error={errors.name}>
                <input type="text" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="João da Silva" className="form-input" />
              </Field>
              <Field label="Telefone (WhatsApp)" icon={<Phone className="w-4 h-4" />} error={errors.phone}>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.phone}
                  onChange={(e) => {
                    const onlyNums = e.target.value.replace(/\D/g, "").slice(0, 13);
                    set("phone", onlyNums);
                  }}
                  placeholder="5598999999999"
                  className="form-input font-mono"
                  maxLength={13}
                />
              </Field>
            </div>
          </div>

          {/* Plan */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Plano e Acesso</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Servidor" icon={<LayoutGrid className="w-4 h-4" />}>
                <select value={form.painel} onChange={(e) => handlePainelChange(e.target.value as ClientPainel)} className="form-input">
                  {paineis.map((p) => <option key={p} value={p}>{p === "XPRIME" ? "Xprime TV" : p}</option>)}
                </select>
              </Field>
              <Field label="Plano" icon={<Tv className="w-4 h-4" />}>
                <select value={form.plan} onChange={(e) => handlePlanChange(e.target.value as ClientPlan)} className="form-input">
                  {currentPlans.map((p) => (
                    <option key={p.nome} value={p.nome}>
                      {p.nome} — {p.descricao}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Duração (dias)" icon={<Clock className="w-4 h-4" />}>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.duracaoDias === 0 ? "" : form.duracaoDias}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, "");
                    setForm((f) => ({ ...f, duracaoDias: raw === "" ? 0 : parseInt(raw) }));
                  }}
                  placeholder="31"
                  className="form-input"
                />
              </Field>
              <Field label="Valor do Plano (R$)" icon={<DollarSign className="w-4 h-4" />}>
                <input
                  type="text"
                  inputMode="decimal"
                  value={form.valorPlano === 0 ? "" : form.valorPlano}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9.]/g, "");
                    setForm((f) => ({ ...f, valorPlano: raw === "" ? 0 : parseFloat(raw) || 0 }));
                  }}
                  placeholder="0,00"
                  className="form-input"
                />
              </Field>
              <Field label="Dispositivos" icon={<Monitor className="w-4 h-4" />}>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.devices === 0 ? "" : form.devices}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, "");
                    setForm((f) => ({ ...f, devices: raw === "" ? 0 : parseInt(raw) }));
                  }}
                  placeholder="1"
                  className="form-input"
                />
              </Field>
            </div>
          </div>

          {/* Dates */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Período</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Data de Renovação" icon={<Calendar className="w-4 h-4" />} error={errors.dataRenovacao}>
                <input type="date" value={form.dataRenovacao} onChange={(e) => set("dataRenovacao", e.target.value)} className="form-input" />
              </Field>
              <Field label="Vencimento (editável)" icon={<Calendar className="w-4 h-4" />}>
                <input type="date" value={form.expirationDate} onChange={(e) => { setManualExpiration(true); set("expirationDate", e.target.value); }} className="form-input" />
                <p className="text-[10px] text-muted-foreground mt-0.5">Auto: +{form.duracaoDias} dias. Edite para sobrescrever.</p>
              </Field>
            </div>
          </div>

          {/* Payment */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pagamento</h3>
            <Field label="Link de Pagamento (opcional)" icon={<Link className="w-4 h-4" />}>
              <input type="text" value={form.linkPagamento} onChange={(e) => set("linkPagamento", e.target.value)} placeholder="Deixe vazio para usar o link padrão do servidor" className="form-input" />
            </Field>
          </div>

          {/* Notes */}
          <Field label="Observações" icon={<FileText className="w-4 h-4" />}>
            <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Anotações sobre o cliente..." rows={2} className="form-input resize-none" />
          </Field>

          {canRenew && (
            <div className="p-4 rounded-lg border border-emerald-400/30 bg-emerald-400/5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">Renovar este cliente?</p>
                  <p className="text-xs text-muted-foreground">
                    Plano: {client.plan} • Valor: R$ {client.valorPlano.toFixed(2)} • {client.duracaoDias} dias
                  </p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      type="button"
                      disabled={renewing}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 text-white font-semibold text-sm hover:bg-emerald-600 transition-colors disabled:opacity-50"
                    >
                      {renewed ? (
                        <CheckCircle2 className="w-4 h-4 animate-bounce" />
                      ) : (
                        <RefreshCw className={`w-4 h-4 ${renewing ? "animate-spin" : ""}`} />
                      )}
                      {renewed ? "Renovado! ✅" : "Renovou ✅"}
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirmar renovação</AlertDialogTitle>
                      <AlertDialogDescription>
                        Confirmar renovação de <strong>{client.name}</strong>?<br />
                        Plano: {client.plan} • Valor: R$ {client.valorPlano.toFixed(2)}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleRenew}>Confirmar</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} disabled={submitting} className="flex-1 py-2.5 px-4 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/35 transition-colors text-sm font-medium disabled:opacity-55">
              Cancelar
            </button>
            <button type="submit" disabled={submitting} className="flex-1 py-2.5 px-4 rounded-lg bg-gradient-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2 glow-primary disabled:opacity-55">
              <Save className={`w-4 h-4 ${submitting ? "animate-spin" : ""}`} />
              {submitting ? "Salvando..." : (client ? "Salvar alterações" : "Cadastrar cliente")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface FieldProps {
  label: string;
  icon: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

function Field({ label, icon, error, children, className }: FieldProps) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <span className="text-primary">{icon}</span>
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
