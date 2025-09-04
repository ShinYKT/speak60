import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// This route is protected by middleware, which should verify admin privileges.
export async function GET(_request: NextRequest) {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, createdAt: true, updatedAt: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    })

    const formatted = users.map(u => ({
      id: u.id,
      email: u.email,
      created_at: u.createdAt,
      last_login_at: u.updatedAt,
      subscription_status: 'inactive',
      subscription_expires_at: null,
    }))

    return NextResponse.json({ users: formatted, total: formatted.length })
  } catch (error) {
    console.error('Error in /api/admin/users:', error)
    return NextResponse.json({ users: [], total: 0 })
  }
}
export const dynamic = 'force-dynamic'
