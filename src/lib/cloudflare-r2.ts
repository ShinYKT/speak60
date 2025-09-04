import { S3Client, PutObjectCommand, ListObjectsV2Command, HeadObjectCommand } from '@aws-sdk/client-s3';
import * as mime from 'mime-types';
import fs from 'fs/promises';
import path from 'path';

// Cloudflare R2 configuration
const R2_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.CLOUDFLARE_R2_BUCKET_NAME || 'speak60-audio';

// Create S3-compatible client for Cloudflare R2
function createR2Client() {
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    throw new Error('Missing Cloudflare R2 credentials in environment variables');
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
  });
}

/**
 * Upload a file to Cloudflare R2
 */
export async function uploadToR2(
  filePath: string,
  r2Key: string,
  options?: {
    contentType?: string;
    cacheControl?: string;
    metadata?: Record<string, string>;
  }
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const client = createR2Client();
    
    // Read file
    const fileBuffer = await fs.readFile(filePath);
    const contentType = options?.contentType || (mime as any).lookup(filePath) || 'application/octet-stream';
    
    // Prepare upload command
    const command = new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: r2Key,
      Body: fileBuffer,
      ContentType: contentType,
      CacheControl: options?.cacheControl || 'public, max-age=31536000', // 1 year cache
      Metadata: options?.metadata,
    });
    
    // Upload to R2
    await client.send(command);
    
    // Generate public URL (if using custom domain)
    const cdnUrl = process.env.NEXT_PUBLIC_CDN_URL || `https://cdn.speak60.app`;
    const publicUrl = `${cdnUrl}/${r2Key}`;
    
    console.log(`✅ Uploaded to R2: ${r2Key}`);
    return { success: true, url: publicUrl };
    
  } catch (error) {
    console.error(`❌ Failed to upload to R2:`, error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Upload content directly to R2 (from string/buffer)
 */
export async function uploadContentToR2(
  content: string | Buffer,
  r2Key: string,
  contentType: string = 'text/plain'
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const client = createR2Client();
    
    const command = new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: r2Key,
      Body: content,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000',
    });
    
    await client.send(command);
    
    const cdnUrl = process.env.NEXT_PUBLIC_CDN_URL || `https://cdn.speak60.app`;
    const publicUrl = `${cdnUrl}/${r2Key}`;
    
    console.log(`✅ Uploaded content to R2: ${r2Key}`);
    return { success: true, url: publicUrl };
    
  } catch (error) {
    console.error(`❌ Failed to upload content to R2:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * List objects in R2 bucket
 */
export async function listR2Objects(prefix?: string): Promise<{
  success: boolean;
  objects?: string[];
  error?: string;
}> {
  try {
    const client = createR2Client();
    
    const command = new ListObjectsV2Command({
      Bucket: R2_BUCKET_NAME,
      Prefix: prefix,
      MaxKeys: 1000,
    });
    
    const response = await client.send(command);
    const objects = response.Contents?.map(obj => obj.Key || '') || [];
    
    return { success: true, objects };
    
  } catch (error) {
    console.error(`❌ Failed to list R2 objects:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Check if an object exists in R2
 */
export async function checkR2Object(r2Key: string): Promise<boolean> {
  try {
    const client = createR2Client();
    
    const command = new HeadObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: r2Key,
    });
    
    await client.send(command);
    return true;
    
  } catch (error) {
    // Object doesn't exist or error
    return false;
  }
}

/**
 * Upload multiple files to R2
 */
export async function batchUploadToR2(
  files: Array<{ localPath: string; r2Key: string; contentType?: string }>
): Promise<{ successful: string[]; failed: string[] }> {
  const successful: string[] = [];
  const failed: string[] = [];
  
  for (const file of files) {
    const result = await uploadToR2(file.localPath, file.r2Key, {
      contentType: file.contentType,
    });
    
    if (result.success) {
      successful.push(file.r2Key);
    } else {
      failed.push(file.r2Key);
    }
  }
  
  return { successful, failed };
}

/**
 * Upload all phrase audio files to R2
 */
export async function uploadPhraseAudioFiles(): Promise<{
  success: boolean;
  uploaded?: number;
  failed?: number;
  error?: string;
}> {
  try {
    // Load phrase data
    const phrasesPath = path.join(process.cwd(), 'data', 'phrases.json');
    const phrasesData = JSON.parse(await fs.readFile(phrasesPath, 'utf-8'));
    
    let uploadedCount = 0;
    let failedCount = 0;
    
    for (const phrase of phrasesData.phrases) {
      const { id, audioUrl } = phrase;
      
      // For now, create a dummy audio file
      // In production, this would be the actual LJ Speech file
      const dummyAudioContent = `This is a placeholder for audio file ${id}`;
      const r2Key = audioUrl.replace(/^\//, ''); // Remove leading slash
      
      const result = await uploadContentToR2(
        dummyAudioContent,
        r2Key,
        'audio/opus'
      );
      
      if (result.success) {
        uploadedCount++;
      } else {
        failedCount++;
      }
    }
    
    console.log(`\n📊 Upload Summary:`);
    console.log(`   ✅ Successfully uploaded: ${uploadedCount} files`);
    console.log(`   ❌ Failed: ${failedCount} files`);
    
    return { 
      success: failedCount === 0, 
      uploaded: uploadedCount, 
      failed: failedCount 
    };
    
  } catch (error) {
    console.error('Error uploading phrase audio files:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
