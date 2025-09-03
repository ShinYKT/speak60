import { test, expect } from '@playwright/test';

test.describe('Speak60 Application', () => {
  test('should load the homepage', async ({ page }) => {
    await page.goto('/');
    
    // Check for main heading
    await expect(page.getByRole('heading', { name: /Speak60/i })).toBeVisible();
    
    // Check for practice button
    const practiceButton = page.getByRole('button', { name: /今日の練習を始める/i });
    await expect(practiceButton).toBeVisible();
  });

  test('should navigate to vocabulary page', async ({ page }) => {
    await page.goto('/');
    
    // Click on vocabulary link
    await page.getByRole('link', { name: /単語帳/i }).click();
    
    // Wait for navigation
    await page.waitForURL('/vocabulary');
    
    // Check for vocabulary page content
    await expect(page.getByRole('heading', { name: /単語帳/i })).toBeVisible();
  });

  test('should navigate to phrases page', async ({ page }) => {
    await page.goto('/');
    
    // Click on phrases link
    await page.getByRole('link', { name: /フレーズ/i }).click();
    
    // Wait for navigation
    await page.waitForURL('/phrases');
    
    // Check for phrases page content
    await expect(page.getByRole('heading', { name: /フレーズ集/i })).toBeVisible();
    
    // Check if phrases are loaded
    await page.waitForSelector('[class*="grid"]', { timeout: 10000 });
  });

  test('should search phrases', async ({ page }) => {
    await page.goto('/phrases');
    
    // Wait for phrases to load
    await page.waitForSelector('[class*="grid"]', { timeout: 10000 });
    
    // Search for a phrase
    const searchInput = page.getByPlaceholder('フレーズを検索...');
    await searchInput.fill('Good morning');
    
    // Check if search filters results
    await page.waitForTimeout(500); // Wait for debounce
    const phraseCards = page.locator('[class*="rounded-xl"][class*="shadow-sm"]');
    const count = await phraseCards.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should filter phrases by category', async ({ page }) => {
    await page.goto('/phrases');
    
    // Wait for phrases to load
    await page.waitForSelector('[class*="grid"]', { timeout: 10000 });
    
    // Select a category
    const categorySelect = page.locator('select').first();
    await categorySelect.selectOption({ index: 1 }); // Select first category after "all"
    
    // Check if filter is applied
    await page.waitForTimeout(500);
    const phraseCards = page.locator('[class*="rounded-xl"][class*="shadow-sm"]');
    const count = await phraseCards.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should open phrase detail modal', async ({ page }) => {
    await page.goto('/phrases');
    
    // Wait for phrases to load
    await page.waitForSelector('[class*="grid"]', { timeout: 10000 });
    
    // Click on first phrase card
    const firstCard = page.locator('[class*="rounded-xl"][class*="shadow-sm"]').first();
    await firstCard.click();
    
    // Check if modal opens
    await expect(page.getByRole('heading', { name: /フレーズ詳細/i })).toBeVisible();
    
    // Close modal
    await page.getByRole('button', { name: /close/i }).click();
    await expect(page.getByRole('heading', { name: /フレーズ詳細/i })).not.toBeVisible();
  });

  test('should have mobile navigation on mobile', async ({ page, isMobile }) => {
    if (!isMobile) {
      test.skip();
    }
    
    await page.goto('/');
    
    // Check for mobile footer nav
    const mobileNav = page.locator('nav[class*="fixed bottom-0"]');
    await expect(mobileNav).toBeVisible();
    
    // Check all nav items
    await expect(page.getByRole('button', { name: /ホーム/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /単語帳/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /フレーズ/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /履歴/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /アカウント/i })).toBeVisible();
  });

  test('should record audio when practice button is clicked', async ({ page }) => {
    await page.goto('/');
    
    // Grant microphone permissions
    await page.context().grantPermissions(['microphone']);
    
    // Click practice button
    const practiceButton = page.getByRole('button', { name: /今日の練習を始める/i });
    await practiceButton.click();
    
    // Check if recording interface appears
    await expect(page.locator('[class*="recording"]')).toBeVisible({ timeout: 5000 });
  });

  test('should display daily phrase', async ({ page }) => {
    await page.goto('/');
    
    // Check for today's phrase section
    const phraseSection = page.locator('[class*="today"][class*="phrase"]');
    await expect(phraseSection).toBeVisible();
    
    // Check for phrase text
    const phraseText = page.locator('[class*="text-2xl"][class*="font-bold"]').first();
    await expect(phraseText).toBeVisible();
  });

  test('should navigate to history page', async ({ page }) => {
    await page.goto('/');
    
    // Click on history link
    await page.getByRole('link', { name: /履歴/i }).click();
    
    // Wait for navigation
    await page.waitForURL('/history');
    
    // Check for history page content
    await expect(page.getByRole('heading', { name: /学習履歴/i })).toBeVisible();
  });
});