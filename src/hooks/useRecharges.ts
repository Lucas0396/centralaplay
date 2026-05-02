import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface Recharge {
  id: string;
  dataRecarga: string;
  quantidadeCreditos: number;
  mesReferencia: number;
  anoReferencia: number;
  cicloFechado: boolean;
  vendasNoCiclo: number;
  dataFechamento: string | null;
  lucro: number;
  investimento: number;
  receita: number;
  diasParaFechar: number | null;
  createdAt: string;
}

function rowToRecharge(row: Record<string, unknown>): Recharge {
  return {
    id: row.id as string,
    dataRecarga: row.data_recarga as string,
    quantidadeCreditos: (row.quantidade_creditos as number) ?? 10,
    mesReferencia: row.mes_referencia as number,
    anoReferencia: row.ano_referencia as number,
    cicloFechado: (row.ciclo_fechado as boolean) ?? false,
    vendasNoCiclo: (row.vendas_no_ciclo as number) ?? 0,
    dataFechamento: (row.data_fechamento as string) ?? null,
    lucro: (row.lucro as number) ?? 0,
    investimento: (row.investimento as number) ?? 0,
    receita: (row.receita as number) ?? 0,
    diasParaFechar: (row.dias_para_fechar as number) ?? null,
    createdAt: row.created_at as string,
  };
}

export function useRecharges() {
  const { user } = useAuth();
  const [recharges, setRecharges] = useState<Recharge[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecharges = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from("unitv_recharges")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
      setRecharges(data.map((r: Record<string, unknown>) => rowToRecharge(r)));
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchRecharges();
  }, [fetchRecharges]);

  // Realtime subscription
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("unitv_recharges_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "unitv_recharges" },
        () => fetchRecharges()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchRecharges]);

  const addRecharge = useCallback(async () => {
    if (!user) return;
    const today = new Date();
    const { error } = await (supabase as any).from("unitv_recharges").insert({
      user_id: user.id,
      data_recarga: today.toISOString().split("T")[0],
      quantidade_creditos: 10,
      mes_referencia: today.getMonth() + 1,
      ano_referencia: today.getFullYear(),
    });
    if (error) {
      toast.error("Erro ao registrar recarga.");
    } else {
      toast.success("Nova recarga registrada! Ciclo iniciado ✅");
      fetchRecharges();
    }
  }, [user, fetchRecharges]);

  /**
   * Close the current cycle manually.
   * lucro is fixed at R$230 per cycle.
   */
  const closeRecharge = useCallback(
    async (id: string, vendas: number, diasParaFechar: number, receita: number, investimento: number, lucro: number) => {
      const { error } = await (supabase as any)
        .from("unitv_recharges")
        .update({
          ciclo_fechado: true,
          vendas_no_ciclo: vendas,
          data_fechamento: new Date().toISOString().split("T")[0],
          lucro,
          investimento,
          receita,
          dias_para_fechar: diasParaFechar,
        })
        .eq("id", id);
      if (!error) fetchRecharges();
    },
    [fetchRecharges]
  );

  /**
   * Update the in-progress (open) cycle's current vendas and total credits.
   * Persists to DB so the value survives reloads.
   */
  const updateCycleProgress = useCallback(
    async (id: string, atual: number, total: number) => {
      const { error } = await (supabase as any)
        .from("unitv_recharges")
        .update({
          vendas_no_ciclo: atual,
          quantidade_creditos: total,
        })
        .eq("id", id);
      if (error) {
        console.error("[APLAY] Erro ao salvar progresso do ciclo:", error);
        toast.error(`Erro ao salvar progresso: ${error.message}`);
        return false;
      }
      await fetchRecharges();
      return true;
    },
    [fetchRecharges]
  );

  return { recharges, loading, addRecharge, closeRecharge, updateCycleProgress, refetchRecharges: fetchRecharges };
}
