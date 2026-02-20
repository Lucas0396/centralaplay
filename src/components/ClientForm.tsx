import { useState, useEffect } from "react";
import { Client, ClientPlan, ClientPainel, ClientDuracaoPlano } from "@/types/client";
import { X, Save, User, Phone, Mail, Tv, Key, Lock, Calendar, FileText, Monitor, LayoutGrid, MessageCircle, Clock, Link } from "lucide-react";

interface ClientFormProps {
  client?: Client | null;
  onSave: (data: Omit<Client, "id" | "createdAt">) => void;
  onClose: () => void;
}

const plans: ClientPlan[] = ["Basic", "Standard", "Premium", "Ultra"];
const paineis: ClientPainel[] = ["UniTV", "Live"];
const duracoes: ClientDuracaoPlano[] = ["30 dias", "90 dias"];

const defaultForm = {
  name: "",
  phone: "",
  email: "",
  plan: "Standard" as ClientPlan,
  devices: 1,
  username: "",
  password: "",
  startDate: new Date().toISOString().split("T")[0],
  expirationDate: "",
  notes: "",
  painel: "UniTV" as ClientPainel,
  whatsapp: "",
  duracaoPlano: "30 dias" as ClientDuracaoPlano,
  linkPagamento: "",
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
        expirationDate: client.expirationDate,
        notes: client.notes,
        painel: client.painel,
        whatsapp: client.whatsapp,
        duracaoPlano: client.duracaoPlano,
        linkPagamento: client.linkPagamento,
      });
    } else {
      const next30 = new Date();
      next30.setDate(next30.getDate() + 30);
      setForm({ ...defaultForm, expirationDate: next30.toISOString().split("T")[0] });
    }
  }, [client]);

  const validate = () => {
    const errs: typeof errors = {};
    if (!form.name.trim()) errs.name = "Nome obrigatório";
    if (!form.phone.trim()) errs.phone = "Telefone obrigatório";
    if (!form.whatsapp.trim()) errs.whatsapp = "WhatsApp obrigatório";
    if (!form.username.trim()) errs.username = "Usuário obrigatório";
    if (!form.password.trim()) errs.password = "Senha obrigatória";
    if (!form.expirationDate) errs.expirationDate = "Data de vencimento obrigatória";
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
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="João da Silva"
                  className="form-input"
                />
              </Field>
              <Field label="Telefone" icon={<Phone className="w-4 h-4" />} error={errors.phone}>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="(11) 99999-0000"
                  className="form-input"
                />
              </Field>
              <Field label="WhatsApp" icon={<MessageCircle className="w-4 h-4" />} error={errors.whatsapp}>
                <input
                  type="text"
                  value={form.whatsapp}
                  onChange={(e) => set("whatsapp", e.target.value)}
                  placeholder="(11) 99999-0000"
                  className="form-input"
                />
              </Field>
              <Field label="E-mail" icon={<Mail className="w-4 h-4" />}>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="cliente@email.com"
                  className="form-input"
                />
              </Field>
            </div>
          </div>

          {/* Plan */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Plano e Acesso</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Painel" icon={<LayoutGrid className="w-4 h-4" />}>
                <select
                  value={form.painel}
                  onChange={(e) => set("painel", e.target.value as ClientPainel)}
                  className="form-input"
                >
                  {paineis.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="Plano" icon={<Tv className="w-4 h-4" />}>
                <select
                  value={form.plan}
                  onChange={(e) => set("plan", e.target.value as ClientPlan)}
                  className="form-input"
                >
                  {plans.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="Duração do Plano" icon={<Clock className="w-4 h-4" />}>
                <select
                  value={form.duracaoPlano}
                  onChange={(e) => set("duracaoPlano", e.target.value as ClientDuracaoPlano)}
                  className="form-input"
                >
                  {duracoes.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </Field>
              <Field label="Dispositivos" icon={<Monitor className="w-4 h-4" />}>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={form.devices}
                  onChange={(e) => set("devices", parseInt(e.target.value) || 1)}
                  className="form-input"
                />
              </Field>
              <Field label="Usuário IPTV" icon={<Key className="w-4 h-4" />} error={errors.username}>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => set("username", e.target.value)}
                  placeholder="usuario_iptv"
                  className="form-input"
                />
              </Field>
              <Field label="Senha IPTV" icon={<Lock className="w-4 h-4" />} error={errors.password}>
                <input
                  type="text"
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  placeholder="senha123"
                  className="form-input"
                />
              </Field>
            </div>
          </div>

          {/* Dates */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Período</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Data de início" icon={<Calendar className="w-4 h-4" />}>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => set("startDate", e.target.value)}
                  className="form-input"
                />
              </Field>
              <Field label="Vencimento" icon={<Calendar className="w-4 h-4" />} error={errors.expirationDate}>
                <input
                  type="date"
                  value={form.expirationDate}
                  onChange={(e) => set("expirationDate", e.target.value)}
                  className="form-input"
                />
              </Field>
            </div>
          </div>

          {/* Payment */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pagamento</h3>
            <Field label="Link de Pagamento" icon={<Link className="w-4 h-4" />}>
              <input
                type="text"
                value={form.linkPagamento}
                onChange={(e) => set("linkPagamento", e.target.value)}
                placeholder="https://pag.ae/..."
                className="form-input"
              />
            </Field>
          </div>

          {/* Notes */}
          <Field label="Observações" icon={<FileText className="w-4 h-4" />}>
            <textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Anotações sobre o cliente..."
              rows={2}
              className="form-input resize-none"
            />
          </Field>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-lg bg-gradient-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2 glow-primary"
            >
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
