import { useEffect, useState } from "react";
import { UserRound, Settings2, LockKeyhole, LayoutDashboard, Check, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/ThemeToggle";

export type DashboardLayout = "classic" | "modern" | "executive";

const layouts: { id: DashboardLayout; name: string; description: string }[] = [
  { id: "classic", name: "Clássico", description: "Blocos organizados e visual familiar." },
  { id: "modern", name: "Moderno", description: "Indicadores compactos e foco nos números." },
  { id: "executive", name: "Executivo", description: "Visão estratégica com maior hierarquia visual." },
];

interface AdminProfileDialogProps {
  displayName: string;
  layout: DashboardLayout;
  onSaved: (name: string, layout: DashboardLayout) => void;
}

export function AdminProfileDialog({ displayName, layout, onSaved }: AdminProfileDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(displayName);
  const [selectedLayout, setSelectedLayout] = useState<DashboardLayout>(layout);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setName(displayName); setSelectedLayout(layout); }, [displayName, layout, open]);

  const saveProfile = async () => {
    const cleanName = name.trim();
    if (!cleanName) { toast.error("Informe um nome de exibição."); return; }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({
      data: { ...((await supabase.auth.getUser()).data.user?.user_metadata ?? {}), display_name: cleanName, dashboard_layout: selectedLayout },
    });
    setSaving(false);
    if (error) { toast.error("Não foi possível salvar o perfil."); return; }
    onSaved(cleanName, selectedLayout);
    toast.success("Preferências salvas com sucesso.");
  };

  const changePassword = async () => {
    if (password.length < 8) { toast.error("A senha deve ter pelo menos 8 caracteres."); return; }
    if (password !== confirmPassword) { toast.error("As senhas não coincidem."); return; }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) { toast.error(error.message || "Não foi possível alterar a senha."); return; }
    setPassword(""); setConfirmPassword("");
    toast.success("Senha alterada com segurança.");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button aria-label="Perfil do administrador" title="Minha conta e personalização" className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
          <UserRound className="w-4 h-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><UserRound className="w-5 h-5 text-primary" /> Perfil do administrador</DialogTitle>
          <DialogDescription>Gerencie sua conta e a aparência do APLAY Central.</DialogDescription>
        </DialogHeader>
        <section className="space-y-3 rounded-xl border border-border p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><UserRound className="w-4 h-4 text-primary" /> Minha conta</h3>
          <label className="block text-xs text-muted-foreground">Nome de exibição
            <input className="form-input mt-1" value={name} maxLength={60} onChange={e => setName(e.target.value)} placeholder="Nome do administrador" />
          </label>
          <label className="block text-xs text-muted-foreground">E-mail cadastrado
            <input className="form-input mt-1 opacity-70" value={supabase.auth.getUser ? (typeof window !== "undefined" ? "" : "") : ""} readOnly aria-label="E-mail cadastrado" />
          </label>
          <p className="text-xs text-muted-foreground">O e-mail da conta é exibido no cabeçalho de autenticação e não pode ser alterado por esta tela.</p>
          <div className="border-t border-border pt-3 space-y-2">
            <p className="text-xs font-semibold flex items-center gap-2"><LockKeyhole className="w-3.5 h-3.5" /> Alterar senha</p>
            <div className="relative">
              <input className="form-input pr-10" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Nova senha (mínimo 8 caracteres)" autoComplete="new-password" />
              <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}>{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
            </div>
            <input className="form-input" type={showPassword ? "text" : "password"} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirmar nova senha" autoComplete="new-password" />
            <button type="button" disabled={saving || !password || !confirmPassword} onClick={changePassword} className="px-3 py-2 rounded-lg border border-border text-xs font-semibold hover:bg-muted/40 disabled:opacity-50">Atualizar senha</button>
          </div>
        </section>
        <section className="space-y-3 rounded-xl border border-border p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Settings2 className="w-4 h-4 text-primary" /> Personalização</h3>
          <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted-foreground">Aparência do sistema</span><ThemeToggle /></div>
          <div className="flex items-center gap-2 text-sm font-semibold"><LayoutDashboard className="w-4 h-4 text-primary" /> Modelo do Dashboard</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {layouts.map(item => (
              <button type="button" key={item.id} onClick={() => setSelectedLayout(item.id)} className={`rounded-lg border p-2 text-left transition-colors ${selectedLayout === item.id ? "border-primary bg-primary/10 ring-1 ring-primary/40" : "border-border hover:border-primary/40"}`}>
                <div className={`h-14 rounded-md bg-background border border-border p-1.5 grid gap-1 ${item.id === "classic" ? "grid-cols-2" : item.id === "modern" ? "grid-cols-4" : "grid-cols-3"}`}>
                  <span className="rounded-sm bg-primary/70 col-span-1" />
                  <span className="rounded-sm bg-muted-foreground/25" />
                  <span className={`rounded-sm bg-muted-foreground/20 ${item.id === "executive" ? "col-span-2" : ""}`} />
                  <span className="rounded-sm bg-primary/30" />
                </div>
                <span className="mt-2 flex items-center justify-between text-xs font-semibold">{item.name}{selectedLayout === item.id && <Check className="w-3.5 h-3.5 text-primary" />}</span>
                <span className="mt-1 block text-[10px] leading-4 text-muted-foreground">{item.description}</span>
              </button>
            ))}
          </div>
        </section>
        <button type="button" disabled={saving} onClick={saveProfile} className="w-full rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50">{saving ? "Salvando..." : "Salvar alterações"}</button>
      </DialogContent>
    </Dialog>
  );
}
