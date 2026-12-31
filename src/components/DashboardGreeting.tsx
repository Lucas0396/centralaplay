import { useEffect, useState } from "react";
import { CalendarDays, Sparkles } from "lucide-react";

export function DashboardGreeting({ name }: { name: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const hour = now.getHours();
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const date = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(now);
  return (
    <section className="dashboard-greeting card-gradient relative overflow-hidden rounded-2xl border border-border p-5 sm:p-6">
      <div className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative">
        <div className="mb-3 flex items-center gap-2 text-xs font-medium capitalize text-muted-foreground"><CalendarDays className="h-4 w-4 text-primary" /> {date}</div>
        <h2 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"><Sparkles className="h-5 w-5 text-primary" /> {greeting}, {name || "Administrador"}!</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Confira o desempenho financeiro, suas receitas e os indicadores dos seus servidores hoje.</p>
      </div>
    </section>
  );
}
