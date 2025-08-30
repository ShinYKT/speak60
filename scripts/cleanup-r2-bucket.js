#!/usr/bin/env node

/**
 * CloudFlare R2 Bucket Cleanup Script
 * Deletes all existing files before uploading new 365-day audio collection
 */

const https = require('https');
const crypto = require('crypto');

// Cloudflare R2 configuration
const ACCOUNT_ID = 'a1b5a9f8fe30547140da0739b89543a1';
const ACCESS_KEY_ID = '4fc1fb68c19e7f604910caa788808e1a';
const SECRET_ACCESS_KEY = '751277a672a4bd513e8e83eee39150e1fad3af5d78740cecc7075acb78db7d4c';
const BUCKET_NAME = 'speak60-audio';

function createSigningKey(secretKey, date, region, service) {
  const kDate = crypto.createHmac('sha256', 'AWS4' + secretKey).update(date).digest();
  const kRegion = crypto.createHmac('sha256', kDate).update(region).digest();
  const kService = crypto.createHmac('sha256', kRegion).update(service).digest();
  return crypto.createHmac('sha256', kService).update('aws4_request').digest();
}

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

async function deleteFile(objectKey) {
  console.log(`🗑️  Deleting: ${objectKey}`);
  
  const headers = {
    'Host': `${BUCKET_NAME}.${ACCOUNT_ID}.r2.cloudflarestorage.com`
  };
  
  const signedHeaders = createSignedRequest('DELETE', `/${objectKey}`, headers);
  
  return new Promise((resolve, reject) => {
    const options = {
      hostname: `${BUCKET_NAME}.${ACCOUNT_ID}.r2.cloudflarestorage.com`,
      port: 443,
      path: `/${objectKey}`,
      method: 'DELETE',
      headers: signedHeaders
    };
    
    const req = https.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 204) {
          console.log(`   ✅ Deleted: ${objectKey}`);
          resolve({ success: true, objectKey });
        } else {
          console.error(`   ❌ Error: ${res.statusCode} - ${responseData}`);
          reject(new Error(`Delete failed: ${res.statusCode} - ${responseData}`));
        }
      });
    });
    
    req.on('error', (e) => {
      console.error(`   ❌ Request Error: ${e.message}`);
      reject(e);
    });
    
    req.setTimeout(10000, () => {
      console.error(`   ❌ Timeout: ${objectKey}`);
      req.destroy();
      reject(new Error('Delete timeout'));
    });
    
    req.end();
  });
}

async function deleteBatch(files, batchSize = 5) {
  const results = [];
  const failed = [];
  
  for (let i = 0; i < files.length; i += batchSize) {
    const batch = files.slice(i, i + batchSize);
    console.log(`\n🗑️  Delete batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(files.length/batchSize)} (${batch.length} files)`);
    
    const batchPromises = batch.map(file => 
      deleteFile(file).catch(error => ({ 
        objectKey: file, 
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

async function cleanupR2Bucket() {
  console.log('🧹 CloudFlare R2 Bucket Cleanup');
  console.log('===============================\n');
  
  // Files to delete (extracted from previous list command)
  const filesToDelete = [
    // Old 30-day files
    'v1/en-us/female/day001.opus', 'v1/en-us/female/day002.opus', 'v1/en-us/female/day003.opus',
    'v1/en-us/female/day004.opus', 'v1/en-us/female/day005.opus', 'v1/en-us/female/day006.opus',
    'v1/en-us/female/day007.opus', 'v1/en-us/female/day008.opus', 'v1/en-us/female/day009.opus',
    'v1/en-us/female/day010.opus', 'v1/en-us/female/day011.opus', 'v1/en-us/female/day012.opus',
    'v1/en-us/female/day013.opus', 'v1/en-us/female/day014.opus', 'v1/en-us/female/day015.opus',
    'v1/en-us/female/day016.opus', 'v1/en-us/female/day017.opus', 'v1/en-us/female/day018.opus',
    'v1/en-us/female/day019.opus', 'v1/en-us/female/day020.opus', 'v1/en-us/female/day021.opus',
    'v1/en-us/female/day022.opus', 'v1/en-us/female/day023.opus', 'v1/en-us/female/day024.opus',
    'v1/en-us/female/day025.opus', 'v1/en-us/female/day026.opus', 'v1/en-us/female/day027.opus',
    'v1/en-us/female/day028.opus', 'v1/en-us/female/day029.opus', 'v1/en-us/female/day030.opus',
    
    // Test files (ph001-ph030)
    'v1/en-us/female/ph001.opus', 'v1/en-us/female/ph002.opus', 'v1/en-us/female/ph003.opus',
    'v1/en-us/female/ph004.opus', 'v1/en-us/female/ph005.opus', 'v1/en-us/female/ph006.opus',
    'v1/en-us/female/ph007.opus', 'v1/en-us/female/ph008.opus', 'v1/en-us/female/ph009.opus',
    'v1/en-us/female/ph010.opus', 'v1/en-us/female/ph011.opus', 'v1/en-us/female/ph012.opus',
    'v1/en-us/female/ph013.opus', 'v1/en-us/female/ph014.opus', 'v1/en-us/female/ph015.opus',
    'v1/en-us/female/ph016.opus', 'v1/en-us/female/ph017.opus', 'v1/en-us/female/ph018.opus',
    'v1/en-us/female/ph019.opus', 'v1/en-us/female/ph020.opus', 'v1/en-us/female/ph021.opus',
    'v1/en-us/female/ph022.opus', 'v1/en-us/female/ph023.opus', 'v1/en-us/female/ph024.opus',
    'v1/en-us/female/ph025.opus', 'v1/en-us/female/ph026.opus', 'v1/en-us/female/ph027.opus',
    'v1/en-us/female/ph028.opus', 'v1/en-us/female/ph029.opus', 'v1/en-us/female/ph030.opus',
    
    // Old manifest
    'v1/manifest.json'
  ];
  
  console.log(`📋 Found ${filesToDelete.length} files to delete\n`);
  
  const startTime = Date.now();
  
  const { results, failed } = await deleteBatch(filesToDelete);
  
  const endTime = Date.now();
  const totalTime = Math.round((endTime - startTime) / 1000);
  
  console.log('\n📊 Cleanup Complete');
  console.log('===================\n');
  console.log(`✅ Successfully deleted: ${results.length}/${filesToDelete.length} files`);
  console.log(`⏱️  Cleanup time: ${totalTime} seconds`);
  
  if (failed.length > 0) {
    console.log(`\n❌ Failed deletions: ${failed.length}`);
    failed.forEach(f => {
      console.log(`   - ${f.objectKey}: ${f.error}`);
    });
  }
  
  if (results.length === filesToDelete.length) {
    console.log('\n🎉 All old files cleaned up successfully!');
    console.log('💡 Ready for 365-day audio upload!');
  }
  
  return { success: results, failed };
}

// Main execution
if (require.main === module) {
  cleanupR2Bucket().catch(console.error);
}

module.exports = { cleanupR2Bucket };