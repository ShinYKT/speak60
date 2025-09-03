import Link from 'next/link'

export default function TermsPage() {
  return (
    <div className="lp-body">
      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl md:text-4xl font-black saddle-brown text-center">利用規約</h1>
        
        <div className="mt-8 text-base" style={{ color: '#573d26', lineHeight: 1.8 }}>
          <p>この利用規約（以下、「本規約」といいます。）は、Speak60（以下、「当サービス」といいます。）の利用条件を定めるものです。登録ユーザーの皆さま（以下、「ユーザー」といいます。）には、本規約に従って、本サービスをご利用いただきます。</p>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">第1条（適用）</h2>
          <p>本規約は、ユーザーと当サービスとの間の本サービスの利用に関わる一切の関係に適用されるものとします。</p>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">第2条（利用登録）</h2>
          <ol className="list-decimal list-inside space-y-2">
            <li>本サービスにおいては、登録希望者が本規約に同意の上、当サービスの定める方法によって利用登録を申請し、当サービスがこれを承認することによって、利用登録が完了するものとします。</li>
            <li>当サービスは、利用登録の申請者に以下の事由があると判断した場合、利用登録の申請を承認しないことがあり、その理由については一切の開示義務を負わないものとします。
              <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
                <li>利用登録の申請に際して虚偽の事項を届け出た場合</li>
                <li>本規約に違反したことがある者からの申請である場合</li>
                <li>その他、当サービスが利用登録を相当でないと判断した場合</li>
              </ul>
            </li>
          </ol>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">第3条（料金および支払方法）</h2>
          <ol className="list-decimal list-inside space-y-2">
            <li>ユーザーは、本サービスの有料部分の対価として、当サービスが別途定め、本ウェブサイトに表示する利用料金を、当サービスが指定する方法により支払うものとします。</li>
            <li>利用料金は月額制とし、ユーザーは登録日から1ヶ月ごとに料金を支払うものとします。解約手続きを行わない限り、契約は自動的に更新されるものとします。</li>
            <li>ユーザーは、いつでも解約手続きを行うことができます。ただし、月の途中で解約した場合でも、日割り返金は行わないものとします。</li>
          </ol>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">第4条（禁止事項）</h2>
          <p>ユーザーは、本サービスの利用にあたり、以下の行為をしてはなりません。</p>
          <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
            <li>法令または公序良俗に違反する行為</li>
            <li>犯罪行為に関連する行為</li>
            <li>当サービスのサーバーまたはネットワークの機能を破壊したり、妨害したりする行為</li>
            <li>当サービスのサービスの運営を妨害するおそれのある行為</li>
            <li>他のユーザーに関する個人情報等を収集または蓄積する行為</li>
            <li>他のユーザーに成りすます行為</li>
            <li>当サービスのサービスに関連して、反社会的勢力に対して直接または間接に利益を供与する行為</li>
            <li>その他、当サービスが不適切と判断する行為</li>
          </ul>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">第5条（著作権）</h2>
          <p>本サービスによって提供される音声、テキスト、画像、その他のコンテンツの著作権は、当サービスまたは正当な権利を有する第三者に帰属します。ユーザーは、これらのコンテンツを私的利用の範囲を超えて無断で使用、複製、改変、頒布することはできません。</p>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">第6条（免責事項）</h2>
          <ol className="list-decimal list-inside space-y-2">
            <li>当サービスは、本サービスに起因してユーザーに生じたあらゆる損害について一切の責任を負いません。</li>
            <li>当サービスは、本サービスの内容の正確性や完全性、学習効果について、一切の保証をいたしません。</li>
            <li>当サービスは、ユーザーと他のユーザーまたは第三者との間において生じた取引、連絡または紛争等について一切責任を負いません。</li>
          </ol>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">第7条（サービス内容の変更等）</h2>
          <p>当サービスは、ユーザーに通知することなく、本サービスの内容を変更しまたは本サービスの提供を中止することができるものとし、これによってユーザーに生じた損害について一切の責任を負いません。</p>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">第8条（利用規約の変更）</h2>
          <p>当サービスは、必要と判断した場合には、ユーザーに通知することなくいつでも本規約を変更することができるものとします。変更後の利用規約は、本ウェブサイトに掲載したときから効力を生じるものとします。</p>

          <h2 className="text-2xl font-black saddle-brown border-b-2 border-amber-300 pb-2 mt-8 mb-4">第9条（準拠法・裁判管轄）</h2>
          <ol className="list-decimal list-inside space-y-2">
            <li>本規約の解釈にあたっては、日本法を準拠法とします。</li>
            <li>本サービスに関して紛争が生じた場合には、当サービスの本店所在地を管轄する裁判所を専属的合意管轄とします。</li>
          </ol>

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
