import { prisma } from '@/lib/prisma'

export async function testDatabaseConnection() {
  try {
    // データベースへの簡単なクエリを実行して接続をテスト
    const userCount = await prisma.user.count()
    console.log('データベース接続テスト成功! ユーザー数:', userCount)
    
    // Phraseテーブルのテスト
    const phraseCount = await prisma.phrase.count()
    console.log('フレーズテーブル接続テスト成功! フレーズ数:', phraseCount)
    
    // VocabularyWordテーブルのテスト
    const vocabularyCount = await prisma.vocabularyWord.count()
    console.log('語彙テーブル接続テスト成功! 語彙数:', vocabularyCount)
    
    return {
      success: true,
      userCount,
      phraseCount,
      vocabularyCount
    }
  } catch (error) {
    console.error('データベース接続テスト失敗:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}