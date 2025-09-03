// src/lib/translation.ts

import * as deepl from 'deepl-node';

const authKey = process.env.DEEPL_API_KEY;

if (!authKey) {
  throw new Error('DEEPL_API_KEY is not set in environment variables.');
}

const translator = new deepl.Translator(authKey);

export async function translateText(text: string, targetLang: deepl.TargetLanguageCode = 'ja'): Promise<string> {
  if (!text) {
    return '';
  }

  try {
    const result = await translator.translateText(text, null, targetLang);
    return result.text;
  } catch (error) {
    console.error('DeepL translation error:', error);
    // 翻訳に失敗した場合は、代替として元のテキストを返すか、エラーメッセージを返す
    // ここでは空文字を返すが、プロジェクトの仕様に応じて変更可能
    return '';
  }
}