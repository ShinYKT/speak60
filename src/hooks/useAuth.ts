'use client'

import { useState, useEffect } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

interface AuthState {
  user: User | null
  session: Session | null
  isLoading: boolean
  isAuthenticated: boolean
}

interface AuthActions {
  signInWithEmail: (email: string) => Promise<{ error?: string }>
  signOut: () => Promise<{ error?: string }>
  refreshSession: () => Promise<void>
}

export function useAuth(): AuthState & AuthActions {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Initialize auth state
  useEffect(() => {
    let isMounted = true

    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        
        if (isMounted) {
          setSession(session)
          setUser(session?.user ?? null)
          setIsLoading(false)
        }
      } catch (error) {
        console.error('Error initializing auth:', error)
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    initializeAuth()

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', event, session?.user?.id)
        
        if (isMounted) {
          setSession(session)
          setUser(session?.user ?? null)
          setIsLoading(false)

          // Handle user data migration when user signs in
          if (event === 'SIGNED_IN' && session?.user) {
            await handleUserSignIn(session.user)
          }
        }
      }
    )

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  const handleUserSignIn = async (user: User) => {
    try {
      // Create or update user record in database
      const { error } = await supabase
        .from('users')
        .upsert({
          id: user.id,
          email: user.email?.toLowerCase(),
          last_login_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'id'
        })

      if (error) {
        console.error('Error updating user record:', error)
      }

      // Check for anonymous user data migration
      const anonymousId = localStorage.getItem('speak60_anonymous_id')
      if (anonymousId) {
        await migrateAnonymousData(anonymousId, user.id)
      }
    } catch (error) {
      console.error('Error in handleUserSignIn:', error)
    }
  }

  const migrateAnonymousData = async (anonymousId: string, userId: string) => {
    try {
      // Link anonymous ID to user account
      await supabase
        .from('users')
        .update({ anonymous_id: anonymousId })
        .eq('id', userId)

      // Migrate anonymous attempts to authenticated user attempts
      await supabase
        .from('attempts')
        .update({ user_id: userId })
        .eq('anonymous_id', anonymousId)
        .is('user_id', null)

      // Migrate audio files
      await supabase
        .from('audio_files')
        .update({ user_id: userId })
        .eq('anonymous_id', anonymousId)
        .is('user_id', null)

      console.log('Anonymous data migration completed')
    } catch (error) {
      console.error('Error migrating anonymous data:', error)
    }
  }

  const signInWithEmail = async (email: string): Promise<{ error?: string }> => {
    try {
      setIsLoading(true)
      
      const { error } = await supabase.auth.signInWithOtp({
        email: email.toLowerCase(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (error) {
        console.error('Sign in error:', error)
        return { error: error.message }
      }

      return {}
    } catch (error) {
      console.error('Sign in error:', error)
      return { error: 'ログイン処理中にエラーが発生しました' }
    } finally {
      setIsLoading(false)
    }
  }

  const signOut = async (): Promise<{ error?: string }> => {
    try {
      setIsLoading(true)
      
      const { error } = await supabase.auth.signOut()
      
      if (error) {
        console.error('Sign out error:', error)
        return { error: error.message }
      }

      // Clear any cached data
      setUser(null)
      setSession(null)
      
      return {}
    } catch (error) {
      console.error('Sign out error:', error)
      return { error: 'ログアウト処理中にエラーが発生しました' }
    } finally {
      setIsLoading(false)
    }
  }

  const refreshSession = async (): Promise<void> => {
    try {
      const { data: { session } } = await supabase.auth.refreshSession()
      setSession(session)
      setUser(session?.user ?? null)
    } catch (error) {
      console.error('Session refresh error:', error)
    }
  }

  return {
    user,
    session,
    isLoading,
    isAuthenticated: !!user,
    signInWithEmail,
    signOut,
    refreshSession,
  }
}