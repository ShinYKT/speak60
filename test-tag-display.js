const { chromium } = require('playwright');

async function testTagDisplay() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Enable console logs
  page.on('console', msg => {
    console.log(`🌐 Browser Console [${msg.type()}]:`, msg.text());
  });
  
  try {
    console.log('🚀 Testing tag display on both pages...');
    
    // Test 1: Admin Vocabulary Page
    console.log('\n📍 Testing Admin Vocabulary Page...');
    await page.goto('http://localhost:3004/admin/vocabulary', { 
      waitUntil: 'networkidle',
      timeout: 15000
    });
    
    await page.waitForTimeout(3000);
    
    // Check if tags are visible
    const adminTags = await page.locator('span:has-text("NGSL 2800")').count();
    console.log(`✅ Admin page shows ${adminTags} NGSL 2800 tags`);
    
    // Take screenshot
    await page.screenshot({ path: 'admin-tag-display.png', fullPage: true });
    console.log('📸 Admin page screenshot saved: admin-tag-display.png');
    
    // Click on a word with tag
    const wordWithTag = page.locator('.bg-white').filter({ hasText: 'NGSL 2800' }).first();
    if (await wordWithTag.count() > 0) {
      await wordWithTag.click();
      await page.waitForTimeout(2000);
      
      // Check if modal shows tag
      const modalTag = await page.locator('.fixed').locator('span:has-text("NGSL 2800")').count();
      console.log(`✅ Admin modal shows ${modalTag} NGSL tag(s)`);
      
      await page.screenshot({ path: 'admin-modal-tag.png', fullPage: true });
      console.log('📸 Admin modal screenshot saved: admin-modal-tag.png');
      
      // Close modal
      await page.keyboard.press('Escape');
      await page.waitForTimeout(1000);
    }
    
    // Test 2: User Vocabulary Page
    console.log('\n📍 Testing User Vocabulary Page...');
    await page.goto('http://localhost:3004/vocabulary', { 
      waitUntil: 'networkidle',
      timeout: 15000
    });
    
    await page.waitForTimeout(3000);
    
    // Check if tags are visible
    const userTags = await page.locator('span:has-text("NGSL 2800")').count();
    console.log(`✅ User page shows ${userTags} NGSL 2800 tags`);
    
    // Take screenshot
    await page.screenshot({ path: 'user-tag-display.png', fullPage: true });
    console.log('📸 User page screenshot saved: user-tag-display.png');
    
    // Click on a word with tag
    const userWordWithTag = page.locator('.card-container').filter({ hasText: 'NGSL 2800' }).first();
    if (await userWordWithTag.count() > 0) {
      await userWordWithTag.click();
      await page.waitForTimeout(2000);
      
      // Check if modal shows tag
      const userModalTag = await page.locator('.fixed').locator('span:has-text("NGSL 2800")').count();
      console.log(`✅ User modal shows ${userModalTag} NGSL tag(s)`);
      
      await page.screenshot({ path: 'user-modal-tag.png', fullPage: true });
      console.log('📸 User modal screenshot saved: user-modal-tag.png');
    }
    
    console.log('\n✅ Tag display test completed successfully!');
    console.log('📊 Summary:');
    console.log(`   - Admin page: ${adminTags} tags displayed`);
    console.log(`   - User page: ${userTags} tags displayed`);
    
  } catch (error) {
    console.error('❌ Test error:', error);
    await page.screenshot({ path: 'tag-display-error.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

testTagDisplay();