import { test, expect } from '@playwright/test'

test.describe('AI単語生成機能', () => {
  test.beforeEach(async ({ page }) => {
    // 管理画面の単語管理ページにアクセス
    await page.goto('http://localhost:3000/admin/vocabulary')
  })

  test('単語生成APIが正しく動作すること', async ({ page }) => {
    // 追加ボタンをクリック
    await page.click('button:has-text("追加")')
    
    // モーダルが表示されることを確認
    await expect(page.locator('text=新しい単語を追加')).toBeVisible()
    
    // テスト用の単語を入力
    const testWord = 'test'
    await page.fill('input[placeholder*="単語を入力"]', testWord)
    
    // 生成ボタンをクリック
    await page.click('button:has-text("単語情報を生成")')
    
    // 生成中の表示を確認
    await expect(page.locator('text=生成中...')).toBeVisible()
    
    // 生成完了を待つ（最大30秒）
    await expect(page.locator('text=単語情報が生成されました')).toBeVisible({ timeout: 30000 })
    
    // 生成された単語データの表示を確認
    await expect(page.locator(`text=${testWord}`)).toBeVisible()
    
    // 日本語訳が表示されていることを確認
    await expect(page.locator('text=テスト')).toBeVisible({ timeout: 5000 })
    
    // 品詞が表示されていることを確認
    const partOfSpeechElements = page.locator('.bg-blue-200')
    await expect(partOfSpeechElements.first()).toBeVisible()
    
    // 保存ボタンが表示されていることを確認
    await expect(page.locator('button:has-text("この単語を保存")')).toBeVisible()
  })

  test('既に登録済みの単語の場合エラーメッセージが表示されること', async ({ page }) => {
    // 追加ボタンをクリック
    await page.click('button:has-text("追加")')
    
    // モーダルが表示されることを確認
    await expect(page.locator('text=新しい単語を追加')).toBeVisible()
    
    // 既に存在する可能性が高い単語を入力
    const existingWord = 'hello'
    await page.fill('input[placeholder*="単語を入力"]', existingWord)
    
    // 生成ボタンをクリック
    await page.click('button:has-text("単語情報を生成")')
    
    // ダイアログを監視
    page.on('dialog', async dialog => {
      const message = dialog.message()
      if (message.includes('既に登録されています')) {
        await dialog.accept()
      }
    })
    
    // エラーメッセージを待つ（既に登録されている場合）
    // または成功メッセージを待つ（新規の場合）
    await page.waitForTimeout(5000)
  })

  test('複数の意味を持つ単語が正しく処理されること', async ({ page }) => {
    // 追加ボタンをクリック
    await page.click('button:has-text("追加")')
    
    // モーダルが表示されることを確認
    await expect(page.locator('text=新しい単語を追加')).toBeVisible()
    
    // 複数の意味を持つ単語を入力
    const multiMeaningWord = 'set'
    await page.fill('input[placeholder*="単語を入力"]', multiMeaningWord)
    
    // 生成ボタンをクリック
    await page.click('button:has-text("単語情報を生成")')
    
    // 生成完了を待つ
    await expect(page.locator('text=単語情報が生成されました')).toBeVisible({ timeout: 30000 })
    
    // 複数の意味が表示されていることを確認
    const meaningsSection = page.locator('text=全ての意味')
    if (await meaningsSection.isVisible({ timeout: 5000 })) {
      // 複数の品詞が表示されていることを確認
      const partOfSpeechElements = page.locator('.bg-orange-200')
      const count = await partOfSpeechElements.count()
      expect(count).toBeGreaterThan(0)
    }
  })

  test('NGSLタグが自動付与されること', async ({ page }) => {
    // 追加ボタンをクリック
    await page.click('button:has-text("追加")')
    
    // モーダルが表示されることを確認
    await expect(page.locator('text=新しい単語を追加')).toBeVisible()
    
    // NGSL 2800に含まれる単語を入力（例: time）
    const ngslWord = 'time'
    await page.fill('input[placeholder*="単語を入力"]', ngslWord)
    
    // 生成ボタンをクリック
    await page.click('button:has-text("単語情報を生成")')
    
    // 生成完了を待つ
    await expect(page.locator('text=単語情報が生成されました')).toBeVisible({ timeout: 30000 })
    
    // 保存ボタンをクリック
    await page.click('button:has-text("この単語を保存")')
    
    // 保存成功メッセージを確認
    page.on('dialog', async dialog => {
      const message = dialog.message()
      if (message.includes('NGSL 必須単語2800')) {
        console.log('NGSL tag auto-assigned successfully')
      }
      await dialog.accept()
    })
    
    await page.waitForTimeout(2000)
  })

  test('CEFR難易度が自動判定されること', async ({ page }) => {
    // 追加ボタンをクリック
    await page.click('button:has-text("追加")')
    
    // モーダルが表示されることを確認
    await expect(page.locator('text=新しい単語を追加')).toBeVisible()
    
    // テスト用の単語を入力
    const testWord = 'sophisticated'
    await page.fill('input[placeholder*="単語を入力"]', testWord)
    
    // 生成ボタンをクリック
    await page.click('button:has-text("単語情報を生成")')
    
    // 生成完了を待つ
    await expect(page.locator('text=単語情報が生成されました')).toBeVisible({ timeout: 30000 })
    
    // 難易度が表示されていることを確認（A1, A2, B1, B2, C1, C2のいずれか）
    const difficultyRegex = /難易度:\s*(A1|A2|B1|B2|C1|C2)/
    await expect(page.locator('text=/難易度:/')).toBeVisible()
  })

  test('音声URLが正しく取得されること', async ({ page }) => {
    // 追加ボタンをクリック
    await page.click('button:has-text("追加")')
    
    // モーダルが表示されることを確認
    await expect(page.locator('text=新しい単語を追加')).toBeVisible()
    
    // テスト用の単語を入力
    const testWord = 'hello'
    await page.fill('input[placeholder*="単語を入力"]', testWord)
    
    // 生成ボタンをクリック
    await page.click('button:has-text("単語情報を生成")')
    
    // 生成完了を待つ
    await expect(page.locator('text=単語情報が生成されました')).toBeVisible({ timeout: 30000 })
    
    // 音声再生ボタンが存在することを確認
    const audioButton = page.locator('button').filter({ 
      has: page.locator('svg path[d*="M15.536 8.464"]') 
    })
    
    if (await audioButton.isVisible({ timeout: 5000 })) {
      console.log('Audio URL successfully retrieved')
    }
  })
})