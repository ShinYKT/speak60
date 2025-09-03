import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Speak60 管理画面',
  description: 'Speak60管理画面 - 英語発音練習サービスの管理システム',
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      {children}
    </>
  )
}