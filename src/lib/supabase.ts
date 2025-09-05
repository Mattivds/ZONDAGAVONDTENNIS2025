import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env file.')
}

// Validate URL format
try {
  new URL(supabaseUrl)
} catch (error) {
  throw new Error(`Invalid Supabase URL format: ${supabaseUrl}. Please check your VITE_SUPABASE_URL in .env file.`)
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  },
  auth: {
    persistSession: false
  },
  global: {
    headers: {
      'X-Client-Info': 'tennis-club-realtime-v2'
    }
  }
})

export type Database = {
  public: {
    Tables: {
      player_availability: {
        Row: {
          id: string
          player_name: string
          week: number
          time_slot_17_30: boolean
          time_slot_18_30: boolean
          time_slot_19_30: boolean
          time_slot_20_30: boolean
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          player_name: string
          week: number
          time_slot_17_30?: boolean
          time_slot_18_30?: boolean
          time_slot_19_30?: boolean
          time_slot_20_30?: boolean
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          player_name?: string
          week?: number
          time_slot_17_30?: boolean
          time_slot_18_30?: boolean
          time_slot_19_30?: boolean
          time_slot_20_30?: boolean
          created_at?: string | null
          updated_at?: string | null
        }
      }
      match_assignments: {
        Row: {
          id: string
          week: number
          time_slot: string
          court_number: number
          player1_name: string | null
          player2_name: string | null
          player3_name: string | null
          player4_name: string | null
          is_doubles: boolean | null
          reserved_by_name: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          week: number
          time_slot: string
          court_number: number
          player1_name?: string | null
          player2_name?: string | null
          player3_name?: string | null
          player4_name?: string | null
          is_doubles?: boolean | null
          reserved_by_name?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          week?: number
          time_slot?: string
          court_number?: number
          player1_name?: string | null
          player2_name?: string | null
          player3_name?: string | null
          player4_name?: string | null
          is_doubles?: boolean | null
          reserved_by_name?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
    }
  }
}