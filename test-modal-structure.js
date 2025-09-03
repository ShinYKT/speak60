const { chromium } = require('playwright');

async function testModalStructure() {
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
    console.log('🚀 Starting modal structure test...');
    
    // Navigate to vocabulary page
    console.log('📍 Navigating to vocabulary page...');
    const response = await page.goto('http://localhost:3004/vocabulary', { 
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });
    
    console.log(`📡 Response status: ${response.status()}`);
    
    // Wait for page to load completely
    await page.waitForTimeout(3000);
    
    // Check for vocabulary cards
    const vocabularyCards = await page.locator('[class*="card-container"][class*="cursor-pointer"]').count();
    console.log(`📦 Vocabulary cards found: ${vocabularyCards}`);
    
    if (vocabularyCards > 0) {
      console.log('🔍 Opening modal...');
      // Click on the first word card
      await page.locator('[class*="card-container"][class*="cursor-pointer"]').first().click();
      await page.waitForTimeout(2000);
      
      const modal = await page.locator('.fixed.inset-0.bg-black.bg-opacity-50').count();
      console.log(`📝 Modal opened: ${modal > 0}`);
      
      if (modal > 0) {
        // Check new structure
        const meaningsSection = await page.locator('h3:has-text("意味")').count();
        const examplesSection = await page.locator('h3:has-text("例文")').count();
        
        console.log(`📋 Meanings section found: ${meaningsSection > 0}`);
        console.log(`📋 Examples section found: ${examplesSection > 0}`);
        
        // Check for part of speech groupings in meanings
        const partOfSpeechTags = await page.locator('.bg-amber-100.px-3.py-1.rounded-lg').count();
        console.log(`🏷️ Part of speech tags found: ${partOfSpeechTags}`);
        
        // Check for bullet points in meanings
        const bulletPoints = await page.locator('span:has-text("•")').count();
        console.log(`📝 Definition bullet points: ${bulletPoints}`);
        
        // Check for example cards in examples section
        const exampleCards = await page.locator('.bg-gray-50.p-3.rounded-lg').count();
        console.log(`💬 Example cards found: ${exampleCards}`);
        
        // Check content structure
        const italicExamples = await page.locator('p.italic').count();
        const japaneseTranslations = await page.locator('p.text-amber-700').count();
        
        console.log(`📝 Italic English examples: ${italicExamples}`);
        console.log(`🇯🇵 Japanese translations: ${japaneseTranslations}`);
        
        // Take screenshot of the modal
        await page.screenshot({ path: 'modal-new-structure.png', fullPage: true });
        console.log('📸 Screenshot saved: modal-new-structure.png');
        
        // Test different word if available
        await page.locator('button', { hasText: '×' }).click();
        await page.waitForTimeout(1000);
        
        // Try "set" word if it exists
        const searchInput = page.locator('input[placeholder*="単語や意味で検索"]');
        await searchInput.fill('set');
        await page.waitForTimeout(1000);
        
        const filteredCards = await page.locator('[class*="card-container"][class*="cursor-pointer"]').count();
        if (filteredCards > 0) {
          console.log('🔍 Testing "set" word modal...');
          await page.locator('[class*="card-container"][class*="cursor-pointer"]').first().click();
          await page.waitForTimeout(2000);
          
          const partOfSpeechMultiple = await page.locator('.bg-amber-100.px-3.py-1.rounded-lg').count();
          console.log(`🏷️ Multiple part of speech sections for "set": ${partOfSpeechMultiple}`);
          
          // Take screenshot of set word
          await page.screenshot({ path: 'modal-set-word.png', fullPage: true });
          console.log('📸 Screenshot saved for "set" word: modal-set-word.png');
        }
      }
    }
    
    console.log('✅ Modal structure test completed successfully');
    
  } catch (error) {
    console.error('❌ Test error:', error);
    await page.screenshot({ path: 'modal-structure-error.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

testModalStructure();