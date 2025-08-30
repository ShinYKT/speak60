// Phrase data structure
export interface Phrase {
  id: string;
  dayIndex: number;
  text: string;
  japanese: string; // Natural Japanese translation
  pronunciation: string; // IPA pronunciation guide
  tips: string; // Pronunciation tips
  hint: string; // Learning hint
  audioUrl: string;
  audioFile: string; // Original LJ Speech file
  phraseId: string; // Format: ph001, ph002, etc.
  wpmTarget: number;
  targets: string[]; // Target phonemes for pronunciation scoring
  difficulty: number; // 1-5 difficulty level
  level: 'beginner' | 'intermediate' | 'advanced';
  category: string; // Content category
  wordCount: number;
  duration: number;
  complexity: number;
  pitchSeries?: number[]; // Reference pitch series for intonation (optional)
}

// Scoring result structure
export interface ScoringResult {
  total: number; // 0-100 total score
  words: number; // Word accuracy (0-40)
  pron: number; // Pronunciation (0-30)
  intonation: number; // Intonation (0-20)
  pace: number; // Pace (0-10)
  tokens: ScoredToken[];
  highlights: Highlight[];
}

export interface ScoredToken {
  text: string;
  startMs: number;
  endMs: number;
  label: 'good' | 'warn' | 'bad';
}

export interface Highlight {
  word: string;
  reason: string;
}

// User attempt data
export interface Attempt {
  id: string;
  userId: string;
  phraseId: string;
  createdAt: string;
  durationMs: number;
  scoreTotal: number;
  words: number;
  pron: number;
  intonation: number;
  pace: number;
  details: any; // JSON details
}

// User progress data
export interface UserProgress {
  // Existing streak-based progress
  currentStreak: number;
  totalDays: number;
  stamps: number[];
  lastAttemptDate: string;
  
  // New day-based progression
  currentDay: number;        // Current learning day (1-365)
  startDate: string;         // Learning start date (ISO string)
  completedDays: number[];   // List of completed day numbers
  streakCount: number;       // Consecutive learning days
  totalPhrasesCompleted: number; // Total completed phrases
}

// Audio recording state
export interface RecordingState {
  isRecording: boolean;
  duration: number;
  audioBlob?: Blob;
  audioUrl?: string;
}

// App state
export interface AppState {
  todaysPhrase: Phrase | null;
  recordingState: RecordingState;
  lastResult: ScoringResult | null;
  userProgress: UserProgress;
  isSubscribed: boolean;
  attemptsToday: number;
  maxAttempts: number;
}