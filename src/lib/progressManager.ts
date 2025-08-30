/**
 * Progress Manager for Day Progression System
 * Handles LocalStorage integration and API communication
 */

import { UserProgress } from '@/types';
import { 
  initializeUserProgress, 
  loadProgressFromStorage, 
  saveProgressToStorage,
  calculateCurrentDay,
  completeDay,
  skipToDay,
  resetProgressToDay
} from '@/lib/dayProgression';

/**
 * Get or initialize user progress
 */
export function getOrInitializeProgress(): UserProgress {
  // Try to load from localStorage first
  let progress = loadProgressFromStorage();
  
  if (!progress) {
    // Initialize new progress
    progress = initializeUserProgress();
    saveProgressToStorage(progress);
  }
  
  // Update current day based on start date
  const calculatedDay = calculateCurrentDay(progress.startDate);
  if (calculatedDay !== progress.currentDay) {
    progress.currentDay = calculatedDay;
    saveProgressToStorage(progress);
  }
  
  return progress;
}

/**
 * Update progress when day is completed
 */
export function markDayCompleted(dayNumber: number, score: number): UserProgress {
  const currentProgress = getOrInitializeProgress();
  const updatedProgress = completeDay(currentProgress, dayNumber);
  
  saveProgressToStorage(updatedProgress);
  
  // Also send to server for backup (if implemented)
  updateProgressOnServer(dayNumber, score, updatedProgress).catch(error => {
    console.error('Failed to sync progress to server:', error);
  });
  
  return updatedProgress;
}

/**
 * Get daily phrase from API
 */
export async function getDailyPhrase(day?: number): Promise<{
  phrase: any;
  progress: any;
  currentDay: number;
}> {
  const userProgress = getOrInitializeProgress();
  const targetDay = day || userProgress.currentDay;
  
  const params = new URLSearchParams({
    day: targetDay.toString(),
    startDate: userProgress.startDate,
    completedDays: JSON.stringify(userProgress.completedDays || [])
  });
  
  const response = await fetch(`/api/daily?${params}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch daily phrase: ${response.statusText}`);
  }
  
  return response.json();
}

/**
 * Update progress on server
 */
export async function updateProgressOnServer(
  dayCompleted: number, 
  score: number, 
  progress: UserProgress
): Promise<void> {
  const response = await fetch('/api/daily', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      dayCompleted,
      score,
      completedDays: progress.completedDays || [],
    }),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to update progress: ${response.statusText}`);
  }
}

/**
 * Reset progress (admin function)
 */
export function resetProgress(): UserProgress {
  const newProgress = initializeUserProgress();
  saveProgressToStorage(newProgress);
  return newProgress;
}

/**
 * Get progress statistics
 */
export function getProgressStats(progress: UserProgress) {
  const completedCount = progress.completedDays?.length || 0;
  const totalDays = 365;
  const currentDay = progress.currentDay || 1;
  
  return {
    completedCount,
    totalDays,
    currentDay,
    progressPercentage: Math.round((completedCount / totalDays) * 100),
    streakCount: progress.streakCount || 0,
    daysRemaining: totalDays - currentDay + 1,
    isCompleted: completedCount >= totalDays,
  };
}

/**
 * Check if current day is completed
 */
export function isCurrentDayCompleted(progress: UserProgress): boolean {
  return progress.completedDays?.includes(progress.currentDay) || false;
}

/**
 * Get next available day
 */
export function getNextDay(progress: UserProgress): number {
  const currentDay = progress.currentDay || 1;
  
  // If current day is not completed, stay on current day
  if (!isCurrentDayCompleted(progress)) {
    return currentDay;
  }
  
  // Otherwise advance to next day
  return Math.min(currentDay + 1, 365);
}

/**
 * Skip to a specific day
 */
export function skipToDayNumber(dayNumber: number): UserProgress {
  const currentProgress = getOrInitializeProgress();
  const updatedProgress = skipToDay(currentProgress, dayNumber);
  
  saveProgressToStorage(updatedProgress);
  
  // Also send to server for backup (if implemented)
  updateProgressOnServer(dayNumber, 0, updatedProgress).catch(error => {
    console.error('Failed to sync skip action to server:', error);
  });
  
  return updatedProgress;
}

/**
 * Reset progress to Day 1
 */
export function resetProgressToStart(): UserProgress {
  const currentProgress = getOrInitializeProgress();
  const resetProgress = resetProgressToDay(currentProgress, 1);
  
  saveProgressToStorage(resetProgress);
  
  // Also send to server for backup (if implemented)
  updateProgressOnServer(1, 0, resetProgress).catch(error => {
    console.error('Failed to sync reset action to server:', error);
  });
  
  return resetProgress;
}

/**
 * Navigate to a specific day
 */
export function navigateToDay(dayNumber: number): UserProgress {
  const clampedDay = Math.max(1, Math.min(dayNumber, 365));
  return skipToDayNumber(clampedDay);
}