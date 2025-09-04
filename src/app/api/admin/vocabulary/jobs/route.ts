import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const CreateSchema = z.object({
  seed: z.string().optional(),
  words: z.array(z.string()).optional(),
  count: z.number().int().min(1).max(100).default(10),
  category: z.string().optional().default('basic'),
  cefr: z.enum(['A1','A2','B1','B2','C1','C2']).optional().default('A1'),
  chunkSize: z.number().int().min(1).max(50).default(20),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { seed, words, count, category, cefr, chunkSize } = CreateSchema.parse(body)
    const job = await prisma.vocabGenJob.create({
      data: {
        status: 'pending',
        total: count ?? (words?.length || 0),
        processed: 0,
        nextIndex: 0,
        seed: seed || null,
        wordsJson: words && words.length > 0 ? JSON.stringify(words) : null,
        category,
        cefr,
        chunkSize,
      },
    })
    return NextResponse.json({ ok: true, jobId: job.id })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'failed' }, { status: 400 })
  }
}

