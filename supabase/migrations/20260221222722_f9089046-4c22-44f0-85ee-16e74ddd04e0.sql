
-- Create payments table
CREATE TABLE public.payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  valor_pago NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pago',
  data_pagamento TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  painel TEXT,
  plano TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "payments_select" ON public.payments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "payments_insert" ON public.payments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "payments_delete" ON public.payments FOR DELETE USING (auth.uid() = user_id);
