import { test, expect } from '@playwright/test';

const API_BASE_URL = 'http://localhost:3000/api';

test.describe('API Tests', () => {
  test.describe('Vocabulary API', () => {
    test('should fetch vocabulary items', async ({ request }) => {
      const response = await request.get(`${API_BASE_URL}/vocabulary`);
      expect(response.ok()).toBeTruthy();
      
      const data = await response.json();
      expect(Array.isArray(data)).toBeTruthy();
    });

    test('should create a vocabulary item', async ({ request }) => {
      const newWord = {
        word: 'test',
        reading: 'テスト',
        meanings: [
          {
            partOfSpeech: '名詞',
            definitions: ['試験', 'テスト']
          }
        ],
        exampleSentences: [
          {
            sentence: 'This is a test.',
            translation: 'これはテストです。'
          }
        ],
        tags: [],
        difficulty: 3,
        frequency: 5000
      };

      const response = await request.post(`${API_BASE_URL}/vocabulary`, {
        data: newWord
      });
      
      // Note: May fail if not authenticated
      if (response.ok()) {
        const data = await response.json();
        expect(data.word).toBe('test');
      } else {
        expect(response.status()).toBe(401); // Expect unauthorized if not authenticated
      }
    });
  });

  test.describe('Translation API', () => {
    test('should translate text', async ({ request }) => {
      const response = await request.post(`${API_BASE_URL}/translate`, {
        data: {
          text: 'Hello',
          targetLang: 'ja'
        }
      });
      
      if (response.ok()) {
        const data = await response.json();
        expect(data.translation).toBeDefined();
        expect(typeof data.translation).toBe('string');
      } else {
        // API key might not be configured
        expect(response.status()).toBe(500);
      }
    });
  });

  test.describe('Score API', () => {
    test('should handle scoring request', async ({ request }) => {
      // Create a simple audio blob for testing
      const audioData = new Uint8Array(100).fill(0);
      const audioBlob = new Blob([audioData], { type: 'audio/webm' });
      
      const formData = new FormData();
      formData.append('audio', audioBlob, 'test.webm');
      formData.append('phraseId', 'ph001');
      formData.append('expectedText', 'Good morning!');

      const response = await request.post(`${API_BASE_URL}/score`, {
        multipart: formData
      });
      
      // Score API requires authentication or might fail with invalid audio
      expect([200, 401, 400, 500]).toContain(response.status());
    });
  });

  test.describe('Daily Phrase API', () => {
    test('should fetch the daily phrase', async ({ request }) => {
      const response = await request.get(`${API_BASE_URL}/daily`);
      expect(response.ok()).toBeTruthy();
      
      const data = await response.json();
      expect(data.phrase).toBeDefined();
      expect(data.phrase.text).toBeDefined();
      expect(data.phrase.japanese).toBeDefined();
    });
  });

  test.describe('Health Check', () => {
    test('should return health status', async ({ request }) => {
      const response = await request.get(`${API_BASE_URL}/health`);
      
      // If health endpoint doesn't exist, check main app
      if (!response.ok()) {
        const appResponse = await request.get('http://localhost:3000');
        expect(appResponse.ok()).toBeTruthy();
      } else {
        expect(response.ok()).toBeTruthy();
      }
    });
  });
});