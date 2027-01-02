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
      catalog_import_batches: {
        Row: {
          batch_key: string
          finished_at: string
          inserted_rows: number
          section: string
          source_rows: number
        }
        ComputedFields: never
        Insert: {
          batch_key: string
          finished_at?: string
          inserted_rows?: number
          section: string
          source_rows?: number
        }
        Update: {
          batch_key?: string
          finished_at?: string
          inserted_rows?: number
          section?: string
          source_rows?: number
        }
        Relationships: []
      }
      catalog_summaries: {
        Row: {
          data: NonNullable<Json>
          key: string
          section: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          key: string
          section: string
          updated_at?: string
        }
        Update: {
          data?: NonNullable<Json>
          key?: string
          section?: string
          updated_at?: string
        }
        Relationships: []
      }
      freshflix_titles: {
        Row: {
          collection: string
          data: NonNullable<Json>
          genres: string[]
          href: string | null
          slug: string | null
          sort_index: number
          thumbnail: string | null
          title: string
          tmdb_id: number | null
          vj: string | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          collection: string
          data: NonNullable<Json>
          genres?: string[]
          href?: string | null
          slug?: string | null
          sort_index: number
          thumbnail?: string | null
          title?: string
          tmdb_id?: number | null
          vj?: string | null
          year?: number | null
        }
        Update: {
          collection?: string
          data?: NonNullable<Json>
          genres?: string[]
          href?: string | null
          slug?: string | null
          sort_index?: number
          thumbnail?: string | null
          title?: string
          tmdb_id?: number | null
          vj?: string | null
          year?: number | null
        }
        Relationships: []
      }
      games: {
        Row: {
          category: string | null
          data: NonNullable<Json>
          provider: string | null
          slug: string
          tags: string[]
          thumbnail: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          data: NonNullable<Json>
          provider?: string | null
          slug: string
          tags?: string[]
          thumbnail?: string | null
          title?: string
        }
        Update: {
          category?: string | null
          data?: NonNullable<Json>
          provider?: string | null
          slug?: string
          tags?: string[]
          thumbnail?: string | null
          title?: string
        }
        Relationships: []
      }
      job_employers: {
        Row: {
          job_count: number
          name: string
        }
        ComputedFields: never
        Insert: {
          job_count?: number
          name: string
        }
        Update: {
          job_count?: number
          name?: string
        }
        Relationships: []
      }
      jobs: {
        Row: {
          categories: string[]
          closing_date: string | null
          data: NonNullable<Json>
          duty_station: string | null
          id: number
          open_status: string | null
          organization: string | null
          published_at: string | null
          source: string
          source_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[]
          closing_date?: string | null
          data: NonNullable<Json>
          duty_station?: string | null
          id: number
          open_status?: string | null
          organization?: string | null
          published_at?: string | null
          source?: string
          source_id?: string | null
          title?: string
        }
        Update: {
          categories?: string[]
          closing_date?: string | null
          data?: NonNullable<Json>
          duty_station?: string | null
          id?: number
          open_status?: string | null
          organization?: string | null
          published_at?: string | null
          source?: string
          source_id?: string | null
          title?: string
        }
        Relationships: []
      }
      library_documents: {
        Row: {
          class_name: string | null
          data: NonNullable<Json>
          description: string | null
          paths: string[]
          pdf_url: string | null
          price: string | null
          resource_type: string | null
          sort_index: number
          source_file: string
          source_set: string
          subject: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          class_name?: string | null
          data: NonNullable<Json>
          description?: string | null
          paths?: string[]
          pdf_url?: string | null
          price?: string | null
          resource_type?: string | null
          sort_index: number
          source_file: string
          source_set: string
          subject?: string | null
          title?: string
        }
        Update: {
          class_name?: string | null
          data?: NonNullable<Json>
          description?: string | null
          paths?: string[]
          pdf_url?: string | null
          price?: string | null
          resource_type?: string | null
          sort_index?: number
          source_file?: string
          source_set?: string
          subject?: string | null
          title?: string
        }
        Relationships: []
      }
      library_legacy_fragments: {
        Row: {
          html: string
          id: string
        }
        ComputedFields: never
        Insert: {
          html: string
          id: string
        }
        Update: {
          html?: string
          id?: string
        }
        Relationships: []
      }
      library_legacy_pages: {
        Row: {
          data: NonNullable<Json>
          description: string | null
          family: string | null
          item_count: number | null
          mode: string | null
          path: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          description?: string | null
          family?: string | null
          item_count?: number | null
          mode?: string | null
          path: string
          title?: string | null
        }
        Update: {
          data?: NonNullable<Json>
          description?: string | null
          family?: string | null
          item_count?: number | null
          mode?: string | null
          path?: string
          title?: string | null
        }
        Relationships: []
      }
      music_artists: {
        Row: {
          data: NonNullable<Json>
          id: string
          image_url: string | null
          name: string
          slug: string | null
          source: string
          track_count: number
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          id: string
          image_url?: string | null
          name?: string
          slug?: string | null
          source?: string
          track_count?: number
        }
        Update: {
          data?: NonNullable<Json>
          id?: string
          image_url?: string | null
          name?: string
          slug?: string | null
          source?: string
          track_count?: number
        }
        Relationships: []
      }
      music_collections: {
        Row: {
          id: string
          source: string
          title: string
          track_count: number
          tracks: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id: string
          source: string
          title?: string
          track_count?: number
          tracks: NonNullable<Json>
        }
        Update: {
          id?: string
          source?: string
          title?: string
          track_count?: number
          tracks?: NonNullable<Json>
        }
        Relationships: []
      }
      music_tracks: {
        Row: {
          artist_id: string
          audio_url: string | null
          cover: string | null
          data: NonNullable<Json>
          song_id: string | null
          sort_index: number
          title: string
        }
        ComputedFields: never
        Insert: {
          artist_id: string
          audio_url?: string | null
          cover?: string | null
          data: NonNullable<Json>
          song_id?: string | null
          sort_index: number
          title?: string
        }
        Update: {
          artist_id?: string
          audio_url?: string | null
          cover?: string | null
          data?: NonNullable<Json>
          song_id?: string | null
          sort_index?: number
          title?: string
        }
        Relationships: []
      }
      reelplexi_imports: {
        Row: {
          attempts: number
          imported: number
          kind: string
          last_error: string
          locked_until: string | null
          next_page: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          imported?: number
          kind: string
          last_error?: string
          locked_until?: string | null
          next_page?: number
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          imported?: number
          kind?: string
          last_error?: string
          locked_until?: string | null
          next_page?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      reelplexi_titles: {
        Row: {
          description: string
          genres: string[]
          id: number
          kind: string
          language: string
          minutes: number | null
          poster_url: string
          provider_id: string
          synced_at: string
          title: string
          tmdb_id: string | null
          visible: boolean
          vj: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          description?: string
          genres?: string[]
          id?: never
          kind: string
          language?: string
          minutes?: number | null
          poster_url?: string
          provider_id: string
          synced_at?: string
          title: string
          tmdb_id?: string | null
          visible?: boolean
          vj?: string
          year?: number | null
        }
        Update: {
          description?: string
          genres?: string[]
          id?: never
          kind?: string
          language?: string
          minutes?: number | null
          poster_url?: string
          provider_id?: string
          synced_at?: string
          title?: string
          tmdb_id?: string | null
          visible?: boolean
          vj?: string
          year?: number | null
        }
        Relationships: []
      }
      shop_items: {
        Row: {
          author: string | null
          category_id: string | null
          class_ids: string[]
          currency: string | null
          data: NonNullable<Json>
          departments: string[]
          id: string
          legacy: boolean
          price: number | null
          price_status: string | null
          sellers: string[]
          slug: string | null
          stock_status: string | null
          subject: string | null
          thumbnail: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          category_id?: string | null
          class_ids?: string[]
          currency?: string | null
          data: NonNullable<Json>
          departments?: string[]
          id: string
          legacy?: boolean
          price?: number | null
          price_status?: string | null
          sellers?: string[]
          slug?: string | null
          stock_status?: string | null
          subject?: string | null
          thumbnail?: string | null
          title?: string
        }
        Update: {
          author?: string | null
          category_id?: string | null
          class_ids?: string[]
          currency?: string | null
          data?: NonNullable<Json>
          departments?: string[]
          id?: string
          legacy?: boolean
          price?: number | null
          price_status?: string | null
          sellers?: string[]
          slug?: string | null
          stock_status?: string | null
          subject?: string | null
          thumbnail?: string | null
          title?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
