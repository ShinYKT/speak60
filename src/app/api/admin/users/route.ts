import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { logSecurityEvent } from '@/lib/security'
import { getClientIP } from '@/lib/security'

// This route is protected by middleware, which should verify admin privileges.

export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase configuration is missing.')
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Fetch users from auth schema and their subscription status
    const { data: users, error } = await supabase
      .from('users')
      .select(`
        id,
        email,
        created_at,
        last_login_at,
        subscriptions (
          status,
          current_period_end
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching users:', error)
      throw error
    }

    // Format the data for the admin dashboard
    const formattedUsers = users.map(user => {
      const subscription = Array.isArray(user.subscriptions) ? user.subscriptions[0] : user.subscriptions;
      return {
        id: user.id,
        email: user.email,
        created_at: user.created_at,
        last_login_at: user.last_login_at,
        subscription_status: subscription?.status || 'inactive',
        subscription_expires_at: subscription?.current_period_end || null,
      };
    });

    await logSecurityEvent({
      event_type: 'admin_action',
      ip_address: getClientIP(request),
      user_agent: request.headers.get('user-agent'),
      details: {
        action: 'fetch_all_users',
        user_count: formattedUsers.length
      }
    })

    return NextResponse.json(formattedUsers)
  } catch (error) {
    console.error('Error in /api/admin/users:', error)
    return NextResponse.json({ error: 'An internal server error occurred.' }, { status: 500 })
  }
}
