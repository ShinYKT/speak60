'use client'

import { createBrowserClient } from '@supabase/ssr'

export const createClient = () => {
  // ブラウザ環境では常にlocalhostを使用
  let supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  
  // host.docker.internalをlocalhostに置換（ブラウザ環境用）
  if (typeof window !== 'undefined' && supabaseUrl.includes('host.docker.internal')) {
    supabaseUrl = supabaseUrl.replace('host.docker.internal', 'localhost')
  }
  
  // 127.0.0.1をlocalhostに統一（必要に応じて）
  if (typeof window !== 'undefined' && supabaseUrl.includes('127.0.0.1')) {
    supabaseUrl = supabaseUrl.replace('127.0.0.1', 'localhost')
  }
  
  return createBrowserClient(
    supabaseUrl,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
