import { createBrowserClient } from '@supabase/ssr'

// Browser環境では localhost:54321 を使用
// Docker コンテナ内のサーバーサイドでは host.docker.internal:54321 を使用
const getSupabaseUrl = () => {
  const configUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  
  // ブラウザー環境の場合、host.docker.internal を localhost に変換
  if (typeof window !== 'undefined' && configUrl.includes('host.docker.internal')) {
    return configUrl.replace('host.docker.internal', 'localhost')
  }
  
  return configUrl
}

export const createSupabaseClient = () => {
  return createBrowserClient(
    getSupabaseUrl(),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}