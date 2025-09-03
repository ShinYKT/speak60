import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    
    console.log('🧪 [TEST] Supabase URL:', supabaseUrl)
    console.log('🧪 [TEST] Service Role Key exists:', !!supabaseKey)
    console.log('🧪 [TEST] Service Role Key length:', supabaseKey?.length)
    
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ 
        error: 'Missing configuration',
        url: !!supabaseUrl,
        key: !!supabaseKey 
      })
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    // Simple test query
    const { data, error, count } = await supabase
      .from('vocabulary')
      .select('id, word', { count: 'exact' })
      .limit(5)

    console.log('🧪 [TEST] Query result:', { data, error, count })

    if (error) {
      return NextResponse.json({ 
        error: 'Database error', 
        details: error.message,
        code: error.code 
      })
    }

    return NextResponse.json({ 
      success: true,
      count,
      data,
      config: {
        url: supabaseUrl,
        keyLength: supabaseKey?.length
      }
    })

  } catch (err: any) {
    console.error('🧪 [TEST] Catch error:', err)
    return NextResponse.json({ 
      error: 'Server error', 
      details: err.message 
    })
  }
}