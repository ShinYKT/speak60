import { GeneratedWord, GeneratedWordSchema } from './schemas'

function stripCodeFences(text: string) {
  return text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()
}

export async function generateWithGemini(params: {
  seed?: string
  words?: string[]
  count: number
  category?: string
  cefr?: 'A1'|'A2'|'B1'|'B2'|'C1'|'C2'
  chunkSize?: number
  retries?: number
}): Promise<GeneratedWord[]> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set')

  const { GoogleGenerativeAI } = await import('@google/generative-ai')
  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

  const words: string[] = params.words ?? []
  const total = Math.max(1, Math.min(params.count, 100))
  const chunkSize = params.chunkSize ?? 20

  const batches: Array<{ seed?: string; words?: string[]; count: number }> = []
  if (words.length > 0) {
    // per-word generation in chunks
    for (let i = 0; i < words.length; i += chunkSize) {
      const slice = words.slice(i, i + chunkSize)
      batches.push({ words: slice, count: slice.length })
    }
  } else {
    let remaining = total
    while (remaining > 0) {
      const take = Math.min(chunkSize, remaining)
      batches.push({ seed: params.seed, count: take })
      remaining -= take
    }
  }

  const out: GeneratedWord[] = []
  const system = `You are a helpful English-Japanese vocabulary generator.
Return ONLY valid JSON (no commentary, no code fences).
Schema for each item:
{
  "word": string,
  "word_japanese": string,
  "phonetic": string | null,
  "cefr": one of ["A1","A2","B1","B2","C1","C2"],
  "primary_category": string,
  "meanings": [
    {
      "part_of_speech": string,
      "definition": string,
      "definition_japanese": string | null,
      "order_index": number,
      "example": { "english": string, "japanese": string | null } | null
    }
  ],
  "tags": []
}
`

  for (const b of batches) {
    const prompt = buildPrompt({ ...params, ...b })
    const retries = params.retries ?? 2
    let attempt = 0
    let success = false
    while (attempt <= retries && !success) {
      try {
        const resp = await model.generateContent({ contents: [{ role: 'user', parts: [{ text: system + '\n' + prompt }] }] })
        const text = resp.response.text()
        const clean = stripCodeFences(text)
        const parsed = JSON.parse(clean)
        const arr: any[] = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.items) ? parsed.items : [])
        if (!Array.isArray(arr) || arr.length === 0) throw new Error('Empty or invalid JSON array')
        for (const item of arr) {
          const validated = GeneratedWordSchema.parse(item)
          out.push(validated)
        }
        success = true
      } catch (e) {
        attempt += 1
        if (attempt > retries) throw e
        await new Promise(r => setTimeout(r, 500 * attempt))
      }
    }
  }

  return out
}

function buildPrompt(p: { seed?: string; words?: string[]; count: number; category?: string; cefr?: string }) {
  const category = p.category || 'basic'
  const cefr = p.cefr || 'A1'
  if (p.words && p.words.length > 0) {
    return `Generate vocabulary entries for the following English words: ${p.words.join(', ')}.
Each entry must include: word, word_japanese, phonetic (if known), cefr (can keep: ${cefr}), primary_category ("${category}"), meanings (1-2), and empty tags array [] (no tags).
Give a concise Japanese translation and one example per meaning.
Return a JSON array only.`
  }
  return `Generate ${p.count} general-purpose English vocabulary entries.
Each entry must include: word, word_japanese, phonetic (if known), cefr (around ${cefr}), primary_category ("${category}"), meanings (1-2), and empty tags array [] (no tags).
Words should be common and useful. Provide concise Japanese translations and one example per meaning.
Return a JSON array only.`
}
