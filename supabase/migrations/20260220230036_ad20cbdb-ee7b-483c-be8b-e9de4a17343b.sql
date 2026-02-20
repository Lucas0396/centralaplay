
-- Add new fields to clients table
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS painel TEXT DEFAULT 'UniTV',
  ADD COLUMN IF NOT EXISTS whatsapp TEXT,
  ADD COLUMN IF NOT EXISTS duracao_plano TEXT DEFAULT '30 dias',
  ADD COLUMN IF NOT EXISTS link_pagamento TEXT;

-- Add check constraints for enum-like fields
ALTER TABLE public.clients
  ADD CONSTRAINT clients_painel_check CHECK (painel IN ('UniTV', 'Live')),
  ADD CONSTRAINT clients_duracao_plano_check CHECK (duracao_plano IN ('30 dias', '90 dias'));
