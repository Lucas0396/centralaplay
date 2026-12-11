CREATE TABLE public.xprime_recharges (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL,
 data_recarga date NOT NULL DEFAULT (now() AT TIME ZONE 'America/Sao_Paulo')::date,
 quantidade_creditos integer NOT NULL DEFAULT 10 CHECK (quantidade_creditos > 0),
 mes_referencia integer NOT NULL, ano_referencia integer NOT NULL,
 ciclo_fechado boolean NOT NULL DEFAULT false, vendas_no_ciclo integer NOT NULL DEFAULT 0 CHECK (vendas_no_ciclo >= 0),
 data_fechamento date, lucro numeric NOT NULL DEFAULT 0, investimento numeric NOT NULL DEFAULT 0,
 receita numeric NOT NULL DEFAULT 0, dias_para_fechar integer, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.xprime_recharges TO authenticated;
GRANT ALL ON public.xprime_recharges TO service_role;
ALTER TABLE public.xprime_recharges ENABLE ROW LEVEL SECURITY;
CREATE POLICY xprime_select ON public.xprime_recharges FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY xprime_insert ON public.xprime_recharges FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY xprime_update ON public.xprime_recharges FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY xprime_delete ON public.xprime_recharges FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE UNIQUE INDEX xprime_one_open_cycle ON public.xprime_recharges (user_id) WHERE NOT ciclo_fechado;
CREATE INDEX xprime_user_created ON public.xprime_recharges (user_id, created_at DESC);
CREATE TABLE public.xprime_sales (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL,
 recharge_id uuid NOT NULL REFERENCES public.xprime_recharges(id), client_id uuid,
 event_key text NOT NULL, quantity integer NOT NULL DEFAULT 1, unit_profit numeric NOT NULL DEFAULT 18,
 sale_date date NOT NULL DEFAULT (now() AT TIME ZONE 'America/Sao_Paulo')::date,
 origin text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (user_id, event_key)
);
GRANT SELECT, INSERT ON public.xprime_sales TO authenticated;
GRANT ALL ON public.xprime_sales TO service_role;
ALTER TABLE public.xprime_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY xprime_sales_select ON public.xprime_sales FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY xprime_sales_insert ON public.xprime_sales FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE INDEX xprime_sales_user_date ON public.xprime_sales (user_id, sale_date);
CREATE INDEX xprime_sales_recharge ON public.xprime_sales (recharge_id);
CREATE INDEX xprime_sales_client ON public.xprime_sales (client_id);
CREATE FUNCTION public.xprime_cycle_action(p_action text, p_cycle_id uuid DEFAULT NULL, p_current integer DEFAULT NULL, p_total integer DEFAULT 10, p_client_id uuid DEFAULT NULL, p_payment_id uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); cycle public.xprime_recharges; today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date; event text; delta integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sessão necessária'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text || ':xprime', 0));
 IF p_action = 'sale' THEN
  IF NOT EXISTS (SELECT 1 FROM public.clients WHERE id = p_client_id AND user_id = uid AND painel = 'XPRIME') THEN RAISE EXCEPTION 'Cliente Xprime inválido'; END IF;
  IF p_payment_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.payments WHERE id = p_payment_id AND client_id = p_client_id AND user_id = uid AND painel = 'XPRIME') THEN RAISE EXCEPTION 'Pagamento inválido'; END IF;
  event := CASE WHEN p_payment_id IS NULL THEN 'new:' || p_client_id::text ELSE 'renew:' || p_payment_id::text END;
  IF EXISTS (SELECT 1 FROM public.xprime_sales WHERE user_id = uid AND event_key = event) THEN RETURN NULL; END IF;
 END IF;
 IF p_action = 'close' THEN
  SELECT * INTO cycle FROM public.xprime_recharges WHERE id = p_cycle_id AND user_id = uid FOR UPDATE;
  IF cycle.id IS NULL THEN RAISE EXCEPTION 'Ciclo não encontrado'; END IF;
  IF cycle.ciclo_fechado THEN RETURN cycle.id; END IF;
  UPDATE public.xprime_recharges SET ciclo_fechado = true, data_fechamento = today, mes_referencia = extract(month FROM today), ano_referencia = extract(year FROM today), lucro = vendas_no_ciclo * 18, dias_para_fechar = greatest(1, today - data_recarga) WHERE id = cycle.id;
  INSERT INTO public.xprime_recharges(user_id, mes_referencia, ano_referencia) VALUES (uid, extract(month FROM today), extract(year FROM today));
  RETURN cycle.id;
 END IF;
 SELECT * INTO cycle FROM public.xprime_recharges WHERE user_id = uid AND NOT ciclo_fechado FOR UPDATE;
 IF cycle.id IS NULL THEN
  INSERT INTO public.xprime_recharges(user_id, mes_referencia, ano_referencia) VALUES (uid, extract(month FROM today), extract(year FROM today)) RETURNING * INTO cycle;
 END IF;
 IF p_action = 'edit' THEN
  IF p_current IS NULL OR p_current < 0 OR p_total IS NULL OR p_total < 1 OR p_current > p_total THEN RAISE EXCEPTION 'Progresso inválido'; END IF;
  IF p_cycle_id IS NOT NULL AND p_cycle_id <> cycle.id THEN RAISE EXCEPTION 'O ciclo mudou; tente novamente'; END IF;
  delta := p_current - cycle.vendas_no_ciclo;
  IF delta <> 0 THEN INSERT INTO public.xprime_sales(user_id, recharge_id, event_key, quantity, origin) VALUES(uid, cycle.id, 'manual:' || gen_random_uuid()::text, delta, 'ajuste_manual'); END IF;
  UPDATE public.xprime_recharges SET vendas_no_ciclo = p_current, quantidade_creditos = p_total WHERE id = cycle.id;
 ELSIF p_action = 'sale' THEN
  INSERT INTO public.xprime_sales(user_id, recharge_id, client_id, event_key, origin) VALUES(uid, cycle.id, p_client_id, event, CASE WHEN p_payment_id IS NULL THEN 'cadastro_cliente' ELSE 'renovacao' END);
  UPDATE public.xprime_recharges SET vendas_no_ciclo = vendas_no_ciclo + 1 WHERE id = cycle.id;
 ELSIF p_action <> 'start' THEN RAISE EXCEPTION 'Ação inválida'; END IF;
 RETURN cycle.id;
END;
$$;
REVOKE ALL ON FUNCTION public.xprime_cycle_action(text,uuid,integer,integer,uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.xprime_cycle_action(text,uuid,integer,integer,uuid,uuid) TO authenticated, service_role;
ALTER PUBLICATION supabase_realtime ADD TABLE public.xprime_recharges, public.xprime_sales;