#!/usr/bin/env node

/**
 * Upload 365-day audio files to Cloudflare R2 with voice organization
 * Uploads all generated audio files maintaining voice-based directory structure
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');

// Cloudflare R2 configuration
const ACCOUNT_ID = 'a1b5a9f8fe30547140da0739b89543a1';
const ACCESS_KEY_ID = '4fc1fb68c19e7f604910caa788808e1a';
const SECRET_ACCESS_KEY = '751277a672a4bd513e8e83eee39150e1fad3af5d78740cecc7075acb78db7d4c';
const BUCKET_NAME = 'speak60-audio';
const CDN_URL = 'https://cdn.speak60.app';

const CONCURRENT_UPLOADS = 5; // Limit concurrent uploads

function createSignedRequest(method, path, headers = {}, body = null) {
  const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const date = timestamp.substr(0, 8);
  
  const region = 'auto';
  const service = 's3';
  
  const canonicalHeaders = Object.keys(headers)
    .sort()
    .map(key => `${key.toLowerCase()}:${headers[key]}`)
    .join('\n');
    
  const signedHeaders = Object.keys(headers)
    .sort()
    .map(key => key.toLowerCase())
    .join(';');
    
  const payloadHash = crypto.createHash('sha256').update(body || '').digest('hex');
  
  const canonicalRequest = [
    method,
    path,
    '',
    canonicalHeaders + '\n',
    signedHeaders,
    payloadHash
  ].join('\n');
  
  const credentialScope = `${date}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    timestamp,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex')
  ].join('\n');
  
  const signingKey = createSigningKey(SECRET_ACCESS_KEY, date, region, service);
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');
  
  const authorization = `AWS4-HMAC-SHA256 Credential=${ACCESS_KEY_ID}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  
  return {
    ...headers,
    'Authorization': authorization,
    'X-Amz-Date': timestamp,
    'X-Amz-Content-Sha256': payloadHash
  };
}

function createSigningKey(secretKey, date, region, service) {
  const kDate = crypto.createHmac('sha256', 'AWS4' + secretKey).update(date).digest();
  const kRegion = crypto.createHmac('sha256', kDate).update(region).digest();
  const kService = crypto.createHmac('sha256', kRegion).update(service).digest();
  return crypto.createHmac('sha256', kService).update('aws4_request').digest();
}

async function uploadFile(filePath, objectKey) {
  console.log(`📤 Uploading: ${objectKey}`);
  
  const fileContent = fs.readFileSync(filePath);
  const contentType = 'audio/opus';
  
  const headers = {
    'Host': `${BUCKET_NAME}.${ACCOUNT_ID}.r2.cloudflarestorage.com`,
    'Content-Type': contentType,
    'Content-Length': fileContent.length.toString()
  };
  
  const signedHeaders = createSignedRequest('PUT', `/${objectKey}`, headers, fileContent);
  
  return new Promise((resolve, reject) => {
    const options = {
      hostname: `${BUCKET_NAME}.${ACCOUNT_ID}.r2.cloudflarestorage.com`,
      port: 443,
      path: `/${objectKey}`,
      method: 'PUT',
      headers: signedHeaders
    };
    
    const req = https.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 200) {
          const publicUrl = `${CDN_URL}/${objectKey}`;
          console.log(`   ✅ Success: ${publicUrl} (${(fileContent.length/1024).toFixed(1)} KB)`);
          resolve({ 
            success: true, 
            objectKey, 
            publicUrl,
            size: fileContent.length 
          });
        } else {
          console.error(`   ❌ Error: ${res.statusCode} - ${responseData}`);
          reject(new Error(`Upload failed: ${res.statusCode} - ${responseData}`));
        }
      });
    });
    
    req.on('error', (e) => {
      console.error(`   ❌ Request Error: ${e.message}`);
      reject(e);
    });
    
    req.setTimeout(30000, () => {
      console.error(`   ❌ Timeout: ${objectKey}`);
      req.destroy();
      reject(new Error('Upload timeout'));
    });
    
    req.write(fileContent);
    req.end();
  });
}

// Process uploads in batches
async function uploadBatch(files, batchSize = CONCURRENT_UPLOADS) {
  const results = [];
  const failed = [];
  
  for (let i = 0; i < files.length; i += batchSize) {
    const batch = files.slice(i, i + batchSize);
    console.log(`\n📦 Upload batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(files.length/batchSize)} (${batch.length} files)`);
    
    const batchPromises = batch.map(file => 
      uploadFile(file.filePath, file.objectKey).catch(error => ({ 
        ...file, 
        error: error.message 
      }))
    );
    
    const batchResults = await Promise.all(batchPromises);
    
    batchResults.forEach(result => {
      if (result.error) {
        failed.push(result);
        console.error(`💥 Failed: ${result.objectKey} - ${result.error}`);
      } else {
        results.push(result);
      }
    });
    
    // Rate limiting
    if (i + batchSize < files.length) {
      console.log('   ⏳ Waiting 1 second before next batch...');
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  return { results, failed };
}

async function uploadAll365Audio() {
  console.log('🚀 Speak60 - 365-Day Audio Upload to R2');
  console.log('========================================\n');
  
  const audioDir = path.join(__dirname, '../audio-365');
  const manifestPath = path.join(audioDir, 'manifest.json');
  
  if (!fs.existsSync(audioDir)) {
    console.error('❌ Audio directory not found. Run generate-365-audio-complete.js first.');
    process.exit(1);
  }
  
  if (!fs.existsSync(manifestPath)) {
    console.error('❌ Audio manifest not found. Generation may not be complete.');
    process.exit(1);
  }
  
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  console.log(`📋 Found ${manifest.totalFiles} audio files to upload`);
  console.log(`💾 Total size: ${(manifest.totalSize / 1024 / 1024).toFixed(1)} MB\n`);
  
  // Voice distribution
  console.log('🎭 Voice Distribution:');
  Object.entries(manifest.voiceDistribution).forEach(([voice, count]) => {
    console.log(`   ${voice}: ${count} files (${Math.round(count/manifest.totalFiles*100)}%)`);
  });
  
  // Prepare file list for upload
  const filesToUpload = manifest.files.map(file => ({
    filePath: path.join(audioDir, file.voice, file.fileName),
    objectKey: `v1/en-us/${file.voice}/${file.fileName}`,
    voice: file.voice,
    id: file.id,
    dayIndex: file.dayIndex
  }));
  
  console.log('\n🚀 Starting upload...');
  const startTime = Date.now();
  
  const { results, failed } = await uploadBatch(filesToUpload);
  
  const endTime = Date.now();
  const totalTime = Math.round((endTime - startTime) / 1000);
  const totalSize = results.reduce((sum, r) => sum + r.size, 0);
  
  console.log('\n📊 Upload Complete');
  console.log('==================\n');
  console.log(`✅ Successfully uploaded: ${results.length}/${manifest.totalFiles} files`);
  console.log(`🌐 CDN Base URL: ${CDN_URL}`);
  console.log(`💾 Total uploaded: ${(totalSize / 1024 / 1024).toFixed(1)} MB`);
  console.log(`⏱️  Upload time: ${totalTime} seconds`);
  
  if (failed.length > 0) {
    console.log(`\n❌ Failed uploads: ${failed.length}`);
    failed.forEach(f => {
      console.log(`   - ${f.objectKey}: ${f.error}`);
    });
  }
  
  // Upload updated manifest to R2 as well
  console.log(`\n📤 Uploading updated manifest...`);
  try {
    const updatedManifest = {
      ...manifest,
      uploadedAt: new Date().toISOString(),
      cdnBaseUrl: CDN_URL,
      uploadStats: {
        successful: results.length,
        failed: failed.length,
        totalSize: totalSize,
        uploadTime: totalTime
      },
      files: results.map(r => ({
        id: r.objectKey.split('/').pop().replace('.opus', ''),
        voice: r.objectKey.split('/')[2],
        fileName: r.objectKey.split('/').pop(),
        url: r.publicUrl,
        size: r.size
      }))
    };
    
    const manifestResult = await uploadFile(
      manifestPath, 
      'v1/365-manifest.json'
    );
    console.log(`   ✅ Manifest uploaded: ${CDN_URL}/v1/365-manifest.json`);
  } catch (error) {
    console.error(`💥 Failed to upload manifest: ${error.message}`);
  }
  
  // Save CDN manifest locally
  const cdnManifest = {
    version: '365.1.0',
    uploadedAt: new Date().toISOString(),
    totalFiles: results.length,
    baseUrl: CDN_URL,
    voiceDistribution: {},
    files: results.map(r => {
      const voice = r.objectKey.split('/')[2];
      cdnManifest.voiceDistribution = cdnManifest.voiceDistribution || {};
      cdnManifest.voiceDistribution[voice] = (cdnManifest.voiceDistribution[voice] || 0) + 1;
      
      return {
        id: r.objectKey.split('/').pop().replace('.opus', ''),
        voice: voice,
        url: r.publicUrl,
        size: r.size
      };
    })
  };
  
  const cdnManifestPath = path.join(__dirname, '../cdn-365-manifest.json');
  fs.writeFileSync(cdnManifestPath, JSON.stringify(cdnManifest, null, 2));
  console.log(`\n📋 CDN manifest saved: cdn-365-manifest.json`);
  
  if (results.length === manifest.totalFiles) {
    console.log('\n🎉 All 365 audio files uploaded successfully!');
    console.log('🚀 Speak60 365-Day system is now fully operational!');
    console.log(`\n🔗 Test URLs:`);
    console.log(`   Day 1 (Nova): ${CDN_URL}/v1/en-us/nova/day001.opus`);
    console.log(`   Day 2 (Echo): ${CDN_URL}/v1/en-us/echo/day002.opus`);
  }
  
  return { success: results, failed };
}

// Main execution
if (require.main === module) {
  uploadAll365Audio().catch(console.error);
}

module.exports = { uploadAll365Audio };