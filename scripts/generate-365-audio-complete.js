#!/usr/bin/env node

/**
 * Complete 365-Day Audio Generation with 5-Voice System (sanitized)
 * Uses OpenAI TTS; requires OPENAI_API_KEY via env.
 */

const fs = require('fs')
const path = require('path')
const https = require('https')

// OpenAI API configuration (from environment)
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || ''
const TTS_URL = 'https://api.openai.com/v1/audio/speech'

if (!OPENAI_API_KEY) {
  console.error('\n[config] OPENAI_API_KEY が未設定です。')
  console.error('  .env.local に OPENAI_API_KEY=... を設定するか、実行時に環境変数を渡してください。')
  console.error('  例: OPENAI_API_KEY=sk-xxxx node scripts/generate-365-audio-complete.js')
  process.exit(1)
}

const MODEL = 'tts-1-hd'
const SPEED = 0.9
const FORMAT = 'opus'
const CONCURRENT_LIMIT = 3

async function loadPhrases() {
  const phrasesPath = path.join(__dirname, '../phrases-365-complete.json')
  if (!fs.existsSync(phrasesPath)) {
    throw new Error('365-day phrases file not found')
  }
  const data = fs.readFileSync(phrasesPath, 'utf8')
  return JSON.parse(data).phrases
}

async function generateAudio(phrase) {
  const voice = phrase.voice || 'nova'

  const request = {
    model: MODEL,
    input: phrase.text,
    voice,
    response_format: FORMAT,
    speed: SPEED,
  }

  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(request)
    const options = {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
    }

    const req = https.request(TTS_URL, options, (res) => {
      if (res.statusCode !== 200) {
        let errorData = ''
        res.on('data', (c) => (errorData += c))
        res.on('end', () => reject(new Error(`API ${res.statusCode}: ${errorData}`)))
        return
      }
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => {
        const audioBuffer = Buffer.concat(chunks)
        const audioDir = path.join(__dirname, '../audio-365', voice)
        fs.mkdirSync(audioDir, { recursive: true })
        const fileName = `${phrase.id}.${FORMAT}`
        fs.writeFileSync(path.join(audioDir, fileName), audioBuffer)
        resolve({ phrase, voice, fileName, size: audioBuffer.length })
      })
    })

    req.on('error', reject)
    req.setTimeout(45000, () => {
      req.destroy()
      reject(new Error('Request timeout'))
    })
    req.write(postData)
    req.end()
  })
}

async function processBatch(phrases, batchSize = CONCURRENT_LIMIT) {
  const results = []
  for (let i = 0; i < phrases.length; i += batchSize) {
    const batch = phrases.slice(i, i + batchSize)
    const batchResults = await Promise.all(
      batch.map((p) => generateAudio(p).catch((e) => ({ error: e.message, phrase: p })))
    )
    batchResults.forEach((r) => r && !r.error && results.push(r))
    if (i + batchSize < phrases.length) await new Promise((r) => setTimeout(r, 2000))
  }
  return results
}

async function main() {
  try {
    const phrases = await loadPhrases()
    const results = await processBatch(phrases)
    console.log(`Generated ${results.length}/${phrases.length}`)
  } catch (e) {
    console.error(e)
    process.exit(1)
  }
}

if (require.main === module) {
  main()
}

module.exports = { loadPhrases, generateAudio }

