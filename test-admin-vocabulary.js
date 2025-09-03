const { chromium } = require('playwright');

async function testAdminVocabulary() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Enable console logs
  page.on('console', msg => console.log(`🌐 Browser Console [${msg.type()}]:`, msg.text()));
  page.on('pageerror', error => console.log(`❌ Page Error:`, error.message));
  
  try {
    console.log('🚀 Starting admin vocabulary UI test...');
    
    // Navigate to admin vocabulary page
    console.log('📍 Navigating to admin vocabulary page...');
    const response = await page.goto('http://localhost:3000/admin/vocabulary', { 
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });
    
    console.log(`📡 Response status: ${response.status()}`);
    
    // Wait for page to load completely
    await page.waitForTimeout(5000);
    
    // Check if page loads successfully
    const title = await page.title();
    console.log(`📄 Page title: ${title}`);
    
    // Check for error messages
    const errorMessages = await page.locator('text=エラーが発生しました').count();
    if (errorMessages > 0) {
      console.log('❌ Error message found on page');
      const errorText = await page.locator('text=エラーが発生しました').first().textContent();
      console.log(`Error: ${errorText}`);
    }
    
    // Check if vocabulary management section exists
    const vocabularySection = await page.locator('text=単語管理').count();
    if (vocabularySection > 0) {
      console.log('✅ Vocabulary management section found');
    } else {
      console.log('❌ Vocabulary management section not found');
    }
    
    // Take screenshot for debugging
    await page.screenshot({ path: 'admin-vocabulary-page.png', fullPage: true });
    console.log('📸 Screenshot saved as admin-vocabulary-page.png');
    
    // Check for various button texts
    const buttonTexts = ['新しい単語を追加', '単語を追加', '追加', 'Add Word'];
    let addButton = 0;
    
    for (const text of buttonTexts) {
      const count = await page.locator(`text=${text}`).count();
      if (count > 0) {
        console.log(`✅ Found button with text: "${text}" (count: ${count})`);
        addButton = count;
        break;
      }
    }
    
    if (addButton > 0) {
      console.log('✅ Add word button found');
      
      // Click the add button with the correct text
      console.log('🖱️ Clicking add new word button...');
      await page.click('text=追加');
      await page.waitForTimeout(1000);
      
      // Check if modal opens
      const modal = await page.locator('text=新しい単語を追加').count();
      if (modal > 1) {
        console.log('✅ Add word modal opened');
        
        // Try to input a word
        const wordInput = await page.locator('input[placeholder*="単語を入力"]').count();
        if (wordInput > 0) {
          console.log('✅ Word input field found');
          await page.fill('input[placeholder*="単語を入力"]', 'test');
          
          // Try to generate word info
          const generateButton = await page.locator('text=単語情報を生成').count();
          if (generateButton > 0) {
            console.log('✅ Generate button found');
            await page.click('text=単語情報を生成');
            
            // Wait for generation (longer timeout)
            console.log('⏳ Waiting for word generation...');
            await page.waitForTimeout(10000);
            
            // Check for generated content
            const generatedSection = await page.locator('text=単語情報が生成されました').count();
            if (generatedSection > 0) {
              console.log('✅ Word generation successful');
              
              // Check for save button
              const saveButton = await page.locator('text=この単語を保存').count();
              if (saveButton > 0) {
                console.log('✅ Save button found');
                // Don't actually save to avoid cluttering database
              }
            } else {
              console.log('❌ Word generation failed or incomplete');
            }
          }
        }
      }
    } else {
      console.log('❌ Add new word button not found');
    }
    
    // Check network requests
    await page.route('**/*', route => {
      console.log(`📡 Network request: ${route.request().method()} ${route.request().url()}`);
      route.continue();
    });
    
    console.log('✅ UI test completed');
    
  } catch (error) {
    console.error('❌ Test error:', error);
  } finally {
    await browser.close();
  }
}

testAdminVocabulary();