import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { calculateCurrentDay, getProgressPercentage, getDayInfo } from '@/lib/dayProgression';

interface DailyRequest {
  currentDay?: number;
  startDate?: string;
  completedDays?: number[];
}

// Load phrases data from complete 365-day JSON file
function getPhrasesData() {
  const jsonPath = path.join(process.cwd(), 'phrases-365-complete.json');
  
  if (!fs.existsSync(jsonPath)) {
    throw new Error('365-day phrases file not found. Check phrases-365-complete.json');
  }
  
  const jsonData = fs.readFileSync(jsonPath, 'utf8');
  const data = JSON.parse(jsonData);
  
  return data.phrases;
}

// Get phrase for specific day
function getPhraseForDay(dayNumber: number) {
  const phrases = getPhrasesData();
  
  // Find phrase by dayIndex (1-based)
  const phrase = phrases.find(p => p.dayIndex === dayNumber);
  
  if (!phrase) {
    throw new Error(`Phrase for day ${dayNumber} not found`);
  }
  
  // Use existing voice from data
  const voice = phrase.voice;
  
  return {
    ...phrase,
    voice,
    audioUrl: `https://cdn.speak60.app/v1/en-us/${voice}/${phrase.id}.opus`,
    normalizedText: phrase.text.toLowerCase(),
    wordCount: phrase.text.split(' ').length,
    duration: 3.0,
    complexity: phrase.difficulty || 2,
    targets: [],
    wpmTarget: 120,
    hint: phrase.tips || `Learning tip for ${phrase.text}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    
    // Get request parameters
    const requestedDay = searchParams.get('day');
    const startDate = searchParams.get('startDate');
    const completedDaysParam = searchParams.get('completedDays');
    
    // Parse parameters
    let currentDay: number;
    let completedDays: number[] = [];
    
    if (completedDaysParam) {
      try {
        completedDays = JSON.parse(completedDaysParam);
      } catch {
        completedDays = [];
      }
    }
    
    // Calculate current day
    if (requestedDay) {
      currentDay = parseInt(requestedDay, 10);
    } else if (startDate) {
      currentDay = calculateCurrentDay(startDate);
    } else {
      // Default to day 1 for new users
      currentDay = 1;
    }
    
    // Ensure day is within valid range
    currentDay = Math.max(1, Math.min(currentDay, 365));
    
    // Get phrase for current day
    const todaysPhrase = getPhraseForDay(currentDay);
    const dayInfo = getDayInfo(currentDay);
    
    // Calculate progress statistics
    const progressPercentage = Math.round((completedDays.length / 365) * 100);
    const isCompleted = completedDays.includes(currentDay);
    
    // Get voice distribution from all phrases
    const allPhrases = getPhrasesData();
    const voiceDistribution = {
      nova: allPhrases.filter(p => p.voice === 'nova').length,
      shimmer: allPhrases.filter(p => p.voice === 'shimmer').length,
      echo: allPhrases.filter(p => p.voice === 'echo').length,
      fable: allPhrases.filter(p => p.voice === 'fable').length,
      onyx: allPhrases.filter(p => p.voice === 'onyx').length
    };
    
    return NextResponse.json({
      currentDay,
      phrase: todaysPhrase,
      dayInfo,
      progress: {
        totalDays: 365,
        completedDays: completedDays.length,
        completedList: completedDays,
        progressPercentage,
        isCompleted,
        streakCount: calculateStreak(completedDays),
      },
      metadata: {
        version: '365.1.0',
        totalPhrases: allPhrases.length,
        source: 'Speak60 365-Day Complete Curriculum',
        description: 'Complete year-long English learning journey with 5-voice system',
        audioProvider: 'OpenAI TTS Multi-Voice (Nova, Shimmer, Echo, Fable, Onyx)',
        cdnBase: 'https://cdn.speak60.app',
        voiceDistribution
      }
    });
  } catch (error) {
    console.error('Error in /api/daily:', error);
    return NextResponse.json(
      { error: 'Failed to get daily phrase' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { dayCompleted, score, completedDays = [] } = body;
    
    if (!dayCompleted || score === undefined) {
      return NextResponse.json(
        { error: 'dayCompleted and score are required' },
        { status: 400 }
      );
    }
    
    // Add completed day if not already present
    const updatedCompletedDays = completedDays.includes(dayCompleted)
      ? completedDays
      : [...completedDays, dayCompleted].sort((a, b) => a - b);
    
    // Calculate new streak
    const newStreak = calculateStreak(updatedCompletedDays);
    const progressPercentage = Math.round((updatedCompletedDays.length / 365) * 100);
    
    return NextResponse.json({
      success: true,
      dayCompleted,
      score,
      updatedProgress: {
        completedDays: updatedCompletedDays,
        streakCount: newStreak,
        progressPercentage,
        totalCompleted: updatedCompletedDays.length,
      }
    });
  } catch (error) {
    console.error('Error in /api/daily POST:', error);
    return NextResponse.json(
      { error: 'Failed to update progress' },
      { status: 500 }
    );
  }
}

// Helper function to calculate streak (moved from dayProgression.ts to avoid import issues)
function calculateStreak(completedDays: number[]): number {
  if (completedDays.length === 0) return 0;
  
  // Sort completed days in descending order
  const sortedDays = [...completedDays].sort((a, b) => b - a);
  
  let streak = 0;
  let expectedDay = sortedDays[0]; // Start from the highest completed day
  
  for (const day of sortedDays) {
    if (day === expectedDay) {
      streak++;
      expectedDay--;
    } else {
      break;
    }
  }
  
  return streak;
}