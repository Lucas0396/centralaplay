export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      clients: {
        Row: {
          created_at: string
          data_pagamento: string | null
          data_renovacao: string
          devices: number
          duracao_dias: number
          duracao_plano: string | null
          email: string | null
          expiration_date: string
          id: string
          link_pagamento: string | null
          name: string
          notes: string | null
          painel: string | null
          phone: string
          plan: Database["public"]["Enums"]["client_plan"]
          start_date: string
          updated_at: string
          user_id: string
          username: string
          valor_plano: number | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_pagamento?: string | null
          data_renovacao?: string
          devices?: number
          duracao_dias?: number
          duracao_plano?: string | null
          email?: string | null
          expiration_date: string
          id?: string
          link_pagamento?: string | null
          name: string
          notes?: string | null
          painel?: string | null
          phone: string
          plan?: Database["public"]["Enums"]["client_plan"]
          start_date?: string
          updated_at?: string
          user_id: string
          username?: string
          valor_plano?: number | null
          whatsapp?: string | null
        }
        Update: {
          created_at?: string
          data_pagamento?: string | null
          data_renovacao?: string
          devices?: number
          duracao_dias?: number
          duracao_plano?: string | null
          email?: string | null
          expiration_date?: string
          id?: string
          link_pagamento?: string | null
          name?: string
          notes?: string | null
          painel?: string | null
          phone?: string
          plan?: Database["public"]["Enums"]["client_plan"]
          start_date?: string
          updated_at?: string
          user_id?: string
          username?: string
          valor_plano?: number | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          client_id: string
          created_at: string
          data_pagamento: string
          id: string
          painel: string | null
          plano: string | null
          status: string
          user_id: string
          valor_pago: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          data_pagamento?: string
          id?: string
          painel?: string | null
          plano?: string | null
          status?: string
          user_id: string
          valor_pago?: number
        }
        Update: {
          client_id?: string
          created_at?: string
          data_pagamento?: string
          id?: string
          painel?: string | null
          plano?: string | null
          status?: string
          user_id?: string
          valor_pago?: number
        }
        Relationships: [
          {
            foreignKeyName: "payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      unitv_recharges: {
        Row: {
          ano_referencia: number
          ciclo_fechado: boolean
          created_at: string
          data_fechamento: string | null
          data_recarga: string
          dias_para_fechar: number | null
          id: string
          investimento: number | null
          lucro: number | null
          mes_referencia: number
          quantidade_creditos: number
          receita: number | null
          user_id: string
          vendas_no_ciclo: number
        }
        ComputedFields: never
        Insert: {
          ano_referencia: number
          ciclo_fechado?: boolean
          created_at?: string
          data_fechamento?: string | null
          data_recarga?: string
          dias_para_fechar?: number | null
          id?: string
          investimento?: number | null
          lucro?: number | null
          mes_referencia: number
          quantidade_creditos?: number
          receita?: number | null
          user_id: string
          vendas_no_ciclo?: number
        }
        Update: {
          ano_referencia?: number
          ciclo_fechado?: boolean
          created_at?: string
          data_fechamento?: string | null
          data_recarga?: string
          dias_para_fechar?: number | null
          id?: string
          investimento?: number | null
          lucro?: number | null
          mes_referencia?: number
          quantidade_creditos?: number
          receita?: number | null
          user_id?: string
          vendas_no_ciclo?: number
        }
        Relationships: []
      }
      xprime_recharges: {
        Row: {
          ano_referencia: number
          ciclo_fechado: boolean
          created_at: string
          data_fechamento: string | null
          data_recarga: string
          dias_para_fechar: number | null
          id: string
          investimento: number
          lucro: number
          mes_referencia: number
          quantidade_creditos: number
          receita: number
          user_id: string
          vendas_no_ciclo: number
        }
        ComputedFields: never
        Insert: {
          ano_referencia: number
          ciclo_fechado?: boolean
          created_at?: string
          data_fechamento?: string | null
          data_recarga?: string
          dias_para_fechar?: number | null
          id?: string
          investimento?: number
          lucro?: number
          mes_referencia: number
          quantidade_creditos?: number
          receita?: number
          user_id: string
          vendas_no_ciclo?: number
        }
        Update: {
          ano_referencia?: number
          ciclo_fechado?: boolean
          created_at?: string
          data_fechamento?: string | null
          data_recarga?: string
          dias_para_fechar?: number | null
          id?: string
          investimento?: number
          lucro?: number
          mes_referencia?: number
          quantidade_creditos?: number
          receita?: number
          user_id?: string
          vendas_no_ciclo?: number
        }
        Relationships: []
      }
      xprime_sales: {
        Row: {
          client_id: string | null
          created_at: string
          event_key: string
          id: string
          origin: string
          quantity: number
          recharge_id: string
          sale_date: string
          unit_profit: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          event_key: string
          id?: string
          origin: string
          quantity?: number
          recharge_id: string
          sale_date?: string
          unit_profit?: number
          user_id: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          event_key?: string
          id?: string
          origin?: string
          quantity?: number
          recharge_id?: string
          sale_date?: string
          unit_profit?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "xprime_sales_recharge_id_fkey"
            columns: ["recharge_id"]
            isOneToOne: false
            referencedRelation: "xprime_recharges"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      xprime_cycle_action: {
        Args: {
          p_action: string
          p_client_id?: string
          p_current?: number
          p_cycle_id?: string
          p_payment_id?: string
          p_total?: number
        }
        Returns: string
      }
    }
    Enums: {
      client_plan: "Basic" | "Standard" | "Premium" | "Ultra"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      client_plan: ["Basic", "Standard", "Premium", "Ultra"],
    },
  },
} as const
