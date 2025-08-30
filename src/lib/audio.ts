/**
 * Audio utility functions for Speak60
 */

// CDN base URL from environment variable
const CDN_BASE = process.env.NEXT_PUBLIC_CDN_URL || 'https://cdn.speak60.app';

/**
 * Generate CDN URL for phrase audio
 */
export function getAudioUrl(phraseId: string): string {
  return `${CDN_BASE}/v1/en-us/female/${phraseId}.opus`;
}

/**
 * Get audio URL from phrase audioUrl field
 * Updates relative URLs to use CDN or proxy in development
 */
export function normalizeAudioUrl(audioUrl: string): string {
  // If it's already a full URL, return as is
  if (audioUrl.startsWith('http')) {
    return audioUrl;
  }
  
  // In development, use local proxy to avoid CORS issues
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    if (audioUrl.startsWith('/')) {
      return `/api/audio${audioUrl}`;
    }
    return `/api/audio/${audioUrl}`;
  }
  
  // In production, use CDN directly
  if (audioUrl.startsWith('/')) {
    return `${CDN_BASE}${audioUrl}`;
  }
  
  // Otherwise, assume it needs CDN prefix
  return `${CDN_BASE}/${audioUrl}`;
}

/**
 * Check if browser supports Opus audio format
 */
export function supportsOpus(): boolean {
  const audio = document.createElement('audio');
  return audio.canPlayType('audio/opus') !== '';
}

/**
 * Preload audio file for better user experience
 */
export function preloadAudio(url: string): Promise<HTMLAudioElement> {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    
    audio.oncanplaythrough = () => resolve(audio);
    audio.onerror = () => reject(new Error('Failed to load audio'));
    
    audio.src = url;
    audio.preload = 'auto';
  });
}

/**
 * Play audio with error handling
 */
export async function playAudio(audioElement: HTMLAudioElement): Promise<void> {
  try {
    // Reset to beginning if already played
    audioElement.currentTime = 0;
    await audioElement.play();
  } catch (error) {
    console.error('Audio playback failed:', error);
    throw error;
  }
}