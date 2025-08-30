import FingerprintJS from '@fingerprintjs/fingerprintjs'

interface AnonymousUserData {
  anonymousId: string
  fingerprint: string
  createdAt: string
  lastAttemptDate?: string
  attemptCount: number
}

const STORAGE_KEY = 'speak60_anonymous_user'
const ATTEMPT_LIMIT = 1 // Free users get 1 attempt only

let fpPromise: Promise<any> | null = null

// Initialize FingerprintJS
async function getFingerprintJS() {
  if (!fpPromise) {
    fpPromise = FingerprintJS.load()
  }
  return fpPromise
}

// Generate a unique anonymous ID
function generateAnonymousId(): string {
  return `anon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// Get device fingerprint
export async function getDeviceFingerprint(): Promise<string> {
  try {
    const fp = await getFingerprintJS()
    const result = await fp.get()
    return result.visitorId
  } catch (error) {
    console.warn('Failed to get device fingerprint:', error)
    // Fallback to browser-based fingerprint
    return getBrowserFingerprint()
  }
}

// Fallback browser fingerprint (less accurate but works without external service)
function getBrowserFingerprint(): string {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  ctx!.textBaseline = 'top'
  ctx!.font = '14px Arial'
  ctx!.fillText('Speak60 fingerprint', 2, 2)
  
  const fingerprint = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    new Date().getTimezoneOffset(),
    canvas.toDataURL()
  ].join('|')
  
  // Simple hash function
  let hash = 0
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  
  return `browser_${Math.abs(hash).toString(36)}`
}

// Get or create anonymous user data
export async function getAnonymousUser(): Promise<AnonymousUserData> {
  try {
    // Check localStorage first
    const stored = localStorage.getItem(STORAGE_KEY)
    const fingerprint = await getDeviceFingerprint()
    
    if (stored) {
      const userData: AnonymousUserData = JSON.parse(stored)
      
      // Update fingerprint if changed (device/browser updated)
      if (userData.fingerprint !== fingerprint) {
        userData.fingerprint = fingerprint
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userData))
      }
      
      return userData
    }
    
    // Create new anonymous user
    const newUser: AnonymousUserData = {
      anonymousId: generateAnonymousId(),
      fingerprint,
      createdAt: new Date().toISOString(),
      attemptCount: 0
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newUser))
    return newUser
    
  } catch (error) {
    console.error('Error managing anonymous user:', error)
    
    // Fallback - create minimal user data
    const fallbackUser: AnonymousUserData = {
      anonymousId: generateAnonymousId(),
      fingerprint: 'fallback_' + Date.now(),
      createdAt: new Date().toISOString(),
      attemptCount: 0
    }
    
    return fallbackUser
  }
}

// Check if user can make a free attempt
export function canMakeFreeAttempt(userData: AnonymousUserData): boolean {
  const today = new Date().toISOString().split('T')[0]
  
  // Check if user has already used their free attempt
  if (userData.attemptCount >= ATTEMPT_LIMIT) {
    return false
  }
  
  // Check if user has attempted today (additional safety check)
  if (userData.lastAttemptDate === today) {
    return false
  }
  
  return true
}

// Record an attempt
export async function recordAnonymousAttempt(): Promise<boolean> {
  try {
    const userData = await getAnonymousUser()
    const today = new Date().toISOString().split('T')[0]
    
    if (!canMakeFreeAttempt(userData)) {
      console.warn('Attempt blocked: User has exceeded free limit')
      return false
    }
    
    // Update local storage
    userData.attemptCount += 1
    userData.lastAttemptDate = today
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userData))
    
    return true
    
  } catch (error) {
    console.error('Error recording anonymous attempt:', error)
    return false
  }
}

// Get user's IP address (for server-side validation)
export async function getUserIPAddress(): Promise<string | null> {
  try {
    // Use a public IP service
    const response = await fetch('https://api.ipify.org?format=json')
    const data = await response.json()
    return data.ip
  } catch (error) {
    console.warn('Failed to get IP address:', error)
    return null
  }
}

// Reset user data (for testing/debugging)
export function resetAnonymousUser(): void {
  localStorage.removeItem(STORAGE_KEY)
  console.log('Anonymous user data reset')
}

// Get summary for debugging
export async function getAnonymousUserSummary(): Promise<{
  anonymousId: string
  fingerprint: string
  canAttempt: boolean
  attemptCount: number
  lastAttemptDate?: string
}> {
  const userData = await getAnonymousUser()
  
  return {
    anonymousId: userData.anonymousId,
    fingerprint: userData.fingerprint,
    canAttempt: canMakeFreeAttempt(userData),
    attemptCount: userData.attemptCount,
    lastAttemptDate: userData.lastAttemptDate
  }
}