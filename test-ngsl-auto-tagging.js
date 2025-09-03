const { chromium } = require('playwright');

async function testNGSLAutoTagging() {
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
    console.log('🚀 Testing NGSL auto-tagging functionality...');
    
    // Navigate to admin vocabulary page
    console.log('📍 Navigating to admin vocabulary page...');
    const response = await page.goto('http://localhost:3004/admin/vocabulary', { 
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });
    
    console.log(`📡 Response status: ${response.status()}`);
    
    // Wait for page to load completely
    await page.waitForTimeout(3000);
    
    // Test Case 1: NGSL word "and" (should get auto-tagged)
    console.log('🔍 Test Case 1: Testing NGSL word "and"...');
    
    // Click add button
    await page.locator('text=追加').click();
    await page.waitForTimeout(2000);
    
    // Enter NGSL word
    const wordInput = page.locator('input[placeholder*="単語を入力してください"]');
    await wordInput.fill('and');
    
    // Click generate button
    const generateButton = page.locator('text=生成');
    if (await generateButton.count() > 0) {
      await generateButton.click();
      console.log('⏳ Generating word data...');
      
      // Wait for generation to complete
      await page.waitForTimeout(10000);
      
      // Check if data was generated
      const saveButton = page.locator('text=保存');
      const saveButtonEnabled = await saveButton.count() > 0;
      console.log(`💾 Save button available: ${saveButtonEnabled}`);
      
      if (saveButtonEnabled) {
        // Save the word
        await saveButton.click();
        console.log('💾 Saving word with NGSL auto-tagging...');
        
        // Wait for save to complete
        await page.waitForTimeout(5000);
        
        // Check server logs to see if NGSL tagging worked
        console.log('✅ Word "and" saved - check server logs for NGSL tagging');
      }
    } else {
      console.log('⚠️ Generate button not found, trying manual input');
    }
    
    // Go back to main page to check if tag was applied
    await page.goto('http://localhost:3004/admin/vocabulary');
    await page.waitForTimeout(3000);
    
    // Search for the word we just added
    const searchInput = page.locator('input[placeholder*="単語を検索"]');
    if (await searchInput.count() > 0) {
      await searchInput.fill('and');
      await page.waitForTimeout(2000);
      
      // Check if the word shows up with NGSL tag
      const wordCards = await page.locator('[class*="bg-white"][class*="border"]').count();
      console.log(`📦 Word cards after search "and": ${wordCards}`);
      
      if (wordCards > 0) {
        // Check for NGSL tag
        const ngslTags = await page.locator('text=必須単語2800, text=NGSL').count();
        console.log(`🏷️ NGSL tags found on "and": ${ngslTags}`);
        
        if (ngslTags > 0) {
          console.log('✅ SUCCESS: NGSL auto-tagging worked for "and"!');
        } else {
          console.log('❌ FAILURE: No NGSL tag found for "and"');
        }
      }
    }
    
    // Take screenshot
    await page.screenshot({ path: 'ngsl-auto-tagging-test.png', fullPage: true });
    console.log('📸 Screenshot saved: ngsl-auto-tagging-test.png');
    
    console.log('✅ NGSL auto-tagging test completed');
    
  } catch (error) {
    console.error('❌ Test error:', error);
    await page.screenshot({ path: 'ngsl-auto-tagging-error.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

testNGSLAutoTagging();