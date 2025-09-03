import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()

async function main() {
  // Seed phrases if not present
  const count = await prisma.phrase.count()
  if (count === 0) {
    const jsonPath = path.join(process.cwd(), 'data', 'phrases-365-complete.json')
    if (fs.existsSync(jsonPath)) {
      const raw = fs.readFileSync(jsonPath, 'utf-8')
      const list = JSON.parse(raw)
      // Expecting objects with id/dayIndex/text/japanese/...
      for (const p of list) {
        await prisma.phrase.create({
          data: {
            id: p.id,
            dayIndex: p.dayIndex,
            text: p.text,
            japanese: p.japanese ?? p.jp ?? '',
            pronunciation: p.pronunciation ?? null,
            tips: p.tips ?? null,
            category: p.category ?? null,
            difficulty: p.difficulty ?? null,
            level: p.level ?? null,
            theme: p.theme ?? null,
            voice: p.voice ?? null,
            audioUrl: p.audioUrl ?? null,
            wordCount: p.wordCount ?? null,
            estimatedDuration: p.estimatedDuration ?? null,
          },
        })
      }
      console.log(`Seeded ${list.length} phrases`)
    } else {
      console.log('No phrases seed file found; skipping')
    }
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

