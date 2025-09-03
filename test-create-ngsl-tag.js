const { chromium } = require('playwright');

async function createNGSLTag() {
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
    console.log('🚀 Creating NGSL tag in admin interface...');
    
    // Navigate to admin vocabulary page
    console.log('📍 Navigating to admin vocabulary page...');
    const response = await page.goto('http://localhost:3004/admin/vocabulary', { 
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });
    
    console.log(`📡 Response status: ${response.status()}`);
    
    // Wait for page to load completely
    await page.waitForTimeout(3000);
    
    // Look for tag management section or create tag button
    const tagSection = await page.locator('text=タグ管理').count();
    const createTagButton = await page.locator('text=タグ作成').count();
    
    console.log(`🏷️ Tag management section found: ${tagSection > 0}`);
    console.log(`➕ Create tag button found: ${createTagButton > 0}`);
    
    // Check existing tags first
    const existingTags = await page.locator('[class*="bg-"][class*="text-white"]:has-text("必須単語2800")').count();
    console.log(`🔍 Existing "必須単語2800" tags found: ${existingTags}`);
    
    if (existingTags === 0) {
      // Try to find a way to create tags
      const possibleTagButtons = await page.locator('button').filter({ hasText: /タグ|Tag|新規|作成|追加/ }).count();
      console.log(`🔍 Possible tag creation buttons: ${possibleTagButtons}`);
      
      if (possibleTagButtons > 0) {
        const buttonTexts = await page.locator('button').filter({ hasText: /タグ|Tag|新規|作成|追加/ }).allTextContents();
        console.log('🔍 Available buttons:', buttonTexts);
      }
      
      // Check if there's a direct way to add tags during word creation
      const addWordButton = await page.locator('text=追加').count();
      if (addWordButton > 0) {
        console.log('🔍 Testing word creation flow to see tag options...');
        await page.locator('text=追加').first().click();
        await page.waitForTimeout(2000);
        
        // Look for tag-related inputs
        const tagInputs = await page.locator('input[placeholder*="タグ"], input[label*="タグ"], select[label*="タグ"]').count();
        console.log(`🏷️ Tag input fields found: ${tagInputs}`);
        
        if (tagInputs === 0) {
          // Look for any form that might contain tag fields
          const allInputs = await page.locator('input, select, textarea').count();
          console.log(`📝 Total form inputs found: ${allInputs}`);
          
          // Get all input placeholders and labels
          const placeholders = await page.locator('input[placeholder]').evaluateAll(elements => 
            elements.map(el => el.getAttribute('placeholder'))
          );
          console.log('📝 Input placeholders:', placeholders);
        }
      }
    } else {
      console.log('✅ NGSL tag already exists in the interface');
    }
    
    // Take screenshot of current state
    await page.screenshot({ path: 'admin-ngsl-tag-check.png', fullPage: true });
    console.log('📸 Screenshot saved: admin-ngsl-tag-check.png');
    
    console.log('✅ NGSL tag investigation completed');
    
  } catch (error) {
    console.error('❌ Error:', error);
    await page.screenshot({ path: 'ngsl-tag-error.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

createNGSLTag();