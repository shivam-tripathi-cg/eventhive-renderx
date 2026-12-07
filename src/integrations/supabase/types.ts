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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          created_at: string
          description: string
          event_id: string | null
          id: string
          pass_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          event_id?: string | null
          id?: string
          pass_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          event_id?: string | null
          id?: string
          pass_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_settings: {
        Row: {
          id: number
          passcode_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          passcode_hash: string
          updated_at?: string
        }
        Update: {
          id?: number
          passcode_hash?: string
          updated_at?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          checked_in_at: string | null
          created_at: string
          event_id: string
          holder_course: string | null
          holder_email: string | null
          holder_name: string
          holder_phone: string | null
          holder_roll: string | null
          id: string
          is_checked_in: boolean
          pass: NonNullable<Json>
          pass_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string | null
          created_at?: string
          event_id: string
          holder_course?: string | null
          holder_email?: string | null
          holder_name?: string
          holder_phone?: string | null
          holder_roll?: string | null
          id?: string
          is_checked_in?: boolean
          pass: NonNullable<Json>
          pass_id: string
          user_id: string
        }
        Update: {
          checked_in_at?: string | null
          created_at?: string
          event_id?: string
          holder_course?: string | null
          holder_email?: string | null
          holder_name?: string
          holder_phone?: string | null
          holder_roll?: string | null
          id?: string
          is_checked_in?: boolean
          pass?: NonNullable<Json>
          pass_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          capacity: number
          created_at: string
          data: NonNullable<Json>
          id: string
          is_free: boolean
          sort_order: number
          status: string
          ticket_price: number
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          created_at?: string
          data: NonNullable<Json>
          id: string
          is_free?: boolean
          sort_order?: number
          status?: string
          ticket_price?: number
        }
        Update: {
          capacity?: number
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          is_free?: boolean
          sort_order?: number
          status?: string
          ticket_price?: number
        }
        Relationships: []
      }
      feedback: {
        Row: {
          category: string
          created_at: string
          event_id: string | null
          event_title: string | null
          id: string
          message: string
          rating: number
          student_name: string | null
          student_roll: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          event_id?: string | null
          event_title?: string | null
          id?: string
          message: string
          rating: number
          student_name?: string | null
          student_roll?: string | null
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          event_id?: string | null
          event_title?: string | null
          id?: string
          message?: string
          rating?: number
          student_name?: string | null
          student_roll?: string | null
          user_id?: string
        }
        Relationships: []
      }
      phone_otps: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          phone: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          phone: string
          user_id: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          phone?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: string
          age: number | null
          avatar: string | null
          course: string | null
          created_at: string
          department: string | null
          email: string | null
          full_name: string
          gender: string | null
          id: string
          phone: string | null
          phone_verified: boolean
          roll_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_type?: string
          age?: number | null
          avatar?: string | null
          course?: string | null
          created_at?: string
          department?: string | null
          email?: string | null
          full_name?: string
          gender?: string | null
          id: string
          phone?: string | null
          phone_verified?: boolean
          roll_number?: string | null
          updated_at?: string
        }
        Update: {
          account_type?: string
          age?: number | null
          avatar?: string | null
          course?: string | null
          created_at?: string
          department?: string | null
          email?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          phone?: string | null
          phone_verified?: boolean
          roll_number?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wishlist: {
        Row: {
          created_at: string
          event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_type: string
          age: number
          bookings_count: number
          course: string
          created_at: string
          department: string
          email: string
          email_confirmed: boolean
          full_name: string
          gender: string
          id: string
          is_admin: boolean
          last_sign_in_at: string
          phone: string
          roll_number: string
          wishlist_count: number
        }[]
      }
      book_event: {
        Args: { _event_id: string; _seat_zone?: string }
        Returns: {
          checked_in_at: string | null
          created_at: string
          event_id: string
          holder_course: string | null
          holder_email: string | null
          holder_name: string
          holder_phone: string | null
          holder_roll: string | null
          id: string
          is_checked_in: boolean
          pass: NonNullable<Json>
          pass_id: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      change_admin_passcode: {
        Args: { _current: string; _new: string }
        Returns: boolean
      }
      claim_admin: { Args: { _passcode: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_verified: { Args: { _uid: string }; Returns: boolean }
      verify_pass: {
        Args: { _pass_id: string }
        Returns: {
          event_title: string
          holder_name: string
          is_checked_in: boolean
          pass_id: string
          valid: boolean
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
