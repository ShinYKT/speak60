const { chromium } = require('playwright');

async function testNonNGSLWord() {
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
    console.log('🚀 Testing non-NGSL word to ensure no false tagging...');
    
    // Navigate to admin vocabulary page
    console.log('📍 Navigating to admin vocabulary page...');
    const response = await page.goto('http://localhost:3004/admin/vocabulary', { 
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });
    
    console.log(`📡 Response status: ${response.status()}`);
    
    // Wait for page to load completely
    await page.waitForTimeout(3000);
    
    // Test Case: Non-NGSL word "xylophone" (should NOT get auto-tagged)
    console.log('🔍 Testing non-NGSL word "xylophone"...');
    
    // Click add button
    await page.locator('text=追加').click();
    await page.waitForTimeout(2000);
    
    // Enter non-NGSL word
    const wordInput = page.locator('input[placeholder*="単語を入力してください"]');
    await wordInput.fill('xylophone');
    
    // Click generate button
    const generateButton = page.locator('text=生成');
    if (await generateButton.count() > 0) {
      await generateButton.click();
      console.log('⏳ Generating word data for xylophone...');
      
      // Wait for generation to complete
      await page.waitForTimeout(10000);
      
      // Check if data was generated
      const saveButton = page.locator('text=保存');
      const saveButtonEnabled = await saveButton.count() > 0;
      console.log(`💾 Save button available: ${saveButtonEnabled}`);
      
      if (saveButtonEnabled) {
        // Save the word
        await saveButton.click();
        console.log('💾 Saving non-NGSL word...');
        
        // Wait for save to complete
        await page.waitForTimeout(5000);
        
        console.log('✅ Word "xylophone" saved - check server logs for NGSL tagging (should show "not in NGSL")');
      }
    }
    
    // Take screenshot
    await page.screenshot({ path: 'non-ngsl-word-test.png', fullPage: true });
    console.log('📸 Screenshot saved: non-ngsl-word-test.png');
    
    console.log('✅ Non-NGSL word test completed');
    
  } catch (error) {
    console.error('❌ Test error:', error);
    await page.screenshot({ path: 'non-ngsl-word-error.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

testNonNGSLWord();