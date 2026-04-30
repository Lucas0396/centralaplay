-- 1) Tighten RLS policies on payments to authenticated role only
DROP POLICY IF EXISTS payments_select ON public.payments;
DROP POLICY IF EXISTS payments_insert ON public.payments;
DROP POLICY IF EXISTS payments_update ON public.payments;
DROP POLICY IF EXISTS payments_delete ON public.payments;

CREATE POLICY payments_select ON public.payments
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY payments_insert ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY payments_update ON public.payments
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY payments_delete ON public.payments
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 2) Tighten RLS policies on unitv_recharges to authenticated role only
DROP POLICY IF EXISTS unitv_recharges_select ON public.unitv_recharges;
DROP POLICY IF EXISTS unitv_recharges_insert ON public.unitv_recharges;
DROP POLICY IF EXISTS unitv_recharges_update ON public.unitv_recharges;
DROP POLICY IF EXISTS unitv_recharges_delete ON public.unitv_recharges;

CREATE POLICY unitv_recharges_select ON public.unitv_recharges
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY unitv_recharges_insert ON public.unitv_recharges
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY unitv_recharges_update ON public.unitv_recharges
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY unitv_recharges_delete ON public.unitv_recharges
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 3) Realtime channel authorization: restrict subscriptions to user-scoped private topics.
-- Topic format expected: 'private:user:<auth.uid()>'
-- Public postgres_changes broadcasts (used by current app code) are NOT controlled by realtime.messages RLS;
-- they are still gated by table RLS above. This policy hardens the explicit channel subscription path.
DROP POLICY IF EXISTS "Authenticated users can only access their own realtime topics" ON realtime.messages;

CREATE POLICY "Authenticated users can only access their own realtime topics"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  realtime.topic() = ('private:user:' || auth.uid()::text)
);

CREATE POLICY "Authenticated users can only write to their own realtime topics"
ON realtime.messages
FOR INSERT
TO authenticated
WITH CHECK (
  realtime.topic() = ('private:user:' || auth.uid()::text)
);