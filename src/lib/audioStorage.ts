import fs from 'fs'
import path from 'path'
import { promisify } from 'util'
import { db } from './database'

// Audio file storage configuration
export const AUDIO_STORAGE_CONFIG = {
  // Storage directory for temporary audio files
  STORAGE_DIR: path.join(process.cwd(), 'tmp', 'audio'),
  
  // Maximum storage time: 24 hours (in milliseconds)
  MAX_STORAGE_TIME: 24 * 60 * 60 * 1000, // 24 hours
  
  // Cleanup job interval: run every hour
  CLEANUP_INTERVAL: 60 * 60 * 1000, // 1 hour
  
  // Maximum file size: 10MB
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  
  // Allowed file extensions
  ALLOWED_EXTENSIONS: ['.webm', '.wav', '.mp3', '.m4a', '.opus'],
}

// Audio file metadata interface
export interface AudioFileMetadata {
  id: string                    // Unique file identifier
  originalName: string          // Original filename from client
  storedPath: string           // Full path where file is stored
  mimeType: string             // MIME type (audio/webm, etc.)
  size: number                 // File size in bytes
  userId?: string              // User ID (if authenticated)
  anonymousId?: string         // Anonymous user ID
  phraseId: string             // Associated phrase ID
  createdAt: number            // Creation timestamp
  expiresAt: number            // Expiration timestamp
  scoringCompleted: boolean    // Whether scoring was completed
  scoringResult?: any          // Scoring result (optional)
}

// Ensure storage directory exists
export function ensureStorageDirectory(): void {
  if (!fs.existsSync(AUDIO_STORAGE_CONFIG.STORAGE_DIR)) {
    fs.mkdirSync(AUDIO_STORAGE_CONFIG.STORAGE_DIR, { recursive: true })
    console.log('Created audio storage directory:', AUDIO_STORAGE_CONFIG.STORAGE_DIR)
  }
}

// Generate unique file ID
export function generateFileId(): string {
  const timestamp = Date.now().toString(36)
  const randomId = Math.random().toString(36).substring(2)
  return `audio_${timestamp}_${randomId}`
}

// Store audio file temporarily
export async function storeAudioFile(params: {
  audioBlob: Blob
  userId?: string
  anonymousId?: string
  phraseId: string
  originalName?: string
}): Promise<AudioFileMetadata> {
  const { audioBlob, userId, anonymousId, phraseId, originalName = 'recording.webm' } = params
  
  ensureStorageDirectory()
  
  // Generate unique file ID and path
  const fileId = generateFileId()
  const fileExtension = path.extname(originalName) || '.webm'
  const fileName = `${fileId}${fileExtension}`
  const storedPath = path.join(AUDIO_STORAGE_CONFIG.STORAGE_DIR, fileName)
  
  // Validate file size
  if (audioBlob.size > AUDIO_STORAGE_CONFIG.MAX_FILE_SIZE) {
    throw new Error(`Audio file too large: ${audioBlob.size} bytes (max: ${AUDIO_STORAGE_CONFIG.MAX_FILE_SIZE} bytes)`)
  }
  
  // Validate file extension
  if (!AUDIO_STORAGE_CONFIG.ALLOWED_EXTENSIONS.includes(fileExtension.toLowerCase())) {
    throw new Error(`Unsupported audio format: ${fileExtension}`)
  }
  
  try {
    // Convert Blob to Buffer and write to filesystem
    const arrayBuffer = await audioBlob.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    
    await promisify(fs.writeFile)(storedPath, buffer)
    
    // Create metadata
    const now = Date.now()
    const metadata: AudioFileMetadata = {
      id: fileId,
      originalName,
      storedPath,
      mimeType: audioBlob.type || 'audio/webm',
      size: audioBlob.size,
      userId,
      anonymousId,
      phraseId,
      createdAt: now,
      expiresAt: now + AUDIO_STORAGE_CONFIG.MAX_STORAGE_TIME,
      scoringCompleted: false
    }
    
    // Store metadata in database
    await db.storeAudioFileMetadata({
      id: fileId,
      userId,
      anonymousId,
      phraseId,
      originalName,
      storedPath,
      mimeType: audioBlob.type || 'audio/webm',
      fileSize: audioBlob.size,
      expiresAt: new Date(metadata.expiresAt)
    })
    
    console.log('Stored audio file:', {
      fileId,
      size: audioBlob.size,
      expiresAt: new Date(metadata.expiresAt).toISOString()
    })
    
    return metadata
    
  } catch (error) {
    console.error('Failed to store audio file:', error)
    
    // Clean up file if it was created
    try {
      if (fs.existsSync(storedPath)) {
        await promisify(fs.unlink)(storedPath)
      }
    } catch (cleanupError) {
      console.error('Failed to cleanup file after error:', cleanupError)
    }
    
    throw new Error('Failed to store audio file')
  }
}

