import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Payment {
  id: string;
  clientId: string;
  valorPago: number;
  status: string;
  dataPagamento: string;
  painel: string | null;
  plano: string | null;
}

export function usePayments() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPayments = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from("payments")
      .select("*")
      .eq("status", "pago")
      .order("data_pagamento", { ascending: false });
    if (!error && data) {
      setPayments(
        data.map((r: any) => ({
          id: r.id,
          clientId: r.client_id,
          valorPago: Number(r.valor_pago) || 0,
          status: r.status,
          dataPagamento: r.data_pagamento,
          painel: r.painel,
          plano: r.plano,
        }))
      );
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  // Realtime: qualquer INSERT/UPDATE/DELETE em payments refaz o fetch
  // garantindo que TODOS os cards financeiros (Recebido Hoje, Mês, etc.)
  // sejam atualizados automaticamente — fonte única de verdade.
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("payments_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "payments" },
        () => fetchPayments()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchPayments]);

  return { payments, loading, refetchPayments: fetchPayments };
}
