-- Add XPRIME and variations to clients_painel_check constraint
ALTER TABLE public.clients DROP CONSTRAINT IF EXISTS clients_painel_check;
ALTER TABLE public.clients ADD CONSTRAINT clients_painel_check CHECK (painel = ANY (ARRAY['UNITV'::text, 'LIVE'::text, 'XPRIME'::text, 'UNTV'::text, 'X PRIME TV'::text, 'X PRIME'::text]));
