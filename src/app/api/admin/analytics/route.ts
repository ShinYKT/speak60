import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// This route is protected by middleware, which should verify admin privileges.

export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase configuration is missing.')
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Fetch KPIs using RPC calls for efficiency
    const { data: kpis, error: kpiError } = await supabase.rpc('get_admin_analytics_kpis');
    if (kpiError) throw kpiError;

    // Fetch daily signups for the last 30 days
    const { data: dailySignups, error: dailySignupsError } = await supabase.rpc('get_daily_signups');
    if (dailySignupsError) throw dailySignupsError;

    // Fetch monthly revenue
    const { data: monthlyRevenue, error: monthlyRevenueError } = await supabase.rpc('get_monthly_revenue');
    if (monthlyRevenueError) throw monthlyRevenueError;

    return NextResponse.json({
      kpis: kpis[0],
      dailySignups,
      monthlyRevenue,
    })
  } catch (error) {
    console.error('Error in /api/admin/analytics:', error)
    return NextResponse.json({ error: 'An internal server error occurred.' }, { status: 500 })
  }
}
