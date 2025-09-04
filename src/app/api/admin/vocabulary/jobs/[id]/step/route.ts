import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateWithGemini } from '@/lib/vocabulary-generation/gemini-generator'
import { generateSimpleWords } from '@/lib/vocabulary-generation/simple-generator'
import { GeneratedWordSchema } from '@/lib/vocabulary-generation/schemas'
import { saveGeneratedWords } from '@/lib/vocabulary-generation/prisma-saver'

export const dynamic = 'force-dynamic'

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const job = await prisma.vocabGenJob.findUnique({ where: { id: params.id } })
  if (!job) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 })

  // 最低実行間隔（ミリ秒）
  const MIN_INTERVAL = 1500
  if (job.lastRunAt && Date.now() - job.lastRunAt.getTime() < MIN_INTERVAL) {
    return NextResponse.json({ ok: false, error: 'rate_limited', retryAfterMs: MIN_INTERVAL }, { status: 429 })
  }

  if (job.status === 'completed') return NextResponse.json({ ok: true, job })

  // 実行中に更新
  await prisma.vocabGenJob.update({ where: { id: job.id }, data: { status: 'running', lastRunAt: new Date() } })

  try {
    const words = job.wordsJson ? (JSON.parse(job.wordsJson) as string[]) : undefined
    const remaining = job.total - job.processed
    const take = Math.min(job.chunkSize, remaining)
    if (take <= 0) {
      const done = await prisma.vocabGenJob.update({ where: { id: job.id }, data: { status: 'completed' } })
      return NextResponse.json({ ok: true, job: done })
    }

    let batchWords: string[] | undefined
    if (words && words.length > 0) {
      batchWords = words.slice(job.nextIndex, job.nextIndex + take)
    }

    let generated: any[]
    const canUseGemini = !!process.env.GEMINI_API_KEY
    if (canUseGemini) {
      generated = await generateWithGemini({
        seed: job.seed || undefined,
        words: batchWords,
        count: batchWords ? batchWords.length : take,
        category: job.category || undefined,
        cefr: (job.cefr as any) || undefined,
        chunkSize: take, // single step generates at most one chunk
      })
    } else {
      generated = batchWords ? batchWords.flatMap((w) => generateSimpleWords(w, 1)) : generateSimpleWords(job.seed || undefined, take)
    }

    // Validate and save
    const validated = generated.map((g) => GeneratedWordSchema.parse(g))
    const results = await saveGeneratedWords(validated)

    const savedCount = results.filter((r) => !r.error).length

    const updated = await prisma.vocabGenJob.update({
      where: { id: job.id },
      data: {
        processed: job.processed + savedCount,
        nextIndex: job.nextIndex + (batchWords ? batchWords.length : savedCount),
        status: job.processed + savedCount >= job.total ? 'completed' : 'pending',
        lastRunAt: new Date(),
      },
    })

    return NextResponse.json({ ok: true, job: updated, saved: savedCount, results })
  } catch (e: any) {
    const failed = await prisma.vocabGenJob.update({ where: { id: job.id }, data: { status: 'failed', error: e?.message || 'failed', lastRunAt: new Date() } })
    return NextResponse.json({ ok: false, job: failed, error: failed.error }, { status: 500 })
  }
}

