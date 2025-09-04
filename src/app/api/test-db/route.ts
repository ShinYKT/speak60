import { NextResponse } from 'next/server'
import { testDatabaseConnection } from '@/lib/test-db-connection'

export async function GET() {
  try {
    console.log('🧪 [TEST] データベース接続テストを開始します...')
    
    const result = await testDatabaseConnection()
    
    console.log('🧪 [TEST] データベース接続テスト結果:', result)
    
    if (result.success) {
      return NextResponse.json({ 
        success: true,
        message: 'データベース接続テスト成功',
        data: result
      })
    } else {
      return NextResponse.json({ 
        success: false,
        error: 'データベース接続テスト失敗',
        details: result.error
      }, { status: 500 })
    }

  } catch (err: any) {
    console.error('🧪 [TEST] エラー発生:', err)
    return NextResponse.json({ 
      success: false,
      error: 'サーバーエラー',
      details: err.message 
    }, { status: 500 })
  }
}