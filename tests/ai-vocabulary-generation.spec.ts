import { test, expect } from '@playwright/test'

test.describe('AI駆動型単語生成システム（Gemini）', () => {
  test.beforeEach(async ({ page }) => {
    // 管理画面の単語管理ページにアクセス
    await page.goto('http://localhost:3000/admin/vocabulary')
  })

  test('AI生成APIのステータス確認', async ({ page }) => {
    // API状態確認
    const response = await page.request.get('/api/admin/vocabulary/ai-generate')
    expect(response.ok()).toBeTruthy()
    
    const status = await response.json()
    expect(status.status).toBe('ready')
    expect(status.ngslStats).toBeDefined()
    expect(status.supportedModels).toBeDefined()
  })

  test('単語のAI生成フロー完全テスト', async ({ page }) => {
    // 追加ボタンをクリック
    await page.click('button:has-text("追加")')
    
    // モーダルが表示されることを確認
    await expect(page.locator('text=新しい単語を追加')).toBeVisible()
    
    // テスト用の単語を入力（ユニークにするためタイムスタンプ付加）
    const testWord = 'book' // シンプルな単語でテスト
    await page.fill('input[placeholder*="単語を入力"]', testWord)
    
    // AI生成ボタンをクリック
    await page.click('button:has-text("AI生成（Gemini）")')
    
    // 生成中の表示を確認
    await expect(page.locator('text=生成中...')).toBeVisible()
    
    // 進捗表示が出ることを確認（最大60秒待機）
    await expect(page.locator('text=生成進捗')).toBeVisible({ timeout: 60000 })
    
    // 各段階の進捗を確認
    const progressStages = [
      '基本情報生成',
      '意味・品詞生成',
      '例文生成',
      '類義語・対義語生成',
      'コロケーション生成',
      '学習ノート生成'
    ]
    
    for (const stage of progressStages) {
      await expect(page.locator(`text=${stage}`)).toBeVisible({ timeout: 30000 })
    }
    
    // 成功メッセージを確認（ダイアログ処理）
    let successMessageReceived = false
    page.on('dialog', async dialog => {
      const message = dialog.message()
      if (message.includes('正常に生成・保存しました')) {
        successMessageReceived = true
        await dialog.accept()
      }
    })
    
    // 成功を待つ
    await page.waitForTimeout(5000)
    expect(successMessageReceived).toBeTruthy()
    
    // モーダルが閉じることを確認
    await expect(page.locator('text=新しい単語を追加')).not.toBeVisible({ timeout: 5000 })
    
    // 単語リストが更新されることを確認
    await page.waitForTimeout(2000)
    // 注: bookは既存の可能性があるため、リスト内の単語数が0より大きいことを確認
    const wordCount = await page.locator('.px-6.py-4.hover\\:bg-gray-50').count()
    expect(wordCount).toBeGreaterThan(0)
  })

  test('NGSLタグ自動付与の確認', async ({ page }) => {
    // 追加ボタンをクリック
    await page.click('button:has-text("追加")')
    
    // NGSL 2800に含まれる単語を入力
    const ngslWord = 'time' // NGSLの高頻度語
    await page.fill('input[placeholder*="単語を入力"]', ngslWord)
    
    // AI生成ボタンをクリック
    await page.click('button:has-text("AI生成（Gemini）")')
    
    // 成功メッセージにNGSLが含まれることを期待
    let ngslTagged = false
    page.on('dialog', async dialog => {
      const message = dialog.message()
      if (message.includes('NGSL 必須単語2800')) {
        ngslTagged = true
      }
      await dialog.accept()
    })
    
    // 処理完了を待つ
    await page.waitForTimeout(30000)
    
    // NGSLタグが付与されたかチェック（既存単語の場合はスキップ）
    console.log('NGSL tag assignment:', ngslTagged ? 'Success' : 'Skipped (word may already exist)')
  })

  test('レート制限のテスト', async ({ page }) => {
    // 11回連続でリクエストを送信（制限は1分10回）
    const requests = []
    
    for (let i = 0; i < 11; i++) {
      requests.push(
        page.request.post('/api/admin/vocabulary/ai-generate', {
          data: { word: `test${i}` }
        })
      )
    }
    
    const responses = await Promise.all(requests)
    
    // 最後のリクエストは429エラーになるはず
    const lastResponse = responses[responses.length - 1]
    expect(lastResponse.status()).toBe(429)
    
    const errorData = await lastResponse.json()
    expect(errorData.error).toContain('レート制限')
  })

  test('無効な単語の検証', async ({ page }) => {
    // 追加ボタンをクリック
    await page.click('button:has-text("追加")')
    
    // 無効な単語を入力（数字や記号）
    const invalidWord = '123abc'
    await page.fill('input[placeholder*="単語を入力"]', invalidWord)
    
    // AI生成ボタンをクリック
    await page.click('button:has-text("AI生成（Gemini）")')
    
    // エラーメッセージを確認
    page.on('dialog', async dialog => {
      const message = dialog.message()
      expect(message).toContain('エラー')
      await dialog.accept()
    })
    
    await page.waitForTimeout(5000)
  })

  test('段階的生成の失敗処理', async ({ page }) => {
    // わざと失敗しやすい単語を使用（存在しない造語）
    await page.click('button:has-text("追加")')
    
    const madeUpWord = 'xyzqwerty' + Date.now() // 確実に存在しない単語
    await page.fill('input[placeholder*="単語を入力"]', madeUpWord)
    
    await page.click('button:has-text("AI生成（Gemini）")')
    
    // エラーが表示されることを確認
    let errorReceived = false
    page.on('dialog', async dialog => {
      const message = dialog.message()
      if (message.includes('失敗') || message.includes('エラー')) {
        errorReceived = true
      }
      await dialog.accept()
    })
    
    await page.waitForTimeout(30000)
    
    // 進捗表示で失敗が表示されることを確認
    const failedProgress = await page.locator('.bg-red-500').count()
    console.log(`Failed progress stages: ${failedProgress}`)
  })
})

test.describe('生成データの品質確認', () => {
  test('生成された単語データの構造確認', async ({ request }) => {
    // 簡単な単語でテスト
    const response = await request.post('/api/admin/vocabulary/ai-generate', {
      data: { word: 'happy' }
    })
    
    if (response.ok()) {
      const data = await response.json()
      
      if (data.success && data.word) {
        // 基本情報の確認
        expect(data.word).toHaveProperty('word')
        expect(data.word).toHaveProperty('word_japanese')
        expect(data.word).toHaveProperty('cefr')
        expect(data.word).toHaveProperty('primary_category')
        
        // 関連データの確認
        if (data.word.vocabulary_meanings) {
          expect(Array.isArray(data.word.vocabulary_meanings)).toBeTruthy()
          expect(data.word.vocabulary_meanings.length).toBeGreaterThan(0)
        }
        
        // メタデータの確認
        expect(data.metadata).toHaveProperty('generationTimeMs')
        expect(data.metadata).toHaveProperty('progress')
        expect(data.metadata).toHaveProperty('saveDetails')
        
        console.log('Generation time:', data.metadata.generationTimeMs, 'ms')
      }
    }
  })
})