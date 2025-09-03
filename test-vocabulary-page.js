const { chromium } = require('playwright');

async function testVocabularyPage() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Enable console logs
  page.on('console', msg => {
    console.log(`🌐 Browser Console [${msg.type()}]:`, msg.text());
  });
  page.on('pageerror', error => {
    console.log(`❌ Page Error:`, error.message);
  });
  
  try {
    console.log('🚀 Starting vocabulary page functionality test...');
    
    // Navigate to vocabulary page
    console.log('📍 Navigating to vocabulary page...');
    const response = await page.goto('http://localhost:3004/vocabulary', { 
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });
    
    console.log(`📡 Response status: ${response.status()}`);
    
    // Wait for page to load completely
    await page.waitForTimeout(3000);
    
    // Check for error states first
    const errorMessages = await page.locator('text=エラー').count();
    if (errorMessages > 0) {
      console.log('❌ Error state detected on page');
      return;
    }
    
    // Check page title and header
    const title = await page.title();
    console.log(`📄 Page title: ${title}`);
    
    const header = await page.locator('text=英単語帳').count();
    console.log(`📋 Vocabulary header found: ${header > 0}`);
    
    // Check for loading state completion
    const loadingSpinner = await page.locator('.animate-spin').count();
    if (loadingSpinner > 0) {
      console.log('⏳ Still loading, waiting...');
      await page.waitForTimeout(5000);
    }
    
    // Check for vocabulary cards
    await page.waitForTimeout(2000);
    const vocabularyCards = await page.locator('[class*="card-container"][class*="cursor-pointer"]').count();
    console.log(`📦 Vocabulary cards found: ${vocabularyCards}`);
    
    // Check search functionality
    const searchInput = await page.locator('input[placeholder*="単語や意味で検索"]').count();
    console.log(`🔍 Search input found: ${searchInput > 0}`);
    
    if (searchInput > 0) {
      console.log('🔍 Testing search functionality...');
      await page.fill('input[placeholder*="単語や意味で検索"]', 'set');
      await page.waitForTimeout(1000);
      
      const filteredCards = await page.locator('[class*="card-container"][class*="cursor-pointer"]').count();
      console.log(`📦 Cards after search "set": ${filteredCards}`);
    }
    
    // Test modal functionality
    if (vocabularyCards > 0) {
      console.log('🔍 Testing modal functionality...');
      await page.locator('[class*="card-container"][class*="cursor-pointer"]').first().click();
      await page.waitForTimeout(2000);
      
      const modal = await page.locator('.fixed.inset-0.bg-black.bg-opacity-50').count();
      console.log(`📝 Modal opened: ${modal > 0}`);
      
      if (modal > 0) {
        // Check modal content
        const modalTitle = await page.locator('.fixed.inset-0 h2').count();
        const partOfSpeech = await page.locator('.px-2.py-1.bg-amber-200').count();
        const definition = await page.locator('.pl-4.border-l-4.border-amber-300').count();
        
        console.log(`📝 Modal content - Title: ${modalTitle > 0}, Part of Speech: ${partOfSpeech > 0}, Definition: ${definition > 0}`);
        
        // Close modal
        await page.locator('button', { hasText: '×' }).click();
        await page.waitForTimeout(1000);
      }
    }
    
    // Take screenshot
    await page.screenshot({ path: 'vocabulary-page-test.png', fullPage: true });
    console.log('📸 Screenshot saved: vocabulary-page-test.png');
    
    console.log('✅ Vocabulary page test completed successfully');
    
  } catch (error) {
    console.error('❌ Test error:', error);
    await page.screenshot({ path: 'vocabulary-page-error.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

testVocabularyPage();