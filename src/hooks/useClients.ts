import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Client, ClientPlan, ClientPainel, calcularVencimento } from "@/types/client";
import { toast } from "sonner";

// Map Portuguese UI labels → DB enum values
const PLAN_TO_DB: Record<string, string> = {
  "Básico": "Basic",
  "Família": "Standard",
  "Plus": "Standard",
  "Gold": "Premium",
  "VIP": "Ultra",
  "Basic": "Basic",
  "Standard": "Standard",
  "Premium": "Premium",
  "Ultra": "Ultra",
};

// Map DB enum values → Portuguese UI labels (per painel)
const DB_TO_PLAN_LABEL: Record<string, Record<string, string>> = {
  UNITV: { "Basic": "Básico", "Standard": "Família", "Premium": "Gold", "Ultra": "VIP" },
  XPRIME: { "Basic": "Básico", "Standard": "Família", "Premium": "Gold", "Ultra": "VIP" },
  LIVE: { "Basic": "Básico", "Standard": "Plus", "Premium": "Gold", "Ultra": "VIP" },
};

export type { Client, ClientPlan, ClientPainel };

/**
 * Increment the current open UniTV cycle by 1 sale.
 * If no open cycle exists, create one for the current month and start at 1.
 * Only called when painel === "UNITV".
 */
async function incrementUnitvCycle(userId: string) {
  const { data: openCycle, error: fetchErr } = await (supabase as any)
    .from("unitv_recharges")
    .select("id, vendas_no_ciclo")
    .eq("user_id", userId)
    .eq("ciclo_fechado", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fetchErr) {
    console.error("[APLAY] Erro ao buscar ciclo UniTV aberto:", fetchErr);
    return;
  }

  if (openCycle) {
    const novoTotal = (Number(openCycle.vendas_no_ciclo) || 0) + 1;
    const { error: updErr } = await (supabase as any)
      .from("unitv_recharges")
      .update({ vendas_no_ciclo: novoTotal })
      .eq("id", openCycle.id);
    if (updErr) console.error("[APLAY] Erro ao incrementar ciclo UniTV:", updErr);
  } else {
    // No open cycle — create one starting at 1 sale
    const today = new Date();
    const { error: insErr } = await (supabase as any).from("unitv_recharges").insert({
      user_id: userId,
      data_recarga: today.toISOString().split("T")[0],
      quantidade_creditos: 10,
      mes_referencia: today.getMonth() + 1,
      ano_referencia: today.getFullYear(),
      vendas_no_ciclo: 1,
    });
    if (insErr) console.error("[APLAY] Erro ao criar novo ciclo UniTV:", insErr);
  }
}

async function registerXprimeSale(clientId: string, paymentId?: string) {
  const { error } = await supabase.rpc("xprime_cycle_action", { p_action: "sale", p_client_id: clientId, p_payment_id: paymentId });
  if (error) {
    console.error("[APLAY] Erro ao registrar venda Xprime:", error);
    toast.error(`Venda salva, mas o ciclo Xprime não atualizou: ${error.message}`);
  }
  window.dispatchEvent(new Event("xprime-changed"));
}

function rowToClient(row: Record<string, unknown>): Client {
  const painel = ((row.painel as string) ?? "UNITV").toUpperCase() as ClientPainel;
  const dataRenovacao = (row.data_renovacao as string) ?? (row.start_date as string);
  return {
    id: row.id as string,
    name: row.name as string,
    phone: row.phone as string,
    email: (row.email as string) ?? "",
    plan: (DB_TO_PLAN_LABEL[painel]?.[row.plan as string] ?? row.plan) as ClientPlan,
    devices: row.devices as number,
    username: (row.username as string) ?? "",
    
    startDate: row.start_date as string,
    dataRenovacao,
    expirationDate: row.expiration_date as string,
    notes: (row.notes as string) ?? "",
    createdAt: row.created_at as string,
    painel,
    whatsapp: (row.whatsapp as string) ?? "",
    duracaoPlano: (row.duracao_plano as string) ?? "31 dias",
    duracaoDias: (row.duracao_dias as number) ?? 31,
    linkPagamento: (row.link_pagamento as string) ?? "",
    valorPlano: (row.valor_plano as number) ?? 0,
    dataPagamento: (row.data_pagamento as string) ?? null,
  };
}

