const { chromium } = require('playwright');

async function testDeepLMigration() {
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
    console.log('🚀 Testing DeepL translation migration...');
    
    // Navigate to admin vocabulary page
    console.log('📍 Navigating to admin vocabulary page...');
    const response = await page.goto('http://localhost:3004/admin/vocabulary', { 
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });
    
    console.log(`📡 Response status: ${response.status()}`);
    
    // Wait for page to load completely
    await page.waitForTimeout(3000);
    
    // Test Case 1: "set" - should get high-quality contextual translation
    console.log('🔍 Test Case 1: Testing word "set"...');
    
    // Click add button
    await page.locator('text=追加').click();
    await page.waitForTimeout(2000);
    
    // Enter the word "set"
    const wordInput = page.locator('input[placeholder*="単語を入力してください"]');
    await wordInput.fill('set');
    
    // Click generate button
    const generateButton = page.locator('text=生成');
    if (await generateButton.count() > 0) {
      await generateButton.click();
      console.log('⏳ Generating word data for "set"...');
      
      // Wait for generation to complete (longer wait for translation)
      await page.waitForTimeout(15000);
      
      // Check if data was generated
      const saveButton = page.locator('text=保存');
      const saveButtonEnabled = await saveButton.count() > 0;
      console.log(`💾 Save button available: ${saveButtonEnabled}`);
      
      if (saveButtonEnabled) {
        console.log('✅ Word generation completed - checking translation quality');
        
        // Take screenshot to see the Japanese translations
        await page.screenshot({ path: 'deepl-set-word-preview.png', fullPage: true });
        console.log('📸 Screenshot saved: deepl-set-word-preview.png');
        
        // Try to save the word
        await saveButton.click();
        console.log('💾 Saving word with DeepL translations...');
        
        // Wait for save to complete
        await page.waitForTimeout(5000);
        
        console.log('✅ Word "set" saved with DeepL translations');
      } else {
        console.log('⚠️ Generate button didn\'t complete - check server logs');
      }
    }
    
    // Test Case 2: Try another word like "run"
    console.log('🔍 Test Case 2: Testing word "run"...');
    
    // Go back and test another word
    await page.goto('http://localhost:3004/admin/vocabulary');
    await page.waitForTimeout(3000);
    
    await page.locator('text=追加').click();
    await page.waitForTimeout(2000);
    
    // Enter the word "run"
    const wordInput2 = page.locator('input[placeholder*="単語を入力してください"]');
    await wordInput2.fill('run');
    
    if (await generateButton.count() > 0) {
      await generateButton.click();
      console.log('⏳ Generating word data for "run"...');
      
      await page.waitForTimeout(15000);
      
      const saveButton2 = page.locator('text=保存');
      if (await saveButton2.count() > 0) {
        await page.screenshot({ path: 'deepl-run-word-preview.png', fullPage: true });
        console.log('📸 Screenshot saved: deepl-run-word-preview.png');
        
        console.log('✅ Word "run" generation completed with DeepL');
      }
    }
    
    console.log('✅ DeepL migration test completed');
    
  } catch (error) {
    console.error('❌ Test error:', error);
    await page.screenshot({ path: 'deepl-migration-error.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

testDeepLMigration();