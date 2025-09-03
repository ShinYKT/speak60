import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key'

// Admin client with service role key for server-side operations
export const supabaseAdmin = supabaseUrl === 'https://placeholder.supabase.co' 
  ? null // Don't create client if not configured
  : createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

// Admin user configuration
export const ADMIN_USERS = [
  'admin@speak60.app',
  // Add more admin emails here
]

export const isAdminUser = (email: string): boolean => {
  return ADMIN_USERS.includes(email.toLowerCase())
}

// Admin authentication check
export const verifyAdminAuth = async (email: string) => {
  if (!isAdminUser(email)) {
    throw new Error('Unauthorized: Admin access required')
  }
  return true
}

// Helper to check if Supabase is configured
export const isSupabaseConfigured = (): boolean => {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && 
           process.env.SUPABASE_SERVICE_ROLE_KEY &&
           process.env.NEXT_PUBLIC_SUPABASE_URL !== 'https://placeholder.supabase.co')
}