export function useClients() {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const xprimeRenewals = useRef(new Set<string>());

  const fetchClients = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
      setClients(data.map((r) => rowToClient(r as Record<string, unknown>)));
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  // Auto-refresh at midnight
  useEffect(() => {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const msUntilMidnight = tomorrow.getTime() - now.getTime();
    const timeout = setTimeout(() => {
      fetchClients();
      const interval = setInterval(fetchClients, 24 * 60 * 60 * 1000);
      return () => clearInterval(interval);
    }, msUntilMidnight);
    return () => clearTimeout(timeout);
  }, [fetchClients]);

  // Realtime: qualquer mudança em clients refaz o fetch automaticamente.
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("clients_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "clients" },
        () => fetchClients()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchClients]);

  const addClient = useCallback(
    async (client: Omit<Client, "id" | "createdAt">): Promise<boolean> => {
      if (!user) return false;
      const duracaoDias = client.duracaoDias || 31;
      const expirationDate = calcularVencimento(client.painel, client.dataRenovacao, duracaoDias);
      const dbPlan = PLAN_TO_DB[client.plan];
      if (!dbPlan) {
        toast.error("Plano inválido.");
        return false;
      }
      const insertData = {
        user_id: user.id,
        name: client.name,
        phone: client.phone,
        email: client.email || null,
        plan: dbPlan,
        devices: client.devices,
        username: client.username || "",

        start_date: client.startDate,
        data_renovacao: client.dataRenovacao,
        expiration_date: expirationDate,
        notes: client.notes,
        painel: client.painel,
        whatsapp: client.whatsapp || null,
        duracao_plano: client.duracaoPlano,
        duracao_dias: duracaoDias,
        link_pagamento: client.linkPagamento || null,
        valor_plano: client.valorPlano,
      };
      const { data, error } = await (supabase.from("clients") as any)
        .insert(insertData)
        .select()
        .single();
      if (error) {
        console.error("[APLAY] SUPABASE INSERT ERROR:", JSON.stringify(error, null, 2));
        toast.error(`Erro ao cadastrar cliente: ${error.message}`);
        return false;
      } else if (data) {
        setClients((prev) => [rowToClient(data as Record<string, unknown>), ...prev]);
        // Só registra transação financeira se houver valor pago > 0
        const valorPago = Number(client.valorPlano) || 0;
        if (valorPago > 0) {
          // Usa fuso de São Paulo (meio-dia -03:00) para garantir que o pagamento
          // seja contabilizado no dia correto em "Recebido Hoje".
          const todayBR = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
          const { error: payError } = await (supabase as any).from("payments").insert({
            client_id: data.id,
            user_id: user.id,
            valor_pago: valorPago,
            status: "pago",
            data_pagamento: `${todayBR}T12:00:00-03:00`,
            painel: client.painel,
            plano: dbPlan,
          });
          if (payError) {
            console.error("[APLAY] Erro ao registrar pagamento do novo cliente:", payError);
            toast.error("Cliente salvo, mas falha ao registrar pagamento.");
          }
        }
        // Incrementa ciclo UniTV em nova venda (apenas painel UNITV)
        if (client.painel === "UNITV") {
          await incrementUnitvCycle(user.id);
        }
        if (client.painel === "XPRIME") await registerXprimeSale(data.id);
        toast.success("Cliente salvo com sucesso ✅");
        return true;
      }
      return false;
    },
    [user]
  );

  const updateClient = useCallback(
    async (id: string, updates: Partial<Client>): Promise<boolean> => {
      // Validações antes do update
      if (!id) {
        toast.error("ID do cliente ausente.");
        return false;
      }
      if (updates.name !== undefined && !String(updates.name).trim()) {
        toast.error("Nome não pode ficar vazio.");
        return false;
      }
      if (updates.valorPlano !== undefined && Number.isNaN(Number(updates.valorPlano))) {
        toast.error("Valor do plano inválido.");
        return false;
      }
      if (updates.expirationDate !== undefined && updates.expirationDate && isNaN(new Date(updates.expirationDate).getTime())) {
        toast.error("Data de vencimento inválida.");
        return false;
      }

      const dbUpdates: Record<string, unknown> = {};
      if (updates.name !== undefined) dbUpdates.name = String(updates.name).trim();
      if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
      if (updates.email !== undefined) dbUpdates.email = updates.email;
      if (updates.plan !== undefined) dbUpdates.plan = PLAN_TO_DB[updates.plan] ?? updates.plan;
      if (updates.devices !== undefined) dbUpdates.devices = updates.devices;
      if (updates.username !== undefined) dbUpdates.username = updates.username;

      if (updates.startDate !== undefined) dbUpdates.start_date = updates.startDate;
      if (updates.dataRenovacao !== undefined) dbUpdates.data_renovacao = updates.dataRenovacao;
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
      if (updates.painel !== undefined) dbUpdates.painel = updates.painel;
      if (updates.whatsapp !== undefined) dbUpdates.whatsapp = updates.whatsapp;
      if (updates.duracaoPlano !== undefined) dbUpdates.duracao_plano = updates.duracaoPlano;
      if (updates.duracaoDias !== undefined) dbUpdates.duracao_dias = updates.duracaoDias;
      if (updates.linkPagamento !== undefined) dbUpdates.link_pagamento = updates.linkPagamento;
      if (updates.valorPlano !== undefined) dbUpdates.valor_plano = updates.valorPlano;

      // Use the expirationDate directly from updates (supports manual override)
      if (updates.expirationDate !== undefined) {
        dbUpdates.expiration_date = updates.expirationDate;
      } else {
        const painel = updates.painel;
        const dataRenovacao = updates.dataRenovacao;
        const duracaoDias = updates.duracaoDias;
        if (dataRenovacao && duracaoDias) {
          dbUpdates.expiration_date = calcularVencimento(painel || "UNITV", dataRenovacao, duracaoDias);
        }
      }

      // Remove qualquer chave com valor undefined antes de enviar
      Object.keys(dbUpdates).forEach((k) => {
        if (dbUpdates[k] === undefined) delete dbUpdates[k];
      });

      const { data, error } = await supabase
        .from("clients")
        .update(dbUpdates)
        .eq("id", id)
        .select()
        .single();
      if (error) {
        console.error("[APLAY] Erro ao editar cliente:", error, "payload:", dbUpdates);
        toast.error(`Erro ao editar cliente: ${error.message}`);
        return false;
      } else if (data) {
        setClients((prev) =>
          prev.map((c) => (c.id === id ? rowToClient(data as Record<string, unknown>) : c))
        );

        // Se o valor do plano foi alterado, atualizar o pagamento mais recente do mês atual
        if (updates.valorPlano !== undefined) {
          const now = new Date();
          const mesAtual = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
          // Buscar pagamento mais recente deste cliente no mês atual
          const { data: payData } = await (supabase as any)
            .from("payments")
            .select("id")
            .eq("client_id", id)
            .gte("data_pagamento", `${mesAtual}-01`)
            .order("data_pagamento", { ascending: false })
            .limit(1);
          if (payData && payData.length > 0) {
            await (supabase as any)
              .from("payments")
              .update({ valor_pago: updates.valorPlano })
              .eq("id", payData[0].id);
          }
        }

        toast.success("Cliente atualizado com sucesso ✅");
        return true;
      }
      return false;
    },
    []
  );

  const deleteClient = useCallback(async (id: string) => {
    const { error } = await supabase.from("clients").delete().eq("id", id);
    if (!error) {
      setClients((prev) => prev.filter((c) => c.id !== id));
    }
  }, []);

  const renewClient = useCallback(async (id: string) => {
    const client = clients.find((c) => c.id === id);
    if (!client) return;
    if (client.painel === "XPRIME" && xprimeRenewals.current.has(id)) return;
    if (client.painel === "XPRIME") xprimeRenewals.current.add(id);
    try {
    // Usa fuso horário do Brasil para "hoje", evitando que pagamentos noturnos caiam no dia seguinte (UTC)
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const duracaoDias = client.duracaoDias || 31;

    // If expiration is still in the future, add remaining days to the new plan duration
    const daysRemaining = Math.max(0, Math.round(
      (new Date(client.expirationDate + "T00:00:00").getTime() - new Date(today + "T00:00:00").getTime()) / (1000 * 60 * 60 * 24)
    ));
    const totalDays = daysRemaining + duracaoDias;
    const newExpiration = calcularVencimento(client.painel, today, totalDays);

    const { data, error } = await supabase
      .from("clients")
      .update({
        data_pagamento: today,
        data_renovacao: today,
        expiration_date: newExpiration,
      })
      .eq("id", id)
      .select()
      .single();
    if (error) {
      console.error("[APLAY] Erro ao renovar:", error);
      toast.error("Erro ao renovar cliente.");
    } else if (data) {
      setClients((prev) =>
        prev.map((c) => (c.id === id ? rowToClient(data as Record<string, unknown>) : c))
      );
      const { data: renewalPayment, error: paymentError } = await supabase.from("payments").insert({
        client_id: id,
        user_id: user?.id,
        valor_pago: client.valorPlano || 0,
        status: "pago",
        // Armazena com o dia correto no Brasil (meio-dia para evitar drift de timezone)
        data_pagamento: `${today}T12:00:00-03:00`,
        painel: client.painel,
        plano: PLAN_TO_DB[client.plan] || client.plan,
      }).select("id").single();
      if (client.painel === "XPRIME") {
        if (paymentError) toast.error(`Renovação salva, mas pagamento não registrado: ${paymentError.message}`);
        else if (renewalPayment) await registerXprimeSale(id, renewalPayment.id);
      }
      // Incrementa ciclo UniTV em renovação (apenas painel UNITV)
      if (client.painel === "UNITV" && user?.id) {
        await incrementUnitvCycle(user.id);
      }
      toast.success("Renovação confirmada ✅");
    }
    } finally { xprimeRenewals.current.delete(id); }
  }, [clients, user]);

  return { clients, loading, addClient, updateClient, deleteClient, renewClient };
}
