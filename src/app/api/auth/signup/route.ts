import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json()
    if (!email || !password || password.length < 6) {
      return NextResponse.json({ error: 'invalid_input' }, { status: 400 })
    }
    const exists = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
    if (exists) {
      return NextResponse.json({ error: 'user_exists' }, { status: 409 })
    }
    const passwordHash = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({ data: { email: email.toLowerCase(), passwordHash } })
    return NextResponse.json({ ok: true, user: { id: user.id, email: user.email } }, { status: 201 })
  } catch (e) {
    // 失敗時の詳細をサーバーログに出力（開発時の原因特定用）
    console.error('[signup] error:', e)
    return NextResponse.json({ error: 'server_error' }, { status: 500 })
  }
}
