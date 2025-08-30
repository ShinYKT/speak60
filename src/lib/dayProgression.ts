/**
 * Day Progression System
 * Manages 365-day learning progression with automatic day advancement
 */

import { UserProgress } from '@/types';

export interface DayProgressionConfig {
  totalDays: number;
  maxDaysAhead: number; // Maximum days user can be ahead
}

const DEFAULT_CONFIG: DayProgressionConfig = {
  totalDays: 365,
  maxDaysAhead: 0, // Strict day-by-day progression
};

/**
 * Calculate current learning day based on start date
 */
export function calculateCurrentDay(startDate: string): number {
  const start = new Date(startDate);
  const today = new Date();
  
  // Reset time to midnight for accurate day calculation
  start.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  
  const timeDiff = today.getTime() - start.getTime();
  const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  
  // Day progression: Day 1 on start date, Day 2 next day, etc.
  const currentDay = daysDiff + 1;
  
  // Cap at maximum days
  return Math.max(1, Math.min(currentDay, DEFAULT_CONFIG.totalDays));
}

/**
 * Check if user has completed a specific day
 */
export function isDayCompleted(dayNumber: number, completedDays: number[]): boolean {
  return completedDays.includes(dayNumber);
}

/**
 * Calculate learning streak (consecutive completed days)
 */
export function calculateStreak(completedDays: number[]): number {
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

/**
 * Initialize user progress for new user
 */
export function initializeUserProgress(): UserProgress {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
  
  return {
    // Legacy streak system (maintained for compatibility)
    currentStreak: 0,
    totalDays: 0,
    stamps: [],
    lastAttemptDate: '',
    
    // New day-based progression
    currentDay: 1,
    startDate: today,
    completedDays: [],
    streakCount: 0,
    totalPhrasesCompleted: 0,
  };
}

/**
 * Update progress when user completes a day
 */
export function completeDay(progress: UserProgress, dayNumber: number): UserProgress {
  const completedDays = progress.completedDays.includes(dayNumber) 
    ? progress.completedDays 
    : [...progress.completedDays, dayNumber].sort((a, b) => a - b);
  
  const newStreak = calculateStreak(completedDays);
  const currentDay = calculateCurrentDay(progress.startDate);
  
  return {
    ...progress,
    currentDay,
    completedDays,
    streakCount: newStreak,
    totalPhrasesCompleted: completedDays.length,
    totalDays: completedDays.length, // Update legacy field
    lastAttemptDate: new Date().toISOString(),
  };
}

/**
 * Get progress percentage (0-100)
 */
export function getProgressPercentage(progress: UserProgress): number {
  return Math.round((progress.completedDays.length / DEFAULT_CONFIG.totalDays) * 100);
}

/**
 * Check if user can access a specific day
 */
export function canAccessDay(dayNumber: number, progress: UserProgress): boolean {
  const currentDay = calculateCurrentDay(progress.startDate);
  
  // Can access current day or any previous day
  // Can also access up to maxDaysAhead future days
  return dayNumber <= currentDay + DEFAULT_CONFIG.maxDaysAhead;
}

/**
 * Get next available day for user
 */
export function getNextAvailableDay(progress: UserProgress): number {
  const currentDay = calculateCurrentDay(progress.startDate);
  
  // If current day is not completed, return current day
  if (!isDayCompleted(currentDay, progress.completedDays)) {
    return currentDay;
  }
  
  // Otherwise, return next day (if within limits)
  const nextDay = currentDay + 1;
  return Math.min(nextDay, DEFAULT_CONFIG.totalDays);
}

/**
 * Reset progress to a specific day
 */
export function resetProgressToDay(progress: UserProgress, targetDay: number): UserProgress {
  const today = new Date().toISOString().split('T')[0];
  
  // Calculate new start date so that today becomes the target day
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() - (targetDay - 1));
  
  return {
    ...progress,
    currentDay: targetDay,
    startDate: targetDate.toISOString().split('T')[0],
    completedDays: [], // Reset all completed days
    streakCount: 0,
    totalPhrasesCompleted: 0,
    totalDays: 0,
    stamps: [],
    lastAttemptDate: '',
  };
}

/**
 * Skip to a specific day (admin function)
 */
export function skipToDay(progress: UserProgress, targetDay: number): UserProgress {
  const clampedDay = Math.max(1, Math.min(targetDay, DEFAULT_CONFIG.totalDays));
  
  return {
    ...progress,
    currentDay: clampedDay,
  };
}

/**
 * Save progress to localStorage
 */
export function saveProgressToStorage(progress: UserProgress): void {
  if (typeof window === 'undefined') return; // Skip during SSR
  
  try {
    localStorage.setItem('speak60_progress', JSON.stringify(progress));
  } catch (error) {
    console.error('Failed to save progress to localStorage:', error);
  }
}

/**
 * Load progress from localStorage
 */
export function loadProgressFromStorage(): UserProgress | null {
  if (typeof window === 'undefined') return null; // Skip during SSR
  
  try {
    const stored = localStorage.getItem('speak60_progress');
    if (!stored) return null;
    
    const progress = JSON.parse(stored) as UserProgress;
    
    // Validate and migrate if necessary
    return migrateProgress(progress);
  } catch (error) {
    console.error('Failed to load progress from localStorage:', error);
    return null;
  }
}

/**
 * Migrate progress data from older versions
 */
function migrateProgress(progress: any): UserProgress {
  // Handle missing new fields
  if (!progress.currentDay) progress.currentDay = 1;
  if (!progress.startDate) progress.startDate = new Date().toISOString().split('T')[0];
  if (!progress.completedDays) progress.completedDays = [];
  if (!progress.streakCount) progress.streakCount = 0;
  if (!progress.totalPhrasesCompleted) progress.totalPhrasesCompleted = 0;
  
  // Ensure legacy fields exist
  if (!progress.currentStreak) progress.currentStreak = progress.streakCount || 0;
  if (!progress.totalDays) progress.totalDays = progress.completedDays?.length || 0;
  if (!progress.stamps) progress.stamps = [];
  if (!progress.lastAttemptDate) progress.lastAttemptDate = '';
  
  return progress as UserProgress;
}

/**
 * Get user-friendly day information
 */
export function getDayInfo(dayNumber: number): {
  displayName: string;
  phase: 'beginner' | 'intermediate' | 'advanced';
  description: string;
} {
  if (dayNumber <= 90) {
    return {
      displayName: `Day ${dayNumber}`,
      phase: 'beginner',
      description: '基礎フレーズを学習中',
    };
  } else if (dayNumber <= 240) {
    return {
      displayName: `Day ${dayNumber}`,
      phase: 'intermediate',
      description: '中級フレーズに挑戦中',
    };
  } else {
    return {
      displayName: `Day ${dayNumber}`,
      phase: 'advanced',
      description: '上級フレーズをマスター中',
    };
  }
}