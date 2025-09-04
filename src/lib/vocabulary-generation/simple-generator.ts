import { GeneratedWord } from './schemas'

const POS = ['noun','verb','adjective','adverb'] as const

function randomCEFR(): 'A1'|'A2'|'B1'|'B2'|'C1'|'C2' {
  const list = ['A1','A2','B1','B2','C1','C2'] as const
  return list[Math.floor(Math.random()*list.length)]
}

function toJaFallback(word: string) {
  // 簡易な仮訳（本番はAIで上書き）
  return `${word}（仮訳）`
}

export function generateSimpleWords(seed: string | undefined, count: number): GeneratedWord[] {
  const out: GeneratedWord[] = []
  for (let i=0;i<count;i++) {
    const base = seed ? `${seed}${i+1}` : `word${Date.now().toString(36)}${i}`
    const w = base.toLowerCase()
    out.push({
      word: w,
      word_japanese: toJaFallback(w),
      phonetic: undefined,
      cefr: randomCEFR(),
      primary_category: 'basic',
      meanings: [
        {
          part_of_speech: POS[i % POS.length],
          definition: `Definition of ${w}`,
          definition_japanese: `${w} の定義（仮）`,
          order_index: 0,
          example: { english: `I use the word ${w}.`, japanese: `${w} を使います。` },
        },
      ],
      tags: [],
    })
  }
  return out
}

