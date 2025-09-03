const { chromium } = require('playwright');

async function testSetGeneration() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Enable console logs
  page.on('console', msg => console.log(`🌐 Browser Console [${msg.type()}]:`, msg.text()));
  page.on('pageerror', error => console.log(`❌ Page Error:`, error.message));
  
  try {
    console.log('🚀 Starting "set" word generation test...');
    
    // Navigate to admin vocabulary page
    console.log('📍 Navigating to admin vocabulary page...');
    await page.goto('http://localhost:3000/admin/vocabulary', { 
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });
    
    // Wait for page to load completely
    await page.waitForTimeout(3000);
    
    // Check if vocabulary management section exists
    const vocabularySection = await page.locator('text=単語管理').count();
    if (vocabularySection > 0) {
      console.log('✅ Vocabulary management section found');
    } else {
      console.log('❌ Vocabulary management section not found');
      return;
    }
    
    // Click the add button
    console.log('🖱️ Clicking add new word button...');
    await page.click('text=追加');
    await page.waitForTimeout(1000);
    
    // Check if modal opens
    const modal = await page.locator('text=新しい単語を追加').count();
    if (modal > 0) {
      console.log('✅ Add word modal opened');
      
      // Input the word "set"
      console.log('📝 Entering the word "set"...');
      await page.fill('input[placeholder*="単語を入力"]', 'set');
      
      // Click generate button
      console.log('🔄 Clicking generate button...');
      await page.click('text=単語情報を生成');
      
      // Wait for generation with longer timeout
      console.log('⏳ Waiting for word generation (up to 30 seconds)...');
      
      // Wait for either success message or timeout
      try {
        await page.waitForSelector('text=単語情報が生成されました', { timeout: 30000 });
        console.log('✅ Word generation successful!');
        
        // Check the number of parts of speech found
        const meaningCount = await page.locator('text=種類の品詞').count();
        if (meaningCount > 0) {
          const meaningText = await page.locator('text=種類の品詞').textContent();
          console.log(`📊 Found meanings: ${meaningText}`);
          
          // Check for specific parts of speech
          const verbCount = await page.locator('text=verb').count();
          const nounCount = await page.locator('text=noun').count();
          const adjectiveCount = await page.locator('text=adjective').count();
          
          console.log(`🔤 Parts of speech found:`);
          console.log(`   - Verb: ${verbCount} occurrences`);
          console.log(`   - Noun: ${nounCount} occurrences`);
          console.log(`   - Adjective: ${adjectiveCount} occurrences`);
          
          if (verbCount > 0 && nounCount > 0) {
            console.log('✅ SUCCESS: Multiple parts of speech detected for "set"!');
          } else {
            console.log('❌ ISSUE: Expected both verb and noun meanings for "set"');
          }
        }
        
        // Take a screenshot for visual verification
        await page.screenshot({ path: 'set-generation-result.png', fullPage: true });
        console.log('📸 Screenshot saved as set-generation-result.png');
        
        // Check for the "この単語を保存" button
        const saveButton = await page.locator('text=この単語を保存').count();
        if (saveButton > 0) {
          console.log('✅ Save button found - generation completed successfully');
          
          // Don't actually save to avoid cluttering database
          console.log('ℹ️ Not saving to database (test mode)');
        } else {
          console.log('❌ Save button not found');
        }
        
      } catch (timeoutError) {
        console.log('⏱️ Generation timed out or failed');
        
        // Take screenshot of any error state
        await page.screenshot({ path: 'set-generation-timeout.png', fullPage: true });
        console.log('📸 Error screenshot saved as set-generation-timeout.png');
      }
    } else {
      console.log('❌ Add word modal did not open');
    }
    
    console.log('✅ Test completed');
    
  } catch (error) {
    console.error('❌ Test error:', error);
  } finally {
    await browser.close();
  }
}

testSetGeneration();