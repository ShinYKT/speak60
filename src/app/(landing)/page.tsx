import Image from 'next/image'
import Link from 'next/link'

export default function LandingPage() {
  return (
    <>
      {/* Hero Section */}
      <section className="hero-gradient overflow-hidden min-h-[calc(100vh-var(--header-height))] flex items-center">
        <div className="max-w-6xl mx-auto px-4">
          <div className="md:flex md:items-center md:gap-12">
            {/* Left Text Content */}
            <div className="md:w-1/2 text-center md:text-left">
              <div className="inline-block">
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-black saddle-brown tracking-tight">1日たった60秒で、<br /><span className="accent-gradient-text">自信がつく<br className="hidden lg:block" />英語発音。</span></h1>
              </div>
              <p className="mt-6 text-lg text-amber-800 max-w-xl mx-auto md:mx-0 font-medium">
                Speak60は、毎日1つのフレーズを練習するだけで、あなたの英語が劇的に変わる。
                忙しいあなたでも、これなら続く。
              </p>
              <div className="mt-10 flex justify-center md:justify-start">
                <Link href="#pricing" className="cta-btn text-white font-bold py-4 px-10 rounded-full shadow-xl text-xl">
                  今すぐ無料で試す
                </Link>
              </div>
            </div>
            {/* Right Image Content */}
            <div className="md:w-1/2 mt-16 md:mt-0">
              <div>
                <img src="https://placehold.jp/40/8B4513/ffffff/1200x675.png?text=アプリのスクリーンショット&css=%7B%22border-radius%22%3A%2215px%22%2C%22border%22%3A%224px+solid+%23FBBF24%22%2C%22box-shadow%22%3A%2210px+10px+0px+%23FCD34D%22%7D" alt="Speak60アプリの画面" className="w-full max-w-xl mx-auto" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-20 sm:py-24">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-black saddle-brown">その一言が、<span style={{ display: 'inline-block' }}>言えなかった。</span></h2>
            <p className="mt-4 text-amber-700 text-lg">英語であと一歩が踏み出せない、そんな経験ありませんか？</p>
          </div>
          <div className="mt-12 grid md:grid-cols-3 gap-8 text-center">
            <div className="card p-6 rounded-xl">
              <span className="text-4xl">😥</span>
              <h3 className="text-xl font-bold mt-4 saddle-brown">会議で、また黙ってしまった</h3>
              <p className="mt-2 text-amber-800">頭の中では意見があるのに、発音に自信がなくて、結局なにも言えずに終わる…</p>
            </div>
            <div className="card p-6 rounded-xl">
              <span className="text-4xl">✈️</span>
              <h3 className="text-xl font-bold mt-4 saddle-brown">旅行先で、楽しさ半減</h3>
              <p className="mt-2 text-amber-800">簡単な単語しか出てこない。もっと現地の人と話せたら、旅はもっと楽しいはずなのに…</p>
            </div>
            <div className="card p-6 rounded-xl">
              <span className="text-4xl">📚</span>
              <h3 className="text-xl font-bold mt-4 saddle-brown">買っただけの教材の山</h3>
              <p className="mt-2 text-amber-800">「いつかやろう」が、もう1年。忙しい毎日で、まとまった学習時間は確保できない…</p>
            </div>
          </div>
        </div>
      </section>

      {/* Transformation Section */}
      <section className="py-20 sm:py-24 subtle-bg">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-black saddle-brown">想像してみてください、<br /><span className="accent-gradient-text">英語を話す、新しいあなたの未来を。</span></h2>
          <p className="mt-4 text-lg text-amber-700 max-w-2xl mx-auto">たった60秒の習慣が、あなたの世界を大きく広げます。</p>
          <div className="mt-16 grid md:grid-cols-3 gap-10">
            <div className="card p-6 rounded-xl border-t-4 border-teal-400">
              <span className="text-5xl">💼</span>
              <h3 className="text-xl font-bold mt-4 saddle-brown">仕事で、頼られる存在に。</h3>
              <p className="mt-2 text-amber-800">海外の同僚とスムーズに議論を交わし、プロジェクトを成功に導く。あなたの意見が、世界を動かす。</p>
            </div>
            <div className="card p-6 rounded-xl border-t-4 border-teal-400">
              <span className="text-5xl">🌍</span>
              <h3 className="text-xl font-bold mt-4 saddle-brown">旅が、もっと自由に。</h3>
              <p className="mt-2 text-amber-800">ガイドブックにない道を歩き、現地の人と笑い合う。言葉の壁を越え、一生の思い出を作る。</p>
            </div>
            <div className="card p-6 rounded-xl border-t-4 border-teal-400">
              <span className="text-5xl">🎬</span>
              <h3 className="text-xl font-bold mt-4 saddle-brown">文化を、深く味わう。</h3>
              <p className="mt-2 text-amber-800">字幕なしで映画のジョークに笑い、洋楽の歌詞に心を揺さぶられる。コンテンツを100%楽しむ。</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 sm:py-24">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-black saddle-brown">Speak60なら、<span className="accent-gradient-text">続けられる、だから変われる。</span></h2>
            <p className="mt-3 text-amber-700">あなたの「変わりたい」を、テクノロジーで全力サポート。</p>
          </div>
          <div className="mt-16 space-y-12">
            {/* Feature 1 */}
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="w-full md:w-1/2">
                <div className="feature-icon w-16 h-16 rounded-full flex items-center justify-center mb-4">
                  <span className="text-3xl">🎤</span>
                </div>
                <h3 className="text-2xl font-black saddle-brown">録音＆即時スコアリング</h3>
                <p className="mt-3 text-lg text-amber-800">あなたの発音を録音すると、AIが即座に点数化。客観的なフィードバックで、自分の成長が手に取るようにわかります。</p>
              </div>
              <div className="w-full md:w-1/2 card rounded-2xl p-4" style={{ transform: 'rotate(2deg)' }}>
                <img src="https://placehold.jp/35/8B4513/ffffff/500x300.png?text=スコア画面のイメージ&css=%7B%22border-radius%22%3A%2210px%22%7D" alt="スコア画面" className="w-full rounded-lg" />
              </div>
            </div>
            {/* Feature 2 */}
            <div className="flex flex-col md:flex-row-reverse items-center gap-8">
              <div className="w-full md:w-1/2">
                <div className="feature-icon w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ transform: 'rotate(-2deg)' }}>
                  <span className="text-3xl">🎨</span>
                </div>
                <h3 className="text-2xl font-black saddle-brown">視覚的なフィードバック</h3>
                <p className="mt-3 text-lg text-amber-800">うまく発音できた単語は緑色、少し違う単語は黄色でハイライト。どこを直せばいいか一目でわかるから、上達が早い！</p>
              </div>
              <div className="w-full md:w-1/2 card rounded-2xl p-4" style={{ transform: 'rotate(-2deg)' }}>
                <img src="https://placehold.jp/35/8B4513/ffffff/500x300.png?text=色分けフィードバックのイメージ&css=%7B%22border-radius%22%3A%2210px%22%7D" alt="色分けフィードバック" className="w-full rounded-lg" />
              </div>
            </div>
            {/* Feature 3 */}
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="w-full md:w-1/2">
                <div className="feature-icon w-16 h-16 rounded-full flex items-center justify-center mb-4">
                  <span className="text-3xl">🗓️</span>
                </div>
                <h3 className="text-2xl font-black saddle-brown">継続が楽しくなる仕組み</h3>
                <p className="mt-3 text-lg text-amber-800">毎日の練習はカレンダーに記録され、スタンプが貯まります。連続練習記録（ストリーク）で、モチベーションが自然と続きます。</p>
              </div>
              <div className="w-full md:w-1/2 card rounded-2xl p-4" style={{ transform: 'rotate(1.5deg)' }}>
                <img src="https://placehold.jp/35/8B4513/ffffff/500x300.png?text=練習カレンダーのイメージ&css=%7B%22border-radius%22%3A%2210px%22%7D" alt="練習カレンダー" className="w-full rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How to Use Section */}
      <section className="py-20 sm:py-24 subtle-bg">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-black saddle-brown">たったの<span style={{ display: 'inline-block' }}>3ステップ</span>で、<br />未来への一歩を踏み出そう。</h2>
          <div className="mt-12 grid md:grid-cols-3 gap-8">
            <div className="relative">
              <div className="card p-8 rounded-xl h-full">
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-orange-400 text-white w-12 h-12 rounded-full flex items-center justify-center text-2xl font-black border-4 border-white">1</div>
                <span className="text-5xl mt-4">📖</span>
                <h3 className="text-xl font-bold mt-4 saddle-brown">フレーズを確認</h3>
                <p className="text-amber-800 mt-2 break-words">今日のフレーズとお手本音声を聞く</p>
              </div>
            </div>
            <div className="relative">
              <div className="card p-8 rounded-xl h-full">
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-orange-400 text-white w-12 h-12 rounded-full flex items-center justify-center text-2xl font-black border-4 border-white">2</div>
                <span className="text-5xl mt-4">🗣️</span>
                <h3 className="text-xl font-bold mt-4 saddle-brown">発音を録音</h3>
                <p className="text-amber-800 mt-2 break-words">マイクボタンを押してあなたの声を聞かせる</p>
              </div>
            </div>
            <div className="relative">
              <div className="card p-8 rounded-xl h-full">
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-orange-400 text-white w-12 h-12 rounded-full flex items-center justify-center text-2xl font-black border-4 border-white">3</div>
                <span className="text-5xl mt-4">📊</span>
                <h3 className="text-xl font-bold mt-4 saddle-brown">結果をチェック</h3>
                <p className="text-amber-800 mt-2 break-words">AIの分析結果を見て改善点を知る</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-black saddle-brown">あなたの目標に合わせた、4つのプラン</h2>
          <p className="mt-3 text-amber-700 text-lg">あなたの学習スタイルで、未来への投資を始めましょう。</p>
          <div className="mt-16 grid lg:grid-cols-4 gap-8 items-stretch">

            {/* Free Plan */}
            <div className="plan-card rounded-2xl p-6 flex flex-col bg-white">
              <h3 className="text-2xl font-bold saddle-brown">Free</h3>
              <p className="mt-2 text-amber-700">体験と単語学習</p>
              <p className="mt-4 text-5xl font-black saddle-brown">¥0</p>
              <p className="mt-4 text-amber-800 h-16">コア機能の楽しさと、単語帳の便利さを知る。</p>
              <ul className="mt-6 space-y-3 text-left text-amber-800 text-sm flex-grow">
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-amber-400 text-white">✓</span><span>Day1のフレーズ練習 (2回まで)</span></li>
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-amber-400 text-white">✓</span><span>必須単語2800へのアクセス</span></li>
              </ul>
              <div className="mt-8">
                <Link href="/practice" className="bg-amber-200 text-amber-800 font-bold py-3 px-8 rounded-full w-full block transition hover:bg-amber-300">無料で始める</Link>
              </div>
            </div>

            {/* Starter Plan */}
            <div className="plan-card rounded-2xl p-6 flex flex-col bg-white">
              <h3 className="text-2xl font-bold saddle-brown">Starter</h3>
              <p className="mt-2 text-amber-700">毎日の習慣化</p>
              <p className="mt-4 text-5xl font-black saddle-brown">¥100<span className="text-xl font-bold text-amber-700">(税込)/月</span></p>
              <p className="mt-4 text-amber-800 h-16">圧倒的な価格で、毎日の学習習慣を身につける。</p>
              <ul className="mt-6 space-y-3 text-left text-amber-800 text-sm flex-grow">
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-amber-400 text-white">✓</span><span><span className="font-bold">「今日の一文」練習し放題</span></span></li>
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-amber-400 text-white">✓</span><span>必須単語2800へのアクセス</span></li>
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-amber-400 text-white">✓</span><span>広告の非表示</span></li>
              </ul>
              <div className="mt-8">
                <Link href="/practice" className="bg-amber-400 text-white font-bold py-3 px-8 rounded-full w-full block transition hover:bg-amber-500">100円で始める</Link>
              </div>
            </div>

            {/* Basic Plan */}
            <div className="plan-card rounded-2xl p-6 flex flex-col bg-white relative">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-orange-400 text-white px-4 py-1 rounded-full text-sm font-bold shadow-lg">おすすめ</div>
              <h3 className="text-2xl font-bold saddle-brown">Basic</h3>
              <p className="mt-2 text-amber-700">復習で定着</p>
              <p className="mt-4 text-5xl font-black saddle-brown">¥480<span className="text-xl font-bold text-amber-700">(税込)/月</span></p>
              <p className="mt-4 text-amber-800 h-16">過去のフレーズも復習して、知識を確実に自分のものに。</p>
              <ul className="mt-6 space-y-3 text-left text-amber-800 text-sm flex-grow">
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-orange-400 text-white">✓</span><span>Starterプランの全機能</span></li>
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-orange-400 text-white">✓</span><span><span className="font-bold">過去の全フレーズ練習し放題</span></span></li>
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-orange-400 text-white">✓</span><span>忘却曲線に基づく復習 (SRS)</span></li>
              </ul>
              <div className="mt-8">
                <Link href="/practice" className="bg-orange-500 text-white font-bold py-3 px-8 rounded-full w-full block transition hover:bg-orange-600">Basicプランで始める</Link>
              </div>
            </div>

            {/* Premium Plan */}
            <div className="plan-card premium-card rounded-2xl p-6 flex flex-col bg-white relative">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-teal-500 text-white px-4 py-1 rounded-full text-sm font-bold shadow-lg whitespace-nowrap">AIパーソナルコーチ</div>
              <h3 className="text-2xl font-bold accent-gradient-text">Premium</h3>
              <p className="mt-2 text-teal-600">弱点克服と発音の完成</p>
              <p className="mt-4 text-5xl font-black saddle-brown">¥980<span className="text-xl font-bold text-amber-700">(税込)/月</span></p>
              <p className="mt-4 text-amber-800 h-16">AIがあなたの弱点を分析し、発音を完成の域まで引き上げる。</p>
              <ul className="mt-6 space-y-3 text-left text-amber-800 text-sm flex-grow">
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-teal-400 text-white">✓</span><span>Basicプランの全機能</span></li>
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-teal-400 text-white">✓</span><span><span className="font-bold">高度な発音分析</span> (イントネーション等)</span></li>
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-teal-400 text-white">✓</span><span><span className="font-bold">ウィークポイント集中ドリル</span></span></li>
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-teal-400 text-white">✓</span><span>カスタムフレーズ練習機能</span></li>
                <li className="flex items-center gap-3"><span className="w-5 h-5 text-xs rounded-full flex items-center justify-center bg-teal-400 text-white">✓</span><span>特別コンテンツへのアクセス</span></li>
              </ul>
              <div className="mt-8">
                <Link href="/practice" className="cta-btn text-white font-bold py-3 px-8 rounded-full w-full block shadow-lg hover:shadow-xl" style={{ transform: 'rotate(0deg)' }}>最高の体験を始める</Link>
              </div>
            </div>
          </div>
          <p className="mt-8 text-amber-600">※全有料プランで、年額払いなら<span className="font-bold">実質2ヶ月分無料！</span> いつでも解約可能です。</p>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 sm:py-24 subtle-bg">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-black saddle-brown">喜びの<span style={{ display: 'inline-block' }}>声</span>が続々！</h2>
            <p className="mt-3 text-amber-700">多くのユーザーが、Speak60で発音の向上を実感しています。</p>
          </div>
          <div className="mt-16 grid md:grid-cols-3 gap-8">
            <div className="card p-6 rounded-xl space-y-4">
              <div className="flex items-center gap-4">
                <img src="https://avataaars.io/?avatarStyle=Circle&topType=ShortHairShortWaved&accessoriesType=Prescription02&hairColor=BrownDark&facialHairType=Blank&clotheType=BlazerShirt&eyeType=Default&eyebrowType=DefaultNatural&mouthType=Smile&skinColor=Light" alt="A.Kさん" className="w-16 h-16 rounded-full border-2 border-amber-300 bg-amber-100" />
                <div>
                  <h4 className="font-bold saddle-brown">A.Kさん (会社員)</h4>
                  <p className="text-sm text-amber-500">★★★★★</p>
                </div>
              </div>
              <p className="text-amber-800">「毎朝の通勤中に60秒だけ。これなら無理なく続けられます。自分の声が客観的に評価されるのが新鮮で、ゲーム感覚で楽しんでいます。」</p>
            </div>
            <div className="card p-6 rounded-xl space-y-4">
              <div className="flex items-center gap-4">
                <img src="https://avataaars.io/?avatarStyle=Circle&topType=LongHairStraight&accessoriesType=Blank&hairColor=BlondeGolden&facialHairType=Blank&clotheType=Hoodie&clotheColor=PastelBlue&eyeType=Happy&eyebrowType=Default&mouthType=Smile&skinColor=Pale" alt="Y.Sさん" className="w-16 h-16 rounded-full border-2 border-amber-300 bg-amber-100" />
                <div>
                  <h4 className="font-bold saddle-brown">Y.Sさん (学生)</h4>
                  <p className="text-sm text-amber-500">★★★★★</p>
                </div>
              </div>
              <p className="text-amber-800">「留学前に発音を矯正したくて始めました。色で間違いを指摘してくれるので、どこを意識すればいいか分かりやすい！月100円は安すぎます。」</p>
            </div>
            <div className="card p-6 rounded-xl space-y-4">
              <div className="flex items-center gap-4">
                <img src="https://avataaars.io/?avatarStyle=Circle&topType=LongHairBob&accessoriesType=Blank&hairColor=Brown&facialHairType=Blank&clotheType=GraphicShirt&clotheColor=Gray01&graphicType=Bear&eyeType=Default&eyebrowType=Default&mouthType=Twinkle&skinColor=Tanned" alt="T.Mさん" className="w-16 h-16 rounded-full border-2 border-amber-300 bg-amber-100" />
                <div>
                  <h4 className="font-bold saddle-brown">T.Mさん (主婦)</h4>
                  <p className="text-sm text-amber-500">★★★★☆</p>
                </div>
              </div>
              <p className="text-amber-800">「子供と一緒に毎日挑戦しています。お手本と聞き比べながら、楽しく英語に触れる良い機会になっています。デザインが可愛くて好きです。」</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 sm:py-24">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-black saddle-brown text-center">よくある質問</h2>
          <div className="mt-12 space-y-6">
            <div className="card rounded-lg p-5">
              <details>
                <summary className="font-bold text-lg cursor-pointer flex justify-between items-center">
                  <span>どのプランを選べばいいですか？</span>
                  <span className="text-2xl text-amber-500">+</span>
                </summary>
                <p className="mt-4 text-amber-800">まずは**Freeプラン**でSpeak60の楽しさを体験してみてください。「毎日続けたい！」と思ったら、**Starterプラン（月100円）**が習慣化の第一歩として最適です。学習を本格化させ、復習を通じて知識を定着させたい方は**Basicプラン**を、AIによるパーソナルコーチングで弱点を克服し、発音を完璧にしたい方は**Premiumプラン**をお選びください。</p>
              </details>
            </div>
            <div className="card rounded-lg p-5">
              <details>
                <summary className="font-bold text-lg cursor-pointer flex justify-between items-center">
                  <span>英語が全くの初心者でも大丈夫ですか？</span>
                  <span className="text-2xl text-amber-500">+</span>
                </summary>
                <p className="mt-4 text-amber-800">はい、もちろんです！Speak60は、英語学習を始めたばかりの初心者の方から、より自然な発音を目指す中級者の方まで、幅広くお使いいただけます。すべてのフレーズに日本語訳と、発音のヒントが付いているので、安心して学習を始められます。</p>
              </details>
            </div>
            <div className="card rounded-lg p-5">
              <details>
                <summary className="font-bold text-lg cursor-pointer flex justify-between items-center">
                  <span>支払い方法は何がありますか？</span>
                  <span className="text-2xl text-amber-500">+</span>
                </summary>
                <p className="mt-4 text-amber-800">クレジットカード（Visa, Mastercard, American Express, JCB）をご利用いただけます。すべてStripeの安全な決済システムを通じて処理されますので、安心してご利用ください。</p>
              </details>
            </div>
            <div className="card rounded-lg p-5">
              <details>
                <summary className="font-bold text-lg cursor-pointer flex justify-between items-center">
                  <span>有料プランの解約はいつでもできますか？</span>
                  <span className="text-2xl text-amber-500">+</span>
                </summary>
                <p className="mt-4 text-amber-800">はい、いつでも簡単に解約手続きが可能です。解約後も、契約期間の終わりまではサービスをご利用いただけます。縛りや違約金などは一切ありませんので、ご安心ください。</p>
              </details>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-20 py-10" style={{ background: 'linear-gradient(to right, #FEF3C7, #FDE68A)' }}>
        <div className="max-w-6xl mx-auto text-center px-4">
          <h2 className="text-3xl md:text-4xl font-black saddle-brown">さあ、あなたの番です。</h2>
          <p className="mt-4 text-lg text-amber-800">たった60秒の小さな一歩が、<br />あなたの未来を大きく変える。</p>
          <div className="mt-8">
            <Link href="#pricing" className="cta-btn text-white font-bold py-4 px-10 rounded-full shadow-xl text-xl">
              今すぐ、最高のスタートを切る
            </Link>
          </div>
          <div className="mt-10 text-sm text-amber-700 space-x-6">
            <Link href="/terms" className="hover:underline">利用規約</Link>
            <Link href="/privacy" className="hover:underline">プライバシーポリシー</Link>
          </div>
          <p className="mt-6 text-xs text-amber-600">&copy; 2025 Speak60. All Rights Reserved.</p>
        </div>
      </footer>
    </>
  )
}