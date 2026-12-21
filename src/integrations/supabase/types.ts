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
      leagues: {
        Row: {
          active: boolean
          city: string | null
          created_at: string
          id: string
          name: string
          owner_id: string
          short_name: string | null
          slug: string
        }
        Insert: {
          active?: boolean
          city?: string | null
          created_at?: string
          id?: string
          name: string
          owner_id: string
          short_name?: string | null
          slug: string
        }
        Update: {
          active?: boolean
          city?: string | null
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          short_name?: string | null
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "leagues_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_event_corrections: {
        Row: {
          corrected_by: string
          created_at: string
          event_id: string
          id: string
          reason: string
        }
        Insert: {
          corrected_by: string
          created_at?: string
          event_id: string
          id?: string
          reason: string
        }
        Update: {
          corrected_by?: string
          created_at?: string
          event_id?: string
          id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_event_corrections_corrected_by_fkey"
            columns: ["corrected_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_event_corrections_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "match_events"
            referencedColumns: ["id"]
          },
        ]
      }
      match_events: {
        Row: {
          actor_name: string | null
          actor_type: string
          created_at: string
          event_type: string
          id: string
          is_void: boolean
          match_id: string
          period: number | null
          player_id: string | null
          points: number
          recorded_by: string | null
          team_id: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          actor_name?: string | null
          actor_type: string
          created_at?: string
          event_type: string
          id?: string
          is_void?: boolean
          match_id: string
          period?: number | null
          player_id?: string | null
          points?: number
          recorded_by?: string | null
          team_id: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          actor_name?: string | null
          actor_type?: string
          created_at?: string
          event_type?: string
          id?: string
          is_void?: boolean
          match_id?: string
          period?: number | null
          player_id?: string | null
          points?: number
          recorded_by?: string | null
          team_id?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "match_events_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_events_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_events_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_events_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_events_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "match_events_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_events_voided_by_fkey"
            columns: ["voided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_officials: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          duty: string
          id: string
          match_id: string
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          duty?: string
          id?: string
          match_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          duty?: string
          id?: string
          match_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_officials_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_officials_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_officials_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_player_participation: {
        Row: {
          entered_at: string
          id: string
          match_id: string
          player_id: string
          registered_by: string | null
          team_id: string
        }
        Insert: {
          entered_at?: string
          id?: string
          match_id: string
          player_id: string
          registered_by?: string | null
          team_id: string
        }
        Update: {
          entered_at?: string
          id?: string
          match_id?: string
          player_id?: string
          registered_by?: string | null
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_player_participation_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_player_participation_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_player_participation_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_player_participation_registered_by_fkey"
            columns: ["registered_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_player_participation_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "match_player_participation_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      match_reports: {
        Row: {
          file_url: string | null
          generated_at: string
          generated_by: string | null
          id: string
          match_id: string
          report_data: Json
        }
        Insert: {
          file_url?: string | null
          generated_at?: string
          generated_by?: string | null
          id?: string
          match_id: string
          report_data?: Json
        }
        Update: {
          file_url?: string | null
          generated_at?: string
          generated_by?: string | null
          id?: string
          match_id?: string
          report_data?: Json
        }
        Relationships: [
          {
            foreignKeyName: "match_reports_generated_by_fkey"
            columns: ["generated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_reports_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          away_score: number
          away_team_id: string
          court: string
          created_at: string
          created_by: string | null
          finished_at: string | null
          home_score: number
          home_team_id: string
          id: string
          is_friendly: boolean
          league_id: string | null
          match_date: string
          round_number: number | null
          start_time: string
          status: string
          tournament_id: string | null
        }
        Insert: {
          away_score?: number
          away_team_id: string
          court?: string
          created_at?: string
          created_by?: string | null
          finished_at?: string | null
          home_score?: number
          home_team_id: string
          id?: string
          is_friendly?: boolean
          league_id?: string | null
          match_date: string
          round_number?: number | null
          start_time: string
          status?: string
          tournament_id?: string | null
        }
        Update: {
          away_score?: number
          away_team_id?: string
          court?: string
          created_at?: string
          created_by?: string | null
          finished_at?: string | null
          home_score?: number
          home_team_id?: string
          id?: string
          is_friendly?: boolean
          league_id?: string | null
          match_date?: string
          round_number?: number | null
          start_time?: string
          status?: string
          tournament_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "matches_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "matches_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      player_transfers: {
        Row: {
          created_at: string
          effective_at: string
          from_team_id: string | null
          id: string
          notes: string | null
          player_id: string
          registered_by: string | null
          to_team_id: string
        }
        Insert: {
          created_at?: string
          effective_at: string
          from_team_id?: string | null
          id?: string
          notes?: string | null
          player_id: string
          registered_by?: string | null
          to_team_id: string
        }
        Update: {
          created_at?: string
          effective_at?: string
          from_team_id?: string | null
          id?: string
          notes?: string | null
          player_id?: string
          registered_by?: string | null
          to_team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_transfers_from_team_id_fkey"
            columns: ["from_team_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "player_transfers_from_team_id_fkey"
            columns: ["from_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_transfers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "player_transfers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_transfers_registered_by_fkey"
            columns: ["registered_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_transfers_to_team_id_fkey"
            columns: ["to_team_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "player_transfers_to_team_id_fkey"
            columns: ["to_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          active: boolean
          birth_date: string | null
          created_at: string
          friendly_only: boolean
          full_name: string
          id: string
          jersey_number: number
          league_id: string | null
          photo_url: string | null
          team_id: string | null
        }
        Insert: {
          active?: boolean
          birth_date?: string | null
          created_at?: string
          friendly_only?: boolean
          full_name: string
          id?: string
          jersey_number: number
          league_id?: string | null
          photo_url?: string | null
          team_id?: string | null
        }
        Update: {
          active?: boolean
          birth_date?: string | null
          created_at?: string
          friendly_only?: boolean
          full_name?: string
          id?: string
          jersey_number?: number
          league_id?: string | null
          photo_url?: string | null
          team_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "players_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "players_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          created_at: string
          full_name: string
          id: string
          league_id: string | null
          role: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          full_name: string
          id: string
          league_id?: string | null
          role?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          full_name?: string
          id?: string
          league_id?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          active: boolean
          coach_name: string | null
          created_at: string
          id: string
          league_id: string | null
          logo_url: string | null
          name: string
          uniform_color: string | null
        }
        Insert: {
          active?: boolean
          coach_name?: string | null
          created_at?: string
          id?: string
          league_id?: string | null
          logo_url?: string | null
          name: string
          uniform_color?: string | null
        }
        Update: {
          active?: boolean
          coach_name?: string | null
          created_at?: string
          id?: string
          league_id?: string | null
          logo_url?: string | null
          name?: string
          uniform_color?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teams_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_teams: {
        Row: {
          registered_at: string
          team_id: string
          tournament_id: string
        }
        Insert: {
          registered_at?: string
          team_id: string
          tournament_id: string
        }
        Update: {
          registered_at?: string
          team_id?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_teams_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "tournament_teams_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_teams_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          created_at: string
          end_date: string | null
          format: string
          id: string
          league_id: string | null
          name: string
          points_loss: number
          points_win: number
          rules: Json
          start_date: string | null
          status: string
        }
        Insert: {
          created_at?: string
          end_date?: string | null
          format: string
          id?: string
          league_id?: string | null
          name: string
          points_loss?: number
          points_win?: number
          rules?: Json
          start_date?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          format?: string
          id?: string
          league_id?: string | null
          name?: string
          points_loss?: number
          points_win?: number
          rules?: Json
          start_date?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournaments_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      friendly_player_statistics_by_team: {
        Row: {
          free_throws: number | null
          games_lost: number | null
          games_played: number | null
          games_won: number | null
          league_id: string | null
          personal_fouls: number | null
          player_id: string | null
          player_name: string | null
          team_id: string | null
          team_name: string | null
          technical_fouls: number | null
          three_pointers: number | null
          total_points: number | null
          two_pointers: number | null
        }
        Relationships: []
      }
      friendly_team_statistics: {
        Row: {
          games_lost: number | null
          games_played: number | null
          games_won: number | null
          league_id: string | null
          point_difference: number | null
          points_against: number | null
          points_for: number | null
          team_id: string | null
          team_name: string | null
          technical_fouls: number | null
        }
        Relationships: []
      }
      player_statistics_by_team: {
        Row: {
          free_throws: number | null
          games_lost: number | null
          games_played: number | null
          games_won: number | null
          league_id: string | null
          personal_fouls: number | null
          player_id: string | null
          player_name: string | null
          team_id: string | null
          team_name: string | null
          technical_fouls: number | null
          three_pointers: number | null
          total_points: number | null
          tournament_id: string | null
          two_pointers: number | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      team_tournament_standings: {
        Row: {
          classification_points: number | null
          games_lost: number | null
          games_played: number | null
          games_won: number | null
          league_id: string | null
          point_difference: number | null
          points_against: number | null
          points_for: number | null
          team_id: string | null
          team_name: string | null
          technical_fouls: number | null
          tournament_id: string | null
          tournament_name: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tournament_teams_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "player_statistics_by_team"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "tournament_teams_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_teams_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournaments_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      correct_match_event: {
        Args: { p_event_id: string; p_reason: string }
        Returns: string
      }
      finish_match: { Args: { p_match_id: string }; Returns: string }
      is_admin: { Args: never; Returns: boolean }
      is_assigned_official: { Args: { p_match_id: string }; Returns: boolean }
      is_event_corrected: { Args: { p_event_id: string }; Returns: boolean }
      player_belongs_to_team_on_date: {
        Args: { p_match_date: string; p_player_id: string; p_team_id: string }
        Returns: boolean
      }
      record_match_event: {
        Args: {
          p_actor_name?: string
          p_actor_type: string
          p_event_type: string
          p_match_id: string
          p_period?: number
          p_player_id?: string
          p_points?: number
          p_team_id: string
        }
        Returns: string
      }
      register_player_participation: {
        Args: { p_match_id: string; p_player_id: string; p_team_id: string }
        Returns: string
      }
      transfer_player: {
        Args: { p_notes?: string; p_player_id: string; p_to_team_id: string }
        Returns: string
      }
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
