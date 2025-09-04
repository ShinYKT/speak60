import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { GeneratedWordSchema } from '@/lib/vocabulary-generation/schemas'
import { saveGeneratedWords } from '@/lib/vocabulary-generation/prisma-saver'
import { generateSimpleWords } from '@/lib/vocabulary-generation/simple-generator'
import { generateWithGemini } from '@/lib/vocabulary-generation/gemini-generator'

export const dynamic = 'force-dynamic'

const BodySchema = z.object({
  seed: z.string().optional(),
  words: z.array(z.string()).optional(),
  count: z.number().int().min(1).max(100).default(5),
  category: z.string().optional(),
  cefr: z.enum(['A1','A2','B1','B2','C1','C2']).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { seed, words, count, category, cefr } = BodySchema.parse(body)

    // 生成: Geminiが使える場合はGemini、無ければ簡易ジェネレータ
    let generated = [] as any[]
    const canUseGemini = !!process.env.GEMINI_API_KEY
    if (canUseGemini) {
      generated = await generateWithGemini({ seed, words, count, category, cefr })
    } else {
      generated = words && words.length > 0
        ? words.flatMap((w) => generateSimpleWords(w, 1))
        : generateSimpleWords(seed, count)
    }

    // オプション指定の上書き
    generated = generated.map((g) => ({
      ...g,
      primary_category: category || g.primary_category,
      cefr: cefr || g.cefr,
      tags: [], // 指定によりタグは空に
    }))

    // バリデーション
    const validated = generated.map((g) => GeneratedWordSchema.parse(g))

    // 永続化
    const results = await saveGeneratedWords(validated)
    const success = results.filter((r) => !r.error).length

    return NextResponse.json({
      ok: true,
      generated: validated.length,
      saved: success,
      results,
    })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'failed' }, { status: 400 })
  }
}
