
-- Create unitv_recharges table for cycle tracking
CREATE TABLE public.unitv_recharges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  data_recarga DATE NOT NULL DEFAULT CURRENT_DATE,
  quantidade_creditos INTEGER NOT NULL DEFAULT 10,
  mes_referencia INTEGER NOT NULL,
  ano_referencia INTEGER NOT NULL,
  ciclo_fechado BOOLEAN NOT NULL DEFAULT false,
  vendas_no_ciclo INTEGER NOT NULL DEFAULT 0,
  data_fechamento DATE,
  lucro NUMERIC DEFAULT 0,
  investimento NUMERIC DEFAULT 0,
  receita NUMERIC DEFAULT 0,
  dias_para_fechar INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.unitv_recharges ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "unitv_recharges_select" ON public.unitv_recharges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "unitv_recharges_insert" ON public.unitv_recharges FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "unitv_recharges_update" ON public.unitv_recharges FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "unitv_recharges_delete" ON public.unitv_recharges FOR DELETE USING (auth.uid() = user_id);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.unitv_recharges;
