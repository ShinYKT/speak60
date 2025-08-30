import { NextRequest, NextResponse } from 'next/server';
import { uploadContentToR2 } from '@/lib/cloudflare-r2';
import fs from 'fs';
import path from 'path';

// Load phrases data
function getPhrasesData() {
  const phrasesPath = path.join(process.cwd(), 'data', 'phrases.json');
  const phrasesRaw = fs.readFileSync(phrasesPath, 'utf-8');
  return JSON.parse(phrasesRaw);
}

// Simple admin authentication
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'speak60-admin-2024';

export async function POST(request: NextRequest) {
  try {
    // Check admin authorization
    const authHeader = request.headers.get('authorization');
    if (!authHeader || authHeader !== `Bearer ${ADMIN_SECRET}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const body = await request.json();
    const { phraseId, audioData, contentType } = body;
    
    if (!phraseId || !audioData) {
      return NextResponse.json(
        { error: 'phraseId and audioData are required' },
        { status: 400 }
      );
    }
    
    // Find phrase in data
    const phrasesData = getPhrasesData();
    const phrase = phrasesData.phrases.find(p => p.id === phraseId);
    if (!phrase) {
      return NextResponse.json(
        { error: 'Phrase not found' },
        { status: 404 }
      );
    }
    
    // Decode base64 audio data
    const audioBuffer = Buffer.from(audioData, 'base64');
    
    // Generate R2 key from phrase audioUrl
    const r2Key = phrase.audioUrl.replace(/^\//, ''); // Remove leading slash
    
    console.log(`📤 Uploading ${phraseId} (${audioBuffer.length} bytes) to R2...`);
    
    // Upload to R2
    const result = await uploadContentToR2(
      audioBuffer,
      r2Key,
      contentType || 'audio/opus'
    );
    
    if (result.success) {
      console.log(`✅ ${phraseId} uploaded successfully`);
      return NextResponse.json({
        success: true,
        message: `Uploaded ${phraseId} to R2`,
        url: result.url,
        size: audioBuffer.length
      });
    } else {
      console.error(`❌ Failed to upload ${phraseId}:`, result.error);
      return NextResponse.json({
        success: false,
        error: result.error
      }, { status: 500 });
    }
    
  } catch (error) {
    console.error('Audio upload API error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}