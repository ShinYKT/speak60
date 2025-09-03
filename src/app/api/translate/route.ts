// src/app/api/translate/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { translateText } from '@/lib/translation';

export async function POST(request: NextRequest) {
  try {
    const { text, targetLang = 'ja' } = await request.json();

    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    const translatedText = await translateText(text, targetLang);

    if (translatedText === '') {
        // Handle cases where translation might fail but not throw
        return NextResponse.json({ error: 'Translation failed' }, { status: 500 });
    }

    return NextResponse.json({ translatedText });
  } catch (error) {
    console.error('API translation error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}