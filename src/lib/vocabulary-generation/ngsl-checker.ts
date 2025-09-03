import fs from 'fs/promises'
import path from 'path'
import { parse } from 'csv-parse/sync'

let ngslWords: Set<string> | null = null

export interface NGSLWord {
  word: string
  rank: number
  frequency: number
}

// NGSL単語リストを読み込み
export async function loadNGSLWords(): Promise<Set<string>> {
  if (ngslWords) {
    return ngslWords
  }

  try {
    const csvPath = path.join(process.cwd(), 'data', 'NGSL_1.2_stats.csv')
    const fileContent = await fs.readFile(csvPath, 'utf-8')
    
    // CSVをパース
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    })
    
    // 単語をSetに格納（小文字で正規化）
    ngslWords = new Set(
      records.map((record: any) => {
        // カラム名のバリエーションに対応
        const word = record.word || record.Word || record.lemma || record.Lemma
        return word ? word.toLowerCase().trim() : null
      }).filter((word: string | null) => word !== null)
    )
    
    console.log(`Loaded ${ngslWords.size} NGSL words`)
    return ngslWords
  } catch (error) {
    console.error('Error loading NGSL words:', error)
    // エラーが発生した場合は空のSetを返す
    ngslWords = new Set()
    return ngslWords
  }
}

// 単語がNGSL 2800に含まれるかチェック
export async function isNGSLWord(word: string): Promise<boolean> {
  const ngslSet = await loadNGSLWords()
  return ngslSet.has(word.toLowerCase().trim())
}

// 複数の単語をチェック
export async function checkNGSLWords(words: string[]): Promise<Map<string, boolean>> {
  const ngslSet = await loadNGSLWords()
  const result = new Map<string, boolean>()
  
  for (const word of words) {
    result.set(word, ngslSet.has(word.toLowerCase().trim()))
  }
  
  return result
}

// NGSL統計情報を取得
export async function getNGSLStats(): Promise<{
  totalWords: number
  loaded: boolean
}> {
  const ngslSet = await loadNGSLWords()
  return {
    totalWords: ngslSet.size,
    loaded: ngslSet.size > 0
  }
}