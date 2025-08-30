import crypto from 'crypto'
import { supabase } from '@/lib/supabase'

export interface EncryptionKey {
  id: string
  key_data: string
  algorithm: string
  created_at: Date
  status: 'active' | 'inactive' | 'revoked'
}

export interface EncryptedData {
  encrypted: string
  key_id: string
  iv: string
  algorithm: string
}

// AES-256-GCM encryption configuration
const ALGORITHM = 'aes-256-gcm'
const KEY_LENGTH = 32 // 256 bits
const IV_LENGTH = 16 // 128 bits
const TAG_LENGTH = 16 // 128 bits

export class DataEncryption {
  private static instance: DataEncryption
  private encryptionKeys: Map<string, Buffer> = new Map()

  private constructor() {}

  public static getInstance(): DataEncryption {
    if (!DataEncryption.instance) {
      DataEncryption.instance = new DataEncryption()
    }
    return DataEncryption.instance
  }

  // Generate a new encryption key
  async generateEncryptionKey(): Promise<string> {
    const keyData = crypto.randomBytes(KEY_LENGTH)
    const keyId = `key_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`

    try {
      // Store encrypted key in database
      const { error } = await supabase.from('encryption_keys').insert({
        id: keyId,
        key_data: this.encryptKeyData(keyData),
        algorithm: ALGORITHM,
        status: 'active'
      })

      if (error) throw error

      // Cache the key in memory
      this.encryptionKeys.set(keyId, keyData)

      return keyId
    } catch (error) {
      console.error('Failed to generate encryption key:', error)
      throw new Error('Failed to generate encryption key')
    }
  }

