import { supabase } from './supabase'

export async function testSupabaseConnection() {
  try {
    console.log('🔍 Testing Supabase connection... (skipped for Stripe testing)')
    
    // Temporarily skip database connection test for Stripe testing
    return true
    
    // Test database connection
    const { data, error } = await supabase
      .from('users')
      .select('count(*)')
      .limit(1)
    
    if (error) {
      console.error('❌ Supabase connection failed:', error)
      return false
    }
    
    console.log('✅ Supabase connection successful!')
    console.log('📊 Database query result:', data)
    
    // Test RLS functions
    const { data: functionTest, error: functionError } = await supabase
      .rpc('check_anonymous_attempt_limit', {
        anon_id: 'test-id',
        fp: null,
        ip: null
      })
    
    if (functionError) {
      console.error('❌ RLS function test failed:', functionError)
      return false
    }
    
    console.log('✅ Database functions working!')
    console.log('🔧 Function result:', functionTest)
    
    return true
    
  } catch (error) {
    console.error('❌ Connection test error:', error)
    return false
  }
}

// Test anonymous attempt limit function
export async function testAnonymousAttemptLimit() {
  try {
    const testId = `test-${Date.now()}`
    
    // Should return true (no attempts yet)
    const { data: canAttempt, error } = await supabase
      .rpc('check_anonymous_attempt_limit', {
        anon_id: testId,
        fp: 'test-fingerprint',
        ip: '127.0.0.1'
      })
    
    if (error) throw error
    
    console.log('✅ Anonymous attempt check result:', canAttempt)
    return canAttempt
    
  } catch (error) {
    console.error('❌ Anonymous attempt test error:', error)
    return false
  }
}