const { chromium } = require('playwright');

async function testWordGeneration() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Enable console logs
  page.on('console', msg => console.log(`🌐 Browser Console [${msg.type()}]:`, msg.text()));
  page.on('pageerror', error => console.log(`❌ Page Error:`, error.message));
  
  try {
    console.log('🚀 Starting comprehensive word generation test...');
    
    // Navigate to admin vocabulary page
    console.log('📍 Navigating to admin vocabulary page...');
    const response = await page.goto('http://localhost:3004/admin/vocabulary', { 
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });
    
    console.log(`📡 Response status: ${response.status()}`);
    
    // Wait for page to load completely
    await page.waitForTimeout(5000);
    
    // Take initial screenshot
    await page.screenshot({ path: 'vocabulary-initial-state.png', fullPage: true });
    console.log('📸 Initial state screenshot saved');
    
    // Check for error states
    const errorMessages = await page.locator('text=エラーが発生しました').count();
    if (errorMessages > 0) {
      console.log('❌ Error state detected on page');
      const errorText = await page.locator('.text-red-700').allTextContents();
      console.log('Error details:', errorText);
      
      // Check console for more details
      await page.waitForTimeout(2000);
    }
    
    // Check page title and header
    const title = await page.title();
    console.log(`📄 Page title: ${title}`);
    
    const header = await page.locator('text=単語管理').count();
    console.log(`📋 Vocabulary management header found: ${header > 0}`);
    
    // Check for loading state
    const loadingSpinner = await page.locator('.animate-spin').count();
    if (loadingSpinner > 0) {
      console.log('⏳ Loading spinner detected, waiting...');
      await page.waitForTimeout(10000);
    }
    
    // Check for vocabulary cards/list
    const vocabularyCards = await page.locator('[class*="bg-white"][class*="border"]').count();
    console.log(`📦 Vocabulary cards found: ${vocabularyCards}`);
    
    // Look for add button with multiple possible texts
    const buttonTexts = ['新しい単語を追加', '単語を追加', '追加', 'Add Word', 'Add'];
    let addButtonFound = false;
    
    for (const text of buttonTexts) {
      const count = await page.locator(`text=${text}`).count();
      if (count > 0) {
        console.log(`✅ Found button with text: "${text}" (count: ${count})`);
        addButtonFound = true;
        break;
      }
    }
    
    if (!addButtonFound) {
      console.log('❌ No add button found with expected texts');
      // Try to find any button-like elements
      const buttons = await page.locator('button').count();
      const links = await page.locator('a').count();
      console.log(`🔍 Total buttons found: ${buttons}, Total links: ${links}`);
      
      if (buttons > 0) {
        const buttonTexts = await page.locator('button').allTextContents();
        console.log('🔍 Button texts found:', buttonTexts);
      }
    }
    
    // Final screenshot
    await page.screenshot({ path: 'vocabulary-final-state.png', fullPage: true });
    console.log('📸 Final state screenshot saved');
    
    console.log('✅ Comprehensive test completed');
    
  } catch (error) {
    console.error('❌ Test error:', error);
    await page.screenshot({ path: 'vocabulary-error-state.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

testWordGeneration();