  // Get or generate the current active key
  async getCurrentEncryptionKey(): Promise<string> {
    try {
      const { data: keys, error } = await supabase
        .from('encryption_keys')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)

      if (error) throw error

      if (keys && keys.length > 0) {
        const key = keys[0]
        // Decrypt and cache the key
        const keyData = this.decryptKeyData(key.key_data)
        this.encryptionKeys.set(key.id, keyData)
        return key.id
      } else {
        // No active key found, generate a new one
        return await this.generateEncryptionKey()
      }
    } catch (error) {
      console.error('Failed to get current encryption key:', error)
      throw new Error('Failed to get encryption key')
    }
  }

  // Encrypt sensitive data
  async encrypt(data: string, keyId?: string): Promise<EncryptedData> {
    try {
      const activeKeyId = keyId || await this.getCurrentEncryptionKey()
      let keyData = this.encryptionKeys.get(activeKeyId)

      if (!keyData) {
        // Load key from database
        const { data: keyRecord, error } = await supabase
          .from('encryption_keys')
          .select('key_data')
          .eq('id', activeKeyId)
          .eq('status', 'active')
          .single()

        if (error || !keyRecord) {
          throw new Error('Encryption key not found or inactive')
        }

        keyData = this.decryptKeyData(keyRecord.key_data)
        this.encryptionKeys.set(activeKeyId, keyData)
      }

      // Generate IV
      const iv = crypto.randomBytes(IV_LENGTH)
      
      // Create cipher
      const cipher = crypto.createCipherGCM(ALGORITHM, keyData, iv)
      
      // Encrypt data
      let encrypted = cipher.update(data, 'utf8', 'hex')
      encrypted += cipher.final('hex')
      
      // Get authentication tag
      const tag = cipher.getAuthTag()
      
      // Combine encrypted data and tag
      const encryptedWithTag = encrypted + tag.toString('hex')

      return {
        encrypted: encryptedWithTag,
        key_id: activeKeyId,
        iv: iv.toString('hex'),
        algorithm: ALGORITHM
      }
    } catch (error) {
      console.error('Encryption failed:', error)
      throw new Error('Failed to encrypt data')
    }
  }

  // Decrypt sensitive data
  async decrypt(encryptedData: EncryptedData): Promise<string> {
    try {
      let keyData = this.encryptionKeys.get(encryptedData.key_id)

      if (!keyData) {
        // Load key from database
        const { data: keyRecord, error } = await supabase
          .from('encryption_keys')
          .select('key_data')
          .eq('id', encryptedData.key_id)
          .single()

        if (error || !keyRecord) {
          throw new Error('Encryption key not found')
        }

        keyData = this.decryptKeyData(keyRecord.key_data)
        this.encryptionKeys.set(encryptedData.key_id, keyData)
      }

      // Extract encrypted data and tag
      const encryptedWithTag = encryptedData.encrypted
      const encrypted = encryptedWithTag.slice(0, -TAG_LENGTH * 2)
      const tag = Buffer.from(encryptedWithTag.slice(-TAG_LENGTH * 2), 'hex')
      
      // Create decipher
      const iv = Buffer.from(encryptedData.iv, 'hex')
      const decipher = crypto.createDecipherGCM(encryptedData.algorithm, keyData, iv)
      decipher.setAuthTag(tag)
      
      // Decrypt data
      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')

      return decrypted
    } catch (error) {
      console.error('Decryption failed:', error)
      throw new Error('Failed to decrypt data')
    }
  }

  // Encrypt key data for storage (using environment master key)
  private encryptKeyData(keyData: Buffer): string {
    const masterKey = this.getMasterKey()
    const iv = crypto.randomBytes(IV_LENGTH)
    const cipher = crypto.createCipherGCM(ALGORITHM, masterKey, iv)
    
    let encrypted = cipher.update(keyData, undefined, 'hex')
    encrypted += cipher.final('hex')
    
    const tag = cipher.getAuthTag()
    
    return iv.toString('hex') + encrypted + tag.toString('hex')
  }

  // Decrypt key data from storage
  private decryptKeyData(encryptedKeyData: string): Buffer {
    const masterKey = this.getMasterKey()
    
    const iv = Buffer.from(encryptedKeyData.slice(0, IV_LENGTH * 2), 'hex')
    const encrypted = encryptedKeyData.slice(IV_LENGTH * 2, -(TAG_LENGTH * 2))
    const tag = Buffer.from(encryptedKeyData.slice(-(TAG_LENGTH * 2)), 'hex')
    
    const decipher = crypto.createDecipherGCM(ALGORITHM, masterKey, iv)
    decipher.setAuthTag(tag)
    
    let decrypted = decipher.update(encrypted, 'hex')
    decrypted = Buffer.concat([decrypted, decipher.final()])
    
    return decrypted
  }

  // Get master key from environment
  private getMasterKey(): Buffer {
    const masterKey = process.env.ENCRYPTION_MASTER_KEY
    if (!masterKey) {
      throw new Error('ENCRYPTION_MASTER_KEY environment variable not set')
    }
    
    return Buffer.from(masterKey, 'hex')
  }

  // Rotate encryption keys (mark old as inactive, generate new)
  async rotateEncryptionKey(): Promise<string> {
    try {
      // Mark current active keys as inactive
      await supabase
        .from('encryption_keys')
        .update({ status: 'inactive' })
        .eq('status', 'active')

      // Generate new active key
      return await this.generateEncryptionKey()
    } catch (error) {
      console.error('Failed to rotate encryption key:', error)
      throw new Error('Failed to rotate encryption key')
    }
  }

  // Revoke a specific key
  async revokeKey(keyId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('encryption_keys')
        .update({ status: 'revoked' })
        .eq('id', keyId)

      if (error) throw error

      // Remove from cache
      this.encryptionKeys.delete(keyId)
    } catch (error) {
      console.error('Failed to revoke encryption key:', error)
      throw new Error('Failed to revoke encryption key')
    }
  }
}

// Convenience functions
export const encryption = DataEncryption.getInstance()

export async function encryptSensitiveData(data: string): Promise<EncryptedData> {
  return encryption.encrypt(data)
}

export async function decryptSensitiveData(encryptedData: EncryptedData): Promise<string> {
  return encryption.decrypt(encryptedData)
}

// Hash function for one-way data (passwords, tokens)
export function hashData(data: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(data, actualSalt, 100000, 64, 'sha512').toString('hex')
  return { hash, salt: actualSalt }
}

export function verifyHash(data: string, hash: string, salt: string): boolean {
  const computedHash = crypto.pbkdf2Sync(data, salt, 100000, 64, 'sha512').toString('hex')
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(computedHash, 'hex'))
}