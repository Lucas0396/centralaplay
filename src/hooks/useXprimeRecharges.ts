import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";
import { Recharge } from "@/hooks/useRecharges";
import { xprimeMonthlySales } from "@/lib/xprime";
import { toast } from "sonner";

export function useXprimeRecharges() {
  const { user } = useAuth();
  const [recharges, setRecharges] = useState<Recharge[]>([]);
  const [monthlySales, setMonthlySales] = useState(0);
  const fetch = useCallback(async () => {
    if (!user) { setRecharges([]); setMonthlySales(0); return; }
    const month = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }).slice(0, 7);
    const [cycles, sales] = await Promise.all([
      supabase.from("xprime_recharges").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("xprime_sales").select("sale_date, quantity").eq("user_id", user.id).gte("sale_date", `${month}-01`),
    ]);
    if (cycles.error || sales.error) { toast.error("Erro ao carregar ciclos Xprime TV."); return; }
    setMonthlySales(xprimeMonthlySales(sales.data ?? [], month));
    setRecharges((cycles.data ?? []).map(r => ({ id: r.id, dataRecarga: r.data_recarga, quantidadeCreditos: r.quantidade_creditos, mesReferencia: r.mes_referencia, anoReferencia: r.ano_referencia, cicloFechado: r.ciclo_fechado, vendasNoCiclo: r.vendas_no_ciclo, dataFechamento: r.data_fechamento, lucro: r.lucro, investimento: r.investimento, receita: r.receita, diasParaFechar: r.dias_para_fechar, createdAt: r.created_at })));
  }, [user]);
  useEffect(() => {
    void fetch();
    if (!user) return;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => { clearTimeout(timer); timer = setTimeout(() => void fetch(), 100); };
    const channel = supabase.channel(`xprime-${user.id}-${crypto.randomUUID()}`);
    for (const table of ["xprime_recharges", "xprime_sales"]) {
      for (const event of ["INSERT", "UPDATE"] as const) {
        channel.on("postgres_changes", { event, schema: "public", table, filter: `user_id=eq.${user.id}` }, refresh);
      }
    }
    channel.subscribe(status => { if (status === "SUBSCRIBED") refresh(); });
    window.addEventListener("xprime-changed", refresh);
    window.addEventListener("focus", refresh);
    const midnight = setInterval(refresh, 60000);
    return () => { clearTimeout(timer); clearInterval(midnight); window.removeEventListener("xprime-changed", refresh); window.removeEventListener("focus", refresh); void supabase.removeChannel(channel); };
  }, [user, fetch]);
  const action = useCallback(async (args: Database["public"]["Functions"]["xprime_cycle_action"]["Args"]) => {
    const { error } = await supabase.rpc("xprime_cycle_action", args);
    if (error) { toast.error(`Erro no ciclo Xprime: ${error.message}`); return false; }
    await fetch();
    return true;
  }, [fetch]);
  return { recharges, monthlySales,
    addRecharge: async () => { if (!(await action({ p_action: "start" }))) throw new Error("Falha ao iniciar ciclo Xprime"); },
    closeRecharge: async (id: string) => { if (!(await action({ p_action: "close", p_cycle_id: id }))) throw new Error("Falha ao fechar ciclo Xprime"); },
    updateCycleProgress: (id: string, atual: number, total: number) => action({ p_action: "edit", p_cycle_id: id === "new" ? undefined : id, p_current: atual, p_total: total }),
  };
}
