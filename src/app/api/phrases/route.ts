import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const items = await prisma.phrase.findMany({ orderBy: { dayIndex: 'asc' } })
    const processed = items.map(p => ({
      ...p,
      audioUrl: p.audioUrl || `https://cdn.speak60.app/v1/en-us/${p.voice || 'nova'}/${p.id}.opus`,
      normalizedText: p.text.toLowerCase(),
      wordCount: p.text.split(' ').length,
      duration: p.estimatedDuration ?? 3.0,
      complexity: p.difficulty ?? 2,
      targets: [],
      wpmTarget: 120,
      hint: p.tips || `Learning tip for ${p.text}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }))

    const metadata = {
      version: 'db-1.0.0',
      createdAt: new Date().toISOString(),
      totalPhrases: processed.length,
      source: 'Prisma: phrase table',
      description: '365-Day phrases from database',
      audioProvider: 'CDN',
      cdnBase: 'https://cdn.speak60.app',
    }

    return NextResponse.json({ metadata, phrases: processed })
  } catch (error) {
    console.error('Error loading phrases:', error)
    return NextResponse.json({ metadata: {}, phrases: [] })
  }
}
export const dynamic = 'force-dynamic'
