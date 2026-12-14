-- Add XPRIME to clients_painel_check constraint
ALTER TABLE public.clients DROP CONSTRAINT IF EXISTS clients_painel_check;
ALTER TABLE public.clients ADD CONSTRAINT clients_painel_check CHECK (painel = ANY (ARRAY['UNITV'::text, 'LIVE'::text, 'XPRIME'::text]));
