import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// This route is protected by middleware, which should verify admin privileges.
export async function GET() {
  try {
    const users = await prisma.user.count()
    // Placeholders for not-yet-implemented models
    const totalAttempts = 0
    const activeSubscriptions = 0
    const todayAttempts = 0
    const avgScore = 0

    const kpis = {
      totalUsers: users,
      activeSubscriptions,
      totalAttempts,
      todayAttempts,
      avgScore,
    }

    const dailySignups = [] as Array<{ date: string; count: number }>
    const monthlyRevenue = [] as Array<{ month: string; amount: number }>

    return NextResponse.json({ kpis, dailySignups, monthlyRevenue })
  } catch (error) {
    console.error('Error in /api/admin/analytics:', error)
    return NextResponse.json({ kpis: {}, dailySignups: [], monthlyRevenue: [] })
  }
}
