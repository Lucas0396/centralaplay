
-- Add data_renovacao column
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS data_renovacao date NOT NULL DEFAULT CURRENT_DATE;

-- Copy existing start_date values to data_renovacao for existing rows
UPDATE public.clients SET data_renovacao = start_date;
