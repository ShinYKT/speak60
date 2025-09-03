import Link from 'next/link'

export default function PrivacyPage() {
  return (
    <div className="lp-body">
      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl md:text-4xl font-black saddle-brown text-center">プライバシーポリシー</h1>
        
        <div className="mt-8 text-base" style={{ color: '#573d26', lineHeight: 1.8 }}>
          <p>Speak60（以下、「当サービス」といいます。）は、ユーザーの個人情報保護の重要性について認識し、個人情報の保護に関する法律（以下「個人情報保護法」といいます。）を遵守するとともに、以下のプライバシーポリシー（以下、「本ポリシー」といいます。）に従い、適切な取扱い及び保護に努めます。</p>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">1. 収集する情報</h2>
          <p>当サービスは、ユーザーが当サービスを利用するにあたり、以下の情報を収集する場合があります。</p>
          <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
            <li>ユーザー登録情報（メールアドレス、パスワードなど）</li>
            <li>利用状況に関する情報（練習履歴、スコア、学習進捗など）</li>
            <li>デバイス情報（IPアドレス、ブラウザの種類、OSバージョンなど）</li>
            <li>Cookie情報</li>
          </ul>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">2. 情報の利用目的</h2>
          <p>収集した情報は、以下の目的で利用します。</p>
          <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
            <li>サービスの提供・運営のため</li>
            <li>ユーザーサポート（お問い合わせ対応など）のため</li>
            <li>サービス改善、新機能開発、マーケティング活動のため</li>
            <li>不正利用の防止、セキュリティ確保のため</li>
            <li>統計データの作成、分析のため（個人を特定できない形式に加工します）</li>
          </ul>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">3. 情報の共有・開示</h2>
          <p>当サービスは、法令に基づく場合、または以下のいずれかに該当する場合を除き、ユーザーの同意なく個人情報を第三者に開示・提供することはありません。</p>
          <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
            <li>利用目的の達成に必要な範囲内において、業務委託先に提供する場合</li>
            <li>合併、会社分割、事業譲渡その他の事由により事業の承継が行われる場合</li>
            <li>その他、個人情報保護法その他の法令で認められる場合</li>
          </ul>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">4. セキュリティ</h2>
          <p>当サービスは、個人情報の漏洩、紛失、毀損を防止するため、適切な安全管理措置を講じます。これには、技術的および組織的なセキュリティ対策が含まれます。</p>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">5. プライバシーポリシーの変更</h2>
          <p>当サービスは、必要に応じて本ポリシーを変更することがあります。変更があった場合は、本ウェブサイト上でお知らせします。変更後の本ポリシーは、本ウェブサイトに掲載したときから効力を生じるものとします。</p>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">6. お問い合わせ</h2>
          <p>本ポリシーに関するお問い合わせは、<a href="mailto:contact@speak60.app" className="text-blue-600 hover:underline">contact@speak60.app</a>までご連絡ください。</p>

          <p className="mt-8 text-right">以上</p>
          <p className="text-right">制定日：2025年8月27日</p>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 py-10" style={{ background: 'linear-gradient(to right, #FEF3C7, #FDE68A)' }}>
        <div className="max-w-4xl mx-auto text-center px-4">
          <p className="text-sm text-amber-700">&copy; 2025 Speak60. All Rights Reserved.</p>
        </div>
      </footer>
    </div>
  )
}
