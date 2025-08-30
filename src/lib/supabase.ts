import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Client-side Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    redirectTo: typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined,
  }
})

// Server-side Supabase client with service role key
export const createServiceClient = () => {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
  
  if (!serviceRoleKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable')
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    }
  })
}

// Database types (will be updated when we create the schema)
export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string | null
          subscription_status: string
          subscription_start: string | null
          stripe_customer_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          email?: string | null
          subscription_status?: string
          subscription_start?: string | null
          stripe_customer_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          email?: string | null
          subscription_status?: string
          subscription_start?: string | null
          stripe_customer_id?: string | null
          created_at?: string
        }
      }
      attempts: {
        Row: {
          id: string
          user_id: string | null
          phrase_id: string
          recording_url: string | null
          recording_duration: number | null
          score: any | null
          attempt_date: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          phrase_id: string
          recording_url?: string | null
          recording_duration?: number | null
          score?: any | null
          attempt_date: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          phrase_id?: string
          recording_url?: string | null
          recording_duration?: number | null
          score?: any | null
          attempt_date?: string
          created_at?: string
        }
      }
      anonymous_attempts: {
        Row: {
          id: string
          anonymous_id: string
          fingerprint: string | null
          ip_address: string | null
          attempt_date: string
          created_at: string
        }
        Insert: {
          id?: string
          anonymous_id: string
          fingerprint?: string | null
          ip_address?: string | null
          attempt_date: string
          created_at?: string
        }
        Update: {
          id?: string
          anonymous_id?: string
          fingerprint?: string | null
          ip_address?: string | null
          attempt_date?: string
          created_at?: string
        }
      }
      subscriptions: {
        Row: {
          id: string
          user_id: string
          stripe_subscription_id: string | null
          status: string
          current_period_start: string | null
          current_period_end: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          stripe_subscription_id?: string | null
          status: string
          current_period_start?: string | null
          current_period_end?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          stripe_subscription_id?: string | null
          status?: string
          current_period_start?: string | null
          current_period_end?: string | null
          created_at?: string
        }
      }
    }
  }
}