
-- Fix painel check constraint to match code values (uppercase)
ALTER TABLE public.clients DROP CONSTRAINT IF EXISTS clients_painel_check;
ALTER TABLE public.clients ADD CONSTRAINT clients_painel_check CHECK (painel = ANY (ARRAY['UNITV'::text, 'LIVE'::text]));

-- Update any existing rows with old casing
UPDATE public.clients SET painel = UPPER(painel) WHERE painel IN ('UniTV', 'Live');
