import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// Load phrases data from complete 365-day JSON file
function getPhrasesData() {
  const jsonPath = path.join(process.cwd(), 'phrases-365-complete.json');
  
  if (!fs.existsSync(jsonPath)) {
    throw new Error('365-day phrases file not found. Check phrases-365-complete.json');
  }
  
  const jsonData = fs.readFileSync(jsonPath, 'utf8');
  const data = JSON.parse(jsonData);
  
  // Voice mapping for categories
  const getVoiceForPhrase = (phrase) => {
    const voiceMapping = {
      'greeting': ['nova', 'shimmer'],
      'introduction': ['nova', 'echo'],
      'farewell': ['nova', 'shimmer'],
      'response': ['nova', 'echo'],
      'feeling': ['fable', 'nova'],
      'time': ['echo', 'nova'],
      'weather': ['shimmer', 'echo'],
      'food': ['nova', 'shimmer'],
      'general': ['nova', 'echo']
    };
    
    const candidates = voiceMapping[phrase.category] || voiceMapping['general'];
    // Use simple hash for consistent voice selection
    let hash = 0;
    for (let i = 0; i < phrase.id.length; i++) {
      hash = ((hash << 5) - hash) + phrase.id.charCodeAt(i);
      hash = hash & hash;
    }
    return candidates[Math.abs(hash) % candidates.length];
  };

  // Process phrases for API format with CDN URLs
  const processedPhrases = data.phrases.map(phrase => {
    // Use existing voice from data, or generate if missing
    const voice = phrase.voice || getVoiceForPhrase(phrase);
    return {
      ...phrase,
      voice,
      audioUrl: `https://cdn.speak60.app/v1/en-us/${voice}/${phrase.id}.opus`,
      normalizedText: phrase.text.toLowerCase(),
      wordCount: phrase.text.split(' ').length,
      duration: 3.0, // Estimated average
      complexity: phrase.difficulty || 2,
      targets: [], // Will be populated later with phoneme analysis
      wpmTarget: 120, // Standard speaking rate
      hint: phrase.tips || `Learning tip for ${phrase.text}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  });
  
  return {
    metadata: {
      version: '365.1.0',
      createdAt: new Date().toISOString(),
      totalPhrases: processedPhrases.length,
      source: 'Speak60 365-Day Complete Curriculum',
      description: 'Complete year-long English learning journey with 5-voice system',
      audioProvider: 'OpenAI TTS Multi-Voice (Nova, Shimmer, Echo, Fable, Onyx)',
      cdnBase: 'https://cdn.speak60.app',
      voiceDistribution: {
        nova: processedPhrases.filter(p => p.voice === 'nova').length,
        shimmer: processedPhrases.filter(p => p.voice === 'shimmer').length,
        echo: processedPhrases.filter(p => p.voice === 'echo').length,
        fable: processedPhrases.filter(p => p.voice === 'fable').length,
        onyx: processedPhrases.filter(p => p.voice === 'onyx').length
      }
    },
    phrases: processedPhrases
  };
}

export async function GET() {
  try {
    const phrasesData = getPhrasesData();
    return NextResponse.json(phrasesData);
  } catch (error) {
    console.error('Error loading phrases:', error);
    return NextResponse.json(
      { error: 'Failed to load phrases' },
      { status: 500 }
    );
  }
}