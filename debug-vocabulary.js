const { chromium } = require('playwright');

async function debugVocabularyPage() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Capture all console messages
  page.on('console', msg => {
    console.log(`🌐 [${msg.type()}] ${msg.text()}`);
  });
  
  // Capture network errors
  page.on('pageerror', error => {
    console.log(`❌ Page Error: ${error.message}`);
  });
  
  // Monitor requests
  page.on('response', response => {
    if (response.url().includes('/vocabulary') || response.url().includes('/api/')) {
      console.log(`📡 ${response.status()} ${response.url()}`);
    }
  });
  
  try {
    console.log('🔍 Debugging vocabulary page...');
    
    await page.goto('http://localhost:3004/vocabulary');
    
    // Wait 10 seconds to see what happens
    await page.waitForTimeout(10000);
    
    // Take screenshot
    await page.screenshot({ path: 'debug-vocabulary.png', fullPage: true });
    console.log('📸 Debug screenshot saved');
    
  } catch (error) {
    console.error('❌ Debug error:', error);
  } finally {
    await browser.close();
  }
}

debugVocabularyPage();