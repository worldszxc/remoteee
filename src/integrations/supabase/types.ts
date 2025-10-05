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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      abilities: {
        Row: {
          character_id: string
          created_at: string
          description: string
          id: string
          image_url: string | null
          name: string
        }
        Insert: {
          character_id: string
          created_at?: string
          description: string
          id?: string
          image_url?: string | null
          name: string
        }
        Update: {
          character_id?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "abilities_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          setting_key: string
          setting_value: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key: string
          setting_value: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json
          updated_at?: string
        }
        Relationships: []
      }
      character_iterations: {
        Row: {
          character_id: string
          created_at: string
          data: Json
          id: string
          label: string
          updated_at: string
        }
        Insert: {
          character_id: string
          created_at?: string
          data: Json
          id?: string
          label: string
          updated_at?: string
        }
        Update: {
          character_id?: string
          created_at?: string
          data?: Json
          id?: string
          label?: string
          updated_at?: string
        }
        Relationships: []
      }
      character_locations: {
        Row: {
          arrival_date: string | null
          character_id: string
          created_at: string
          id: string
          location_details: string | null
          planet_id: string
          updated_at: string
        }
        Insert: {
          arrival_date?: string | null
          character_id: string
          created_at?: string
          id?: string
          location_details?: string | null
          planet_id: string
          updated_at?: string
        }
        Update: {
          arrival_date?: string | null
          character_id?: string
          created_at?: string
          id?: string
          location_details?: string | null
          planet_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "character_locations_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: true
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_locations_planet_id_fkey"
            columns: ["planet_id"]
            isOneToOne: false
            referencedRelation: "planets"
            referencedColumns: ["id"]
          },
        ]
      }
      characters: {
        Row: {
          abilities_image_url: string | null
          admin_notes: string | null
          alignment: string
          appearance: string | null
          approved: boolean | null
          backstory: string | null
          character_image_url: string | null
          created_at: string
          creator: string
          current_location: string | null
          discord_role_id: string | null
          discord_thread_id: string | null
          extra_notes: string | null
          hybrid_race_1: string | null
          hybrid_race_2: string | null
          id: string
          is_canon: boolean | null
          name: string
          personality: string | null
          power_level: number
          race: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          abilities_image_url?: string | null
          admin_notes?: string | null
          alignment: string
          appearance?: string | null
          approved?: boolean | null
          backstory?: string | null
          character_image_url?: string | null
          created_at?: string
          creator: string
          current_location?: string | null
          discord_role_id?: string | null
          discord_thread_id?: string | null
          extra_notes?: string | null
          hybrid_race_1?: string | null
          hybrid_race_2?: string | null
          id?: string
          is_canon?: boolean | null
          name: string
          personality?: string | null
          power_level?: number
          race: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          abilities_image_url?: string | null
          admin_notes?: string | null
          alignment?: string
          appearance?: string | null
          approved?: boolean | null
          backstory?: string | null
          character_image_url?: string | null
          created_at?: string
          creator?: string
          current_location?: string | null
          discord_role_id?: string | null
          discord_thread_id?: string | null
          extra_notes?: string | null
          hybrid_race_1?: string | null
          hybrid_race_2?: string | null
          id?: string
          is_canon?: boolean | null
          name?: string
          personality?: string | null
          power_level?: number
          race?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      eras: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          name: string
          video_url: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          name: string
          video_url: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          name?: string
          video_url?: string
        }
        Relationships: []
      }
      planets: {
        Row: {
          climate: string | null
          created_at: string
          description: string | null
          dominant_species: string | null
          gravity: number | null
          id: string
          image_url: string | null
          mortal_level: number | null
          name: string
          notable_features: string[] | null
          population: number | null
          universe: number | null
          updated_at: string
        }
        Insert: {
          climate?: string | null
          created_at?: string
          description?: string | null
          dominant_species?: string | null
          gravity?: number | null
          id?: string
          image_url?: string | null
          mortal_level?: number | null
          name: string
          notable_features?: string[] | null
          population?: number | null
          universe?: number | null
          updated_at?: string
        }
        Update: {
          climate?: string | null
          created_at?: string
          description?: string | null
          dominant_species?: string | null
          gravity?: number | null
          id?: string
          image_url?: string | null
          mortal_level?: number | null
          name?: string
          notable_features?: string[] | null
          population?: number | null
          universe?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          id: string
          last_era_viewed: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          last_era_viewed?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          last_era_viewed?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_last_era_viewed_fkey"
            columns: ["last_era_viewed"]
            isOneToOne: false
            referencedRelation: "eras"
            referencedColumns: ["id"]
          },
        ]
      }
      techniques: {
        Row: {
          character_id: string
          created_at: string
          description: string
          id: string
          image_url: string | null
          name: string
          type: string
        }
        Insert: {
          character_id: string
          created_at?: string
          description: string
          id?: string
          image_url?: string | null
          name: string
          type: string
        }
        Update: {
          character_id?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          name?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "techniques_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      timeline_arc_characters: {
        Row: {
          arc_id: string
          character_id: string
          created_at: string
          id: string
          role: string | null
        }
        Insert: {
          arc_id: string
          character_id: string
          created_at?: string
          id?: string
          role?: string | null
        }
        Update: {
          arc_id?: string
          character_id?: string
          created_at?: string
          id?: string
          role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "timeline_arc_characters_arc_id_fkey"
            columns: ["arc_id"]
            isOneToOne: false
            referencedRelation: "timeline_arcs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timeline_arc_characters_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      timeline_arc_logs: {
        Row: {
          arc_id: string
          character_id: string
          content: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          arc_id: string
          character_id: string
          content: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          arc_id?: string
          character_id?: string
          content?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      timeline_arcs: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          end_date: string | null
          id: string
          image_url: string | null
          is_current_arc: boolean | null
          key_events: string[] | null
          outcome: string | null
          period: string
          power_levels_achieved: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["arc_status"] | null
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          end_date?: string | null
          id?: string
          image_url?: string | null
          is_current_arc?: boolean | null
          key_events?: string[] | null
          outcome?: string | null
          period: string
          power_levels_achieved?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["arc_status"] | null
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          end_date?: string | null
          id?: string
          image_url?: string | null
          is_current_arc?: boolean | null
          key_events?: string[] | null
          outcome?: string | null
          period?: string
          power_levels_achieved?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["arc_status"] | null
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      arc_status: "upcoming" | "ongoing" | "completed"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "moderator", "user"],
      arc_status: ["upcoming", "ongoing", "completed"],
    },
  },
} as const
