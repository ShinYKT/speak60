import { NextRequest, NextResponse } from 'next/server';
import { uploadPhraseAudioFiles, listR2Objects, uploadContentToR2 } from '@/lib/cloudflare-r2';
import fs from 'fs';
import path from 'path';

// Load phrases data
function getPhrasesData() {
  const phrasesPath = path.join(process.cwd(), 'data', 'phrases.json');
  const phrasesRaw = fs.readFileSync(phrasesPath, 'utf-8');
  return JSON.parse(phrasesRaw);
}

// Simple admin authentication (in production, use proper auth)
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
    const action = body.action || 'upload-all';
    
    switch (action) {
      case 'upload-all':
        // Upload all phrase audio files (placeholders for now)
        console.log('📤 Starting upload of all phrase audio files to R2...');
        
        const phrasesData = getPhrasesData();
        let uploadedCount = 0;
        let failedFiles: string[] = [];
        
        for (const phrase of phrasesData.phrases) {
          const { id, audioUrl, text } = phrase;
          
          // Create placeholder content (in production, this would be actual audio)
          const placeholderContent = JSON.stringify({
            id,
            text,
            note: 'This is a placeholder. Replace with actual LJ Speech audio file.',
            timestamp: new Date().toISOString()
          });
          
          const r2Key = audioUrl.replace(/^\//, ''); // Remove leading slash
          
          const result = await uploadContentToR2(
            placeholderContent,
            r2Key,
            'application/json' // Will be 'audio/opus' for real files
          );
          
          if (result.success) {
            uploadedCount++;
          } else {
            failedFiles.push(id);
          }
        }
        
        return NextResponse.json({
          success: failedFiles.length === 0,
          message: `Uploaded ${uploadedCount} files to R2`,
          uploaded: uploadedCount,
          failed: failedFiles,
          total: phrasesData.phrases.length
        });
        
      case 'list':
        // List all objects in R2
        const listResult = await listR2Objects('v1/en-us/female/');
        
        if (!listResult.success) {
          return NextResponse.json(
            { error: listResult.error },
            { status: 500 }
          );
        }
        
        return NextResponse.json({
          success: true,
          objects: listResult.objects,
          count: listResult.objects?.length || 0
        });
        
      case 'upload-single':
        // Upload a single file
        const { phraseId, content, contentType } = body;
        
        if (!phraseId) {
          return NextResponse.json(
            { error: 'phraseId is required' },
            { status: 400 }
          );
        }
        
        const singlePhrasesData = getPhrasesData();
        const phrase = singlePhrasesData.phrases.find(p => p.id === phraseId);
        if (!phrase) {
          return NextResponse.json(
            { error: 'Phrase not found' },
            { status: 404 }
          );
        }
        
        const singleR2Key = phrase.audioUrl.replace(/^\//, '');
        const uploadResult = await uploadContentToR2(
          content || `Placeholder for ${phraseId}`,
          singleR2Key,
          contentType || 'text/plain'
        );
        
        return NextResponse.json(uploadResult);
        
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
    
  } catch (error) {
    console.error('Admin upload API error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// GET endpoint to check R2 connection status
export async function GET(request: NextRequest) {
  // Check admin authorization
  const authHeader = request.headers.get('authorization');
  if (!authHeader || authHeader !== `Bearer ${ADMIN_SECRET}`) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }
  
  try {
    // Try to list objects to test connection
    const result = await listR2Objects();
    
    if (result.success) {
      return NextResponse.json({
        status: 'connected',
        message: 'R2 connection successful',
        objectCount: result.objects?.length || 0,
        bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME || 'speak60-audio',
        cdnUrl: process.env.NEXT_PUBLIC_CDN_URL || 'https://cdn.speak60.app'
      });
    } else {
      return NextResponse.json({
        status: 'error',
        message: 'R2 connection failed',
        error: result.error
      }, { status: 500 });
    }
    
  } catch (error) {
    return NextResponse.json({
      status: 'error',
      message: 'Failed to check R2 connection',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}