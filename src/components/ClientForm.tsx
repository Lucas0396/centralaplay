import { useState, useEffect } from "react";
import { Client, ClientPlan, ClientPainel, ClientDuracaoPlano, calcularVencimento, PLANS_BY_PAINEL, DEFAULT_PLAN_VALUES } from "@/types/client";
import { X, Save, User, Phone, Tv, Key, Lock, Calendar, FileText, Monitor, LayoutGrid, Clock, Link, DollarSign } from "lucide-react";

interface ClientFormProps {
  client?: Client | null;
  onSave: (data: Omit<Client, "id" | "createdAt">) => void;
  onClose: () => void;
}

const paineis: ClientPainel[] = ["UNITV", "LIVE"];

const defaultForm = {
  name: "",
  phone: "",
  email: "",
  plan: "Básico" as ClientPlan,
  devices: 1,
  username: "",
  password: "",
  startDate: new Date().toISOString().split("T")[0],
  dataRenovacao: new Date().toISOString().split("T")[0],
  expirationDate: "",
  notes: "",
  painel: "UNITV" as ClientPainel,
  whatsapp: "",
  duracaoPlano: "30 dias" as ClientDuracaoPlano,
  linkPagamento: "",
  valorPlano: 35,
  dataPagamento: null as string | null,
};

export function ClientForm({ client, onSave, onClose }: ClientFormProps) {
  const [form, setForm] = useState(defaultForm);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof defaultForm, string>>>({});

  useEffect(() => {
    if (client) {
      setForm({
        name: client.name,
        phone: client.phone,
        email: client.email,
        plan: client.plan,
        devices: client.devices,
        username: client.username,
        password: client.password,
        startDate: client.startDate,
        dataRenovacao: client.dataRenovacao,
        expirationDate: client.expirationDate,
        notes: client.notes,
        painel: client.painel,
        whatsapp: client.whatsapp,
        duracaoPlano: client.duracaoPlano,
        linkPagamento: client.linkPagamento,
        valorPlano: client.valorPlano,
        dataPagamento: client.dataPagamento,
      });
    } else {
      const today = new Date().toISOString().split("T")[0];
      const vencimento = calcularVencimento("UNITV", today);
      setForm({ ...defaultForm, dataRenovacao: today, expirationDate: vencimento });
    }
  }, [client]);

  // Recalculate expiration when painel or dataRenovacao changes
  useEffect(() => {
    if (form.dataRenovacao) {
      const vencimento = calcularVencimento(form.painel, form.dataRenovacao);
      setForm((f) => ({ ...f, expirationDate: vencimento }));
    }
  }, [form.painel, form.dataRenovacao]);

  // Update plan and default value when painel changes (only for new clients)
  useEffect(() => {
    if (!client) {
      const plans = PLANS_BY_PAINEL[form.painel];
      const firstPlan = plans[0] as ClientPlan;
      const defaultVal = DEFAULT_PLAN_VALUES[form.painel]?.[firstPlan] ?? 0;
      const duracao = form.painel === "UNITV" ? "30 dias" : form.duracaoPlano;
      setForm((f) => ({ ...f, plan: firstPlan, valorPlano: defaultVal, duracaoPlano: duracao as ClientDuracaoPlano }));
    }
  }, [form.painel, client]);

  const validate = () => {
    const errs: typeof errors = {};
    if (!form.name.trim()) errs.name = "Nome obrigatório";
    if (!form.phone.trim()) errs.phone = "Telefone obrigatório";
    if (!form.username.trim()) errs.username = "Usuário obrigatório";
    if (!form.password.trim()) errs.password = "Senha obrigatória";
    if (!form.dataRenovacao) errs.dataRenovacao = "Data de renovação obrigatória";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSave(form);
    onClose();
  };

  const set = (key: keyof typeof form, value: string | number) =>
    setForm((f) => ({ ...f, [key]: value }));

  const formatDateBR = (dateStr: string) => {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
  };

  const currentPlans = PLANS_BY_PAINEL[form.painel];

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
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
          >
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
                <input type="text" value={form.phone} onChange={(e) => set("phone", e.target.value.replace(/\D/g, ""))} placeholder="5588999999999" className="form-input font-mono" maxLength={13} />
              </Field>
            </div>
          </div>

          {/* Plan */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Plano e Acesso</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Painel" icon={<LayoutGrid className="w-4 h-4" />}>
                <select value={form.painel} onChange={(e) => set("painel", e.target.value as ClientPainel)} className="form-input">
                  {paineis.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="Plano" icon={<Tv className="w-4 h-4" />}>
                <select value={form.plan} onChange={(e) => set("plan", e.target.value as ClientPlan)} className="form-input">
                  {currentPlans.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="Duração do Plano" icon={<Clock className="w-4 h-4" />}>
                <div className="form-input bg-muted/30 text-muted-foreground cursor-not-allowed">
                  {form.painel === "UNITV" ? "31 dias" : "30 dias"}
                </div>
              </Field>
              <Field label="Valor do Plano (R$)" icon={<DollarSign className="w-4 h-4" />}>
                <input type="number" min={0} step={0.01} value={form.valorPlano} onChange={(e) => set("valorPlano", parseFloat(e.target.value) || 0)} className="form-input" />
              </Field>
              <Field label="Dispositivos" icon={<Monitor className="w-4 h-4" />}>
                <input type="number" min={1} max={10} value={form.devices} onChange={(e) => set("devices", parseInt(e.target.value) || 1)} className="form-input" />
              </Field>
              <Field label="Usuário IPTV" icon={<Key className="w-4 h-4" />} error={errors.username}>
                <input type="text" value={form.username} onChange={(e) => set("username", e.target.value)} placeholder="usuario_iptv" className="form-input" />
              </Field>
              <Field label="Senha IPTV" icon={<Lock className="w-4 h-4" />} error={errors.password}>
                <input type="text" value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="senha123" className="form-input" />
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
              <Field label="Vencimento (calculado)" icon={<Calendar className="w-4 h-4" />}>
                <div className="form-input bg-muted/30 text-muted-foreground cursor-not-allowed">
                  {form.expirationDate ? formatDateBR(form.expirationDate) : "—"}
                  <span className="text-xs ml-2 opacity-60">
                    ({form.painel === "LIVE" ? "+1 mês" : "+31 dias"})
                  </span>
                </div>
              </Field>
            </div>
          </div>

          {/* Payment */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pagamento</h3>
            <Field label="Link de Pagamento (opcional)" icon={<Link className="w-4 h-4" />}>
              <input type="text" value={form.linkPagamento} onChange={(e) => set("linkPagamento", e.target.value)} placeholder="Deixe vazio para usar o link padrão do painel" className="form-input" />
            </Field>
          </div>

          {/* Notes */}
          <Field label="Observações" icon={<FileText className="w-4 h-4" />}>
            <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Anotações sobre o cliente..." rows={2} className="form-input resize-none" />
          </Field>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 px-4 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors text-sm font-medium">
              Cancelar
            </button>
            <button type="submit" className="flex-1 py-2.5 px-4 rounded-lg bg-gradient-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2 glow-primary">
              <Save className="w-4 h-4" />
              {client ? "Salvar alterações" : "Cadastrar cliente"}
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
