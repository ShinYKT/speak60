import { test, expect } from '@playwright/test'

test('logged-in user is redirected to /practice and sees logout + data', async ({ page }) => {
  // TEST_FAKE_AUTH=1 によりサーバは常にログイン済みとして扱う
  const resp = await page.goto('http://localhost:3000/')
  // いったん遷移してから実URLを確認
  await page.waitForURL('**/practice')

  // ヘッダー: ログイン/新規登録が出ていないことを確認
  await expect(page.getByRole('link', { name: 'ログイン' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: '新規登録' })).toHaveCount(0)

  // ログアウトボタンが見える
  await expect(page.getByRole('button', { name: 'ログアウト' })).toBeVisible()

  // 学習データの読み込みが完了（スタブのフレーズが表示されることを期待）
  await expect(page.getByText('今日のレッスンを始める')).toBeVisible()
})

test('logged-in user cannot access auth pages', async ({ page }) => {
  await page.goto('http://localhost:3000/auth/login')
  await page.waitForURL('**/practice')

  await page.goto('http://localhost:3000/auth/signup')
  await page.waitForURL('**/practice')
})