// Update file metadata when scoring is completed
export async function markScoringCompleted(fileId: string, scoringResult?: any): Promise<boolean> {
  try {
    await db.updateAudioFileScoring(fileId, scoringResult)
    return true
  } catch (error) {
    console.error('Failed to mark scoring completed:', error)
    return false
  }
}

// Get file metadata
export async function getFileMetadata(fileId: string): Promise<AudioFileMetadata | null> {
  try {
    const dbFile = await db.getAudioFile(fileId)
    if (!dbFile) return null
    
    return {
      id: dbFile.id,
      originalName: dbFile.original_name,
      storedPath: dbFile.stored_path,
      mimeType: dbFile.mime_type,
      size: dbFile.file_size,
      userId: dbFile.user_id || undefined,
      anonymousId: dbFile.anonymous_id || undefined,
      phraseId: dbFile.phrase_id,
      createdAt: new Date(dbFile.created_at).getTime(),
      expiresAt: new Date(dbFile.expires_at).getTime(),
      scoringCompleted: dbFile.scoring_completed,
      scoringResult: dbFile.scoring_result
    }
  } catch (error) {
    console.error('Failed to get file metadata:', error)
    return null
  }
}

// Check if file has expired
export function isFileExpired(metadata: AudioFileMetadata): boolean {
  return Date.now() > metadata.expiresAt
}

// Delete a specific audio file
export async function deleteAudioFile(fileId: string): Promise<boolean> {
  const metadata = await getFileMetadata(fileId)
  if (!metadata) {
    console.warn('Attempted to delete non-existent file:', fileId)
    return false
  }
  
  try {
    // Delete file from filesystem
    if (fs.existsSync(metadata.storedPath)) {
      await promisify(fs.unlink)(metadata.storedPath)
      console.log('Deleted audio file:', metadata.storedPath)
    }
    
    return true
    
  } catch (error) {
    console.error('Failed to delete audio file:', fileId, error)
    return false
  }
}

// Cleanup expired files using database function
export async function cleanupExpiredFiles(): Promise<{
  deletedCount: number
  failedCount: number
  errors: string[]
}> {
  try {
    const deletedCount = await db.cleanupExpiredAudioFiles()
    
    const result = { deletedCount, failedCount: 0, errors: [] }
    
    if (deletedCount > 0) {
      console.log('Cleanup completed:', result)
    }
    
    return result
  } catch (error) {
    console.error('Failed to cleanup expired files:', error)
    return {
      deletedCount: 0,
      failedCount: 1,
      errors: ['Database cleanup failed']
    }
  }
}

// Get storage statistics (deprecated - database handles tracking)
export function getStorageStats(): {
  totalFiles: number
  totalSize: number
  expiredFiles: number
  oldestFile?: Date
  newestFile?: Date
} {
  console.warn('getStorageStats is deprecated - use database queries instead')
  return {
    totalFiles: 0,
    totalSize: 0,
    expiredFiles: 0,
    oldestFile: undefined,
    newestFile: undefined
  }
}

// Format file size for human reading
export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }
  
  return `${size.toFixed(1)} ${units[unitIndex]}`
}

// Minimal stub to satisfy test route import
export function listStoredFiles(): AudioFileMetadata[] {
  return []
}

// Auto-cleanup initialization (start periodic cleanup)
let cleanupInterval: NodeJS.Timeout | null = null

export function startAutoCleanup(): void {
  if (cleanupInterval) {
    console.log('Auto-cleanup already running')
    return
  }
  
  console.log('Starting audio file auto-cleanup (runs every hour)')
  
  // Run cleanup immediately
  cleanupExpiredFiles()
  
  // Set up periodic cleanup
  cleanupInterval = setInterval(() => {
    cleanupExpiredFiles()
  }, AUDIO_STORAGE_CONFIG.CLEANUP_INTERVAL)
}

export function stopAutoCleanup(): void {
  if (cleanupInterval) {
    clearInterval(cleanupInterval)
    cleanupInterval = null
    console.log('Stopped audio file auto-cleanup')
  }
}
