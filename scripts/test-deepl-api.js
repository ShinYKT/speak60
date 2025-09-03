const dotenv = require('dotenv');
dotenv.config();

const DEEPL_API_KEY = process.env.DEEPL_API_KEY;

console.log('DEEPL_API_KEY:', DEEPL_API_KEY ? 'Loaded' : 'Not found');

async function testTranslation() {
  if (!DEEPL_API_KEY) {
    console.log('❌ DeepL API key not found');
    return;
  }

  try {
    const response = await fetch('https://api-free.deepl.com/v2/translate', {
      method: 'POST',
      headers: {
        'Authorization': `DeepL-Auth-Key ${DEEPL_API_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        'text': 'Hello, world!',
        'target_lang': 'JA'
      })
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', [...response.headers.entries()]);

    if (!response.ok) {
      const errorText = await response.text();
      console.log('❌ Translation failed:', errorText);
      return;
    }

    const data = await response.json();
    console.log('✅ Translation successful:', data);
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testTranslation();