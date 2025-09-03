const { chromium } = require('playwright');

async function testModalDuplicateFix() {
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
    console.log('🚀 Starting modal duplicate fix test...');
    
    // Navigate to vocabulary page
    console.log('📍 Navigating to vocabulary page...');
    const response = await page.goto('http://localhost:3004/vocabulary', { 
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });
    
    console.log(`📡 Response status: ${response.status()}`);
    
    // Wait for page to load completely
    await page.waitForTimeout(3000);
    
    // Test with "set" word which has multiple definitions
    console.log('🔍 Searching for "set" word...');
    await page.fill('input[placeholder*="単語や意味で検索"]', 'set');
    await page.waitForTimeout(1000);
    
    const filteredCards = await page.locator('[class*="card-container"][class*="cursor-pointer"]').count();
    console.log(`📦 Cards after search "set": ${filteredCards}`);
    
    if (filteredCards > 0) {
      console.log('🔍 Opening "set" word modal...');
      await page.locator('[class*="card-container"][class*="cursor-pointer"]').first().click();
      await page.waitForTimeout(2000);
      
      const modal = await page.locator('.fixed.inset-0.bg-black.bg-opacity-50').count();
      console.log(`📝 Modal opened: ${modal > 0}`);
      
      if (modal > 0) {
        // Check for the new unified structure
        const meaningsSection = await page.locator('h3:has-text("意味")').count();
        console.log(`📋 Meanings section found: ${meaningsSection > 0}`);
        
        // Count part of speech groups
        const partOfSpeechTags = await page.locator('.bg-amber-100.px-3.py-1.rounded-lg').count();
        console.log(`🏷️ Part of speech groups: ${partOfSpeechTags}`);
        
        // Count definition items (should not have duplicates)
        const definitionItems = await page.locator('.border-l-4.border-amber-200.pl-4').count();
        console.log(`📝 Definition items: ${definitionItems}`);
        
        // Check for inline examples
        const inlineExamples = await page.locator('.mt-2.bg-gray-50.p-3.rounded-lg').count();
        console.log(`💬 Inline example cards: ${inlineExamples}`);
        
        // Extract definition texts to check for duplicates
        const definitionTexts = await page.locator('.border-l-4.border-amber-200.pl-4 > p.text-amber-800').allTextContents();
        console.log(`📝 Total definitions extracted: ${definitionTexts.length}`);
        
        // Check for duplicates
        const uniqueDefinitions = [...new Set(definitionTexts)];
        const hasDuplicates = definitionTexts.length !== uniqueDefinitions.length;
        
        console.log(`🔍 Duplicate check:`);
        console.log(`   - Total definitions: ${definitionTexts.length}`);
        console.log(`   - Unique definitions: ${uniqueDefinitions.length}`);
        console.log(`   - Has duplicates: ${hasDuplicates}`);
        
        if (!hasDuplicates) {
          console.log('✅ SUCCESS: No duplicate definitions found!');
        } else {
          console.log('❌ FAILURE: Duplicate definitions still exist');
          console.log('Definitions:', definitionTexts);
        }
        
        // Take screenshot of the updated modal
        await page.screenshot({ path: 'modal-duplicate-fix-test.png', fullPage: true });
        console.log('📸 Screenshot saved: modal-duplicate-fix-test.png');
        
        // Test different words to ensure consistency
        await page.locator('button', { hasText: '×' }).click();
        await page.waitForTimeout(1000);
        
        // Clear search and try "test" word
        await page.fill('input[placeholder*="単語や意味で検索"]', '');
        await page.waitForTimeout(500);
        await page.fill('input[placeholder*="単語や意味で検索"]', 'test');
        await page.waitForTimeout(1000);
        
        const testCards = await page.locator('[class*="card-container"][class*="cursor-pointer"]').count();
        if (testCards > 0) {
          console.log('🔍 Testing "test" word modal...');
          await page.locator('[class*="card-container"][class*="cursor-pointer"]').first().click();
          await page.waitForTimeout(2000);
          
          const testDefinitionItems = await page.locator('.border-l-4.border-amber-200.pl-4').count();
          console.log(`📝 "test" word definition items: ${testDefinitionItems}`);
          
          await page.screenshot({ path: 'modal-test-word.png', fullPage: true });
          console.log('📸 Screenshot saved for "test" word: modal-test-word.png');
        }
      }
    }
    
    console.log('✅ Modal duplicate fix test completed');
    
  } catch (error) {
    console.error('❌ Test error:', error);
    await page.screenshot({ path: 'modal-duplicate-fix-error.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

testModalDuplicateFix();