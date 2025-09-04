'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'

export default function SignupForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    setLoading(false)
    if (res.ok) {
      // サインアップ成功後に即ログイン（メール確認なし）
      const login = await signIn('credentials', {
        redirect: false,
        email,
        password,
      })

      if (login?.ok) {
        router.replace('/practice')
      } else {
        // 念のためログインに失敗した場合はログイン画面へ誘導
        router.replace('/auth/login')
      }
    } else {
      const data = await res.json().catch(() => ({}))
      setError(data?.error || '登録に失敗しました')
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">メールアドレス</label>
        <input id="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-colors" />
      </div>
      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">パスワード (6文字以上)</label>
        <input id="password" type="password" required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-colors" />
      </div>
      {error && <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-800">{error}</div>}
      <button type="submit" className="w-full py-3 px-4 rounded-lg font-semibold text-white transition-all bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600" disabled={loading}>
        {loading ? '...' : '無料でアカウントを作成'}
      </button>
    </form>
  )
}
