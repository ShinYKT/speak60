#!/usr/bin/env node

/**
 * Cloudflare R2 CORS設定スクリプト
 */

require('dotenv').config({ path: '.env.local' });

const { S3Client, PutBucketCorsCommand, GetBucketCorsCommand } = require('@aws-sdk/client-s3');

const R2_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.CLOUDFLARE_R2_BUCKET_NAME || 'speak60-audio';

// Create R2 client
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

// CORS設定
const corsConfiguration = {
  CORSRules: [
    {
      ID: 'AllowLocalDev',
      AllowedHeaders: ['*'],
      AllowedMethods: ['GET', 'HEAD'],
      AllowedOrigins: [
        'http://localhost:3000',
        'http://localhost:3001', 
        'http://localhost:3002',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001',
        'http://127.0.0.1:3002'
      ],
      MaxAgeSeconds: 3600,
    },
    {
      ID: 'AllowProduction',
      AllowedHeaders: ['*'],
      AllowedMethods: ['GET', 'HEAD'],
      AllowedOrigins: [
        'https://speak60.app',
        'https://www.speak60.app'
      ],
      MaxAgeSeconds: 86400, // 24 hours
    }
  ],
};

// 現在のCORS設定を取得
async function getCurrentCors() {
  try {
    const client = createR2Client();
    const command = new GetBucketCorsCommand({
      Bucket: R2_BUCKET_NAME,
    });
    
    const response = await client.send(command);
    return response.CORSRules;
  } catch (error) {
    if (error.name === 'NoSuchCORSConfiguration') {
      return null; // CORS設定がない
    }
    throw error;
  }
}

// CORS設定を適用
async function setCors() {
  try {
    const client = createR2Client();
    
    console.log(`🔧 Setting CORS configuration for bucket: ${R2_BUCKET_NAME}`);
    
    const command = new PutBucketCorsCommand({
      Bucket: R2_BUCKET_NAME,
      CORSConfiguration: corsConfiguration,
    });
    
    await client.send(command);
    
    console.log('✅ CORS configuration applied successfully!');
    console.log('\nCORS Rules:');
    
    corsConfiguration.CORSRules.forEach((rule, index) => {
      console.log(`\n${index + 1}. ${rule.ID}:`);
      console.log(`   Methods: ${rule.AllowedMethods.join(', ')}`);
      console.log(`   Origins: ${rule.AllowedOrigins.join(', ')}`);
      console.log(`   Max Age: ${rule.MaxAgeSeconds} seconds`);
    });
    
    return true;
    
  } catch (error) {
    console.error('❌ Failed to set CORS configuration:', error.message);
    return false;
  }
}

// メイン処理
async function main() {
  console.log('🚀 Cloudflare R2 CORS Setup\n');
  console.log('===========================\n');
  
  // 認証情報チェック
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    console.error('❌ Missing Cloudflare R2 credentials in .env.local');
    process.exit(1);
  }
  
  console.log(`🪣 Target bucket: ${R2_BUCKET_NAME}`);
  
  try {
    // 現在のCORS設定を確認
    console.log('\n🔍 Checking current CORS configuration...');
    const currentCors = await getCurrentCors();
    
    if (currentCors) {
      console.log('📋 Current CORS rules found:');
      currentCors.forEach((rule, index) => {
        console.log(`   ${index + 1}. ${rule.ID || 'Unnamed'}: ${rule.AllowedOrigins?.join(', ')}`);
      });
    } else {
      console.log('📋 No existing CORS configuration found');
    }
    
    // 新しいCORS設定を適用
    console.log('\n⚙️  Applying new CORS configuration...');
    const success = await setCors();
    
    if (success) {
      console.log('\n🎉 CORS setup complete!');
      console.log('   Your audio files should now be accessible from:');
      console.log('   - Local development (localhost:3000-3002)');
      console.log('   - Production (speak60.app)');
      console.log('\n💡 Note: It may take a few minutes for changes to propagate');
    } else {
      console.log('\n❌ CORS setup failed. Please check your credentials and try again.');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n❌ Error during CORS setup:', error.message);
    process.exit(1);
  }
}

// スクリプト実行
if (require.main === module) {
  main().catch(console.error);
}