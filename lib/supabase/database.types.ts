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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          details: Json | null
          entity: string | null
          entity_id: string | null
          id: string
        }
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          details?: Json | null
          entity?: string | null
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          details?: Json | null
          entity?: string | null
          entity_id?: string | null
          id?: string
        }
        Relationships: []
      }
      admin_profiles: {
        Row: {
          created_at: string
          display_name: string
          email: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string
          email: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          display_order: number
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      finance_settings: {
        Row: {
          id: boolean
          updated_at: string
          wrap_unit_cost_minor: number
        }
        Insert: {
          id?: boolean
          updated_at?: string
          wrap_unit_cost_minor?: number
        }
        Update: {
          id?: boolean
          updated_at?: string
          wrap_unit_cost_minor?: number
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_price_minor: number
        }
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          unit_price_minor: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit_price_minor?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_recipients: {
        Row: {
          created_at: string
          full_name: string
          grade: string
          id: string
          order_id: string
          order_item_id: string | null
          section: string | null
        }
        Insert: {
          created_at?: string
          full_name: string
          grade: string
          id?: string
          order_id: string
          order_item_id?: string | null
          section?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          grade?: string
          id?: string
          order_id?: string
          order_item_id?: string | null
          section?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_recipients_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_recipients_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          from_status: string | null
          id: string
          kind: string
          note: string | null
          order_id: string
          to_status: string
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          from_status?: string | null
          id?: string
          kind: string
          note?: string | null
          order_id: string
          to_status: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          from_status?: string | null
          id?: string
          kind?: string
          note?: string | null
          order_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          fulfillment_status: string
          gift_wrap: boolean
          id: string
          idempotency_key: string | null
          is_demo: boolean
          message: string | null
          payment_method: string
          payment_status: string
          purchaser_grade: string
          purchaser_name: string
          purchaser_phone: string
          purchaser_section: string | null
          receipt_file_name: string | null
          receipt_file_size: number | null
          receipt_path: string | null
          reference: string
          rejection_reason: string | null
          reveal_purchaser: boolean
          same_recipient: boolean
          submitted_at: string
          subtotal_minor: number
          total_minor: number
          transaction_reference: string | null
          updated_at: string
          wrap_fee_minor: number
        }
        Insert: {
          fulfillment_status?: string
          gift_wrap?: boolean
          id?: string
          idempotency_key?: string | null
          is_demo?: boolean
          message?: string | null
          payment_method: string
          payment_status?: string
          purchaser_grade: string
          purchaser_name: string
          purchaser_phone: string
          purchaser_section?: string | null
          receipt_file_name?: string | null
          receipt_file_size?: number | null
          receipt_path?: string | null
          reference: string
          rejection_reason?: string | null
          reveal_purchaser?: boolean
          same_recipient?: boolean
          submitted_at?: string
          subtotal_minor: number
          total_minor: number
          transaction_reference?: string | null
          updated_at?: string
          wrap_fee_minor?: number
        }
        Update: {
          fulfillment_status?: string
          gift_wrap?: boolean
          id?: string
          idempotency_key?: string | null
          is_demo?: boolean
          message?: string | null
          payment_method?: string
          payment_status?: string
          purchaser_grade?: string
          purchaser_name?: string
          purchaser_phone?: string
          purchaser_section?: string | null
          receipt_file_name?: string | null
          receipt_file_size?: number | null
          receipt_path?: string | null
          reference?: string
          rejection_reason?: string | null
          reveal_purchaser?: boolean
          same_recipient?: boolean
          submitted_at?: string
          subtotal_minor?: number
          total_minor?: number
          transaction_reference?: string | null
          updated_at?: string
          wrap_fee_minor?: number
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          account_holder: string
          account_number: string
          configured: boolean
          enabled: boolean
          instructions: string
          method: string
          updated_at: string
        }
        Insert: {
          account_holder?: string
          account_number?: string
          configured?: boolean
          enabled?: boolean
          instructions?: string
          method: string
          updated_at?: string
        }
        Update: {
          account_holder?: string
          account_number?: string
          configured?: boolean
          enabled?: boolean
          instructions?: string
          method?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_verifications: {
        Row: {
          acted_at: string
          acted_by: string | null
          action: string
          id: string
          order_id: string
          reason: string | null
        }
        Insert: {
          acted_at?: string
          acted_by?: string | null
          action: string
          id?: string
          order_id: string
          reason?: string | null
        }
        Update: {
          acted_at?: string
          acted_by?: string | null
          action?: string
          id?: string
          order_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_verifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt: string | null
          created_at: string
          display_order: number
          id: string
          is_primary: boolean
          product_id: string
          storage_path: string
        }
        Insert: {
          alt?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_primary?: boolean
          product_id: string
          storage_path: string
        }
        Update: {
          alt?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_primary?: boolean
          product_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          archived_at: string | null
          available: boolean
          category_id: string
          cost_minor: number | null
          created_at: string
          description: string
          display_order: number
          id: string
          is_demo: boolean
          name: string
          price_minor: number
          published: boolean
          slug: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          available?: boolean
          category_id: string
          cost_minor?: number | null
          created_at?: string
          description: string
          display_order?: number
          id?: string
          is_demo?: boolean
          name: string
          price_minor: number
          published?: boolean
          slug: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          available?: boolean
          category_id?: string
          cost_minor?: number | null
          created_at?: string
          description?: string
          display_order?: number
          id?: string
          is_demo?: boolean
          name?: string
          price_minor?: number
          published?: boolean
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          id: boolean
          ordering_open: boolean
          site_note: string
          updated_at: string
          wrap_enabled: boolean
          wrap_fee_minor: number
        }
        Insert: {
          id?: boolean
          ordering_open?: boolean
          site_note?: string
          updated_at?: string
          wrap_enabled?: boolean
          wrap_fee_minor?: number
        }
        Update: {
          id?: boolean
          ordering_open?: boolean
          site_note?: string
          updated_at?: string
          wrap_enabled?: boolean
          wrap_fee_minor?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_approve_payment: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      admin_reject_payment: {
        Args: { p_order_id: string; p_reason?: string }
        Returns: undefined
      }
      admin_set_fulfillment: {
        Args: { p_order_id: string; p_status: string }
        Returns: undefined
      }
      admin_delete_product: { Args: { p_product_id: string }; Returns: Json }
      create_order: { Args: { payload: Json }; Returns: Json }
      gen_order_reference: { Args: Record<PropertyKey, never>; Returns: string }
      get_storefront_product: { Args: { p_id: string }; Returns: Json }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_orphan_receipts: {
        Args: { p_older_than_hours?: number }
        Returns: string[]
      }
      purge_demo_data: { Args: Record<PropertyKey, never>; Returns: Json }
      storefront_products: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
