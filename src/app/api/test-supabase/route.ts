import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    console.log('🧪 [TEST] Prisma client test')
    
    // Simple test query using Prisma
    const vocabularyCount = await prisma.vocabularyWord.count()
    
    console.log('🧪 [TEST] Prisma query result:', vocabularyCount)

    return NextResponse.json({ 
      success: true,
      count: vocabularyCount,
      config: {
        url: process.env.DATABASE_URL ? 'Database URL is set' : 'Database URL is not set'
      }
    })

  } catch (err: any) {
    console.error('🧪 [TEST] Catch error:', err)
    return NextResponse.json({ 
      error: 'Server error', 
      details: err.message 
    })
  }
}