
-- Add duracao_dias column to clients table
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS duracao_dias integer NOT NULL DEFAULT 31;

-- Make username and password optional (they're being removed from the form but keep in DB for existing data)
ALTER TABLE public.clients ALTER COLUMN username SET DEFAULT '';
ALTER TABLE public.clients ALTER COLUMN password SET DEFAULT '';
