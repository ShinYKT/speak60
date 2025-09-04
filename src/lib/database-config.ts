import { prisma } from '@/lib/prisma'

/**
 * Prismaを使用したデータベース接続の設定状況を確認
 * @returns boolean - データベースが正しく設定されていればtrue、そうでなければfalse
 */
export async function isDatabaseConfigured(): Promise<boolean> {
  try {
    // データベースへの簡単なクエリを実行して接続をテスト
    await prisma.$queryRaw`SELECT 1`
    return true
  } catch (error) {
    console.error('Database connection test failed:', error)
    return false
  }
}

/**
 * 環境変数に基づいてシステムが設定されているかどうかを確認
 * @returns boolean - システムが設定されていればtrue、そうでなければfalse
 */
export function isSystemConfigured(): boolean {
  // 必要な環境変数が設定されているか確認
  const requiredEnvVars = [
    'DATABASE_URL',
    // 他の必要な環境変数をここに追加
  ]

  return requiredEnvVars.every(envVar => process.env[envVar])
}