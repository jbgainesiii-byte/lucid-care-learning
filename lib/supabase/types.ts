// Hand-rolled Database type matching supabase/migrations/0001_initial_schema.sql.
// Replace with auto-generated output once Docker is available:
//   pnpm dlx supabase gen types typescript --linked > lib/supabase/types.ts
//
// Keep in sync with the migration. Any schema change needs a parallel edit here
// (or just regenerate once Docker is set up).

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      topics: {
        Row: {
          id: string
          slug: string
          name: string
          description: string
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          slug: string
          name: string
          description: string
          sort_order: number
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['topics']['Insert']>
        Relationships: []
      }
      questions: {
        Row: {
          id: string
          content_id: string
          topic_id: string
          question_text: string
          options: Json
          correct_index: number
          explanation: string
          difficulty: Database['public']['Enums']['difficulty']
          scenario_context: string | null
          skill_paths: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          content_id: string
          topic_id: string
          question_text: string
          options: Json
          correct_index: number
          explanation: string
          difficulty?: Database['public']['Enums']['difficulty']
          scenario_context?: string | null
          skill_paths?: string[]
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['questions']['Insert']>
        Relationships: [
          { foreignKeyName: 'questions_topic_id_fkey'; columns: ['topic_id']; referencedRelation: 'topics'; referencedColumns: ['id'] }
        ]
      }
      scenarios: {
        Row: {
          id: string
          content_id: string
          topic_id: string
          title: string
          opening_setup: string
          difficulty: Database['public']['Enums']['difficulty']
          body: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          content_id: string
          topic_id: string
          title: string
          opening_setup: string
          difficulty?: Database['public']['Enums']['difficulty']
          body: Json
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['scenarios']['Insert']>
        Relationships: [
          { foreignKeyName: 'scenarios_topic_id_fkey'; columns: ['topic_id']; referencedRelation: 'topics'; referencedColumns: ['id'] }
        ]
      }
      agents: {
        Row: {
          id: string
          auth_user_id: string | null
          email: string
          full_name: string
          role: Database['public']['Enums']['agent_role']
          shift_team: string | null
          hire_date: string | null
          manager_id: string | null
          onboarding_status: Database['public']['Enums']['onboarding_status']
          graduated_at: string | null
          deactivated_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          auth_user_id?: string | null
          email: string
          full_name: string
          role?: Database['public']['Enums']['agent_role']
          shift_team?: string | null
          hire_date?: string | null
          manager_id?: string | null
          onboarding_status?: Database['public']['Enums']['onboarding_status']
          graduated_at?: string | null
          deactivated_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['agents']['Insert']>
        Relationships: [
          { foreignKeyName: 'agents_manager_id_fkey'; columns: ['manager_id']; referencedRelation: 'agents'; referencedColumns: ['id'] }
        ]
      }
      responses: {
        Row: {
          id: string
          agent_id: string
          question_id: string
          selected_index: number
          is_correct: boolean
          response_time_ms: number
          ease_factor: number
          interval_days: number
          repetitions: number
          next_review_at: string
          answered_at: string
        }
        Insert: {
          id?: string
          agent_id: string
          question_id: string
          selected_index: number
          is_correct: boolean
          response_time_ms: number
          ease_factor?: number
          interval_days?: number
          repetitions?: number
          next_review_at: string
          answered_at?: string
        }
        Update: Partial<Database['public']['Tables']['responses']['Insert']>
        Relationships: [
          { foreignKeyName: 'responses_agent_id_fkey'; columns: ['agent_id']; referencedRelation: 'agents'; referencedColumns: ['id'] },
          { foreignKeyName: 'responses_question_id_fkey'; columns: ['question_id']; referencedRelation: 'questions'; referencedColumns: ['id'] }
        ]
      }
      scenario_completions: {
        Row: {
          id: string
          agent_id: string
          scenario_id: string
          path_taken: Json
          final_outcome: Database['public']['Enums']['scenario_outcome']
          score: number | null
          completed_at: string
          manager_reviewed_at: string | null
          manager_notes: string | null
          is_exemplar: boolean
          is_supervised: boolean
        }
        Insert: {
          id?: string
          agent_id: string
          scenario_id: string
          path_taken: Json
          final_outcome: Database['public']['Enums']['scenario_outcome']
          score?: number | null
          completed_at?: string
          manager_reviewed_at?: string | null
          manager_notes?: string | null
          is_exemplar?: boolean
          is_supervised?: boolean
        }
        Update: Partial<Database['public']['Tables']['scenario_completions']['Insert']>
        Relationships: [
          { foreignKeyName: 'scenario_completions_agent_id_fkey'; columns: ['agent_id']; referencedRelation: 'agents'; referencedColumns: ['id'] },
          { foreignKeyName: 'scenario_completions_scenario_id_fkey'; columns: ['scenario_id']; referencedRelation: 'scenarios'; referencedColumns: ['id'] }
        ]
      }
      mastery: {
        Row: {
          id: string
          agent_id: string
          topic_id: string
          mastery_band: number
          accuracy_30d: number | null
          last_practiced_at: string | null
          items_seen: number
          updated_at: string
        }
        Insert: {
          id?: string
          agent_id: string
          topic_id: string
          mastery_band?: number
          accuracy_30d?: number | null
          last_practiced_at?: string | null
          items_seen?: number
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['mastery']['Insert']>
        Relationships: [
          { foreignKeyName: 'mastery_agent_id_fkey'; columns: ['agent_id']; referencedRelation: 'agents'; referencedColumns: ['id'] },
          { foreignKeyName: 'mastery_topic_id_fkey'; columns: ['topic_id']; referencedRelation: 'topics'; referencedColumns: ['id'] }
        ]
      }
      sessions: {
        Row: {
          id: string
          agent_id: string
          session_type: Database['public']['Enums']['session_type']
          started_at: string
          ended_at: string | null
          questions_answered: number
          score: number | null
        }
        Insert: {
          id?: string
          agent_id: string
          session_type: Database['public']['Enums']['session_type']
          started_at?: string
          ended_at?: string | null
          questions_answered?: number
          score?: number | null
        }
        Update: Partial<Database['public']['Tables']['sessions']['Insert']>
        Relationships: [
          { foreignKeyName: 'sessions_agent_id_fkey'; columns: ['agent_id']; referencedRelation: 'agents'; referencedColumns: ['id'] }
        ]
      }
      manager_notes: {
        Row: {
          id: string
          manager_id: string
          agent_id: string
          scenario_completion_id: string | null
          session_id: string | null
          note_text: string
          created_at: string
        }
        Insert: {
          id?: string
          manager_id: string
          agent_id: string
          scenario_completion_id?: string | null
          session_id?: string | null
          note_text: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['manager_notes']['Insert']>
        Relationships: [
          { foreignKeyName: 'manager_notes_manager_id_fkey'; columns: ['manager_id']; referencedRelation: 'agents'; referencedColumns: ['id'] },
          { foreignKeyName: 'manager_notes_agent_id_fkey'; columns: ['agent_id']; referencedRelation: 'agents'; referencedColumns: ['id'] }
        ]
      }
    }
    Views: {}
    Enums: {
      difficulty: 'foundation' | 'standard' | 'advanced'
      agent_role: 'agent' | 'manager'
      onboarding_status:
        | 'pending_first_login'
        | 'diagnostic'
        | 'foundation'
        | 'scenarios'
        | 'graduating'
        | 'graduated'
      scenario_outcome: 'resolution' | 'escalation' | 'churn'
      session_type: 'daily_mission' | 'practice' | 'onboarding' | 'scenario'
    }
    Functions: {
      current_agent_id: { Args: Record<string, never>; Returns: string }
    }
    CompositeTypes: {}
  }
}
