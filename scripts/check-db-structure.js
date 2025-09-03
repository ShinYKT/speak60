const fs = require('fs');
const path = require('path');

// .env.localファイルから環境変数を読み込む
function loadEnvLocal() {
  const envPath = path.join(__dirname, '.env.local');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf-8');
    const lines = envContent.split('\n');
    
    lines.forEach(line => {
      // コメント行と空行をスキップ
      if (line.trim() === '' || line.startsWith('#')) {
        return;
      }
      
      // 環境変数をパース
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        const value = match[2].trim().replace(/^["']|["']$/g, ''); // クォートを削除
        process.env[key] = value;
      }
    });
  }
}

loadEnvLocal();

const { createClient } = require('@supabase/supabase-js');

// 環境変数からSupabaseの設定を読み込む
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log('Supabase URL:', supabaseUrl);
console.log('Supabase Anon Key exists:', !!supabaseAnonKey);

if (!supabaseAnonKey) {
  console.error('❌ Supabase Anon Key is missing');
  process.exit(1);
}

// Supabaseクライアントを作成
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkDBStructure() {
  try {
    console.log('🔍 Checking current DB structure...');
    
    // vocabularyテーブルの情報を取得
    const { data, error } = await supabase
      .from('vocabulary')
      .select('*')
      .limit(1);
    
    if (error) {
      console.error('❌ Error fetching vocabulary table structure:', error);
      return;
    }
    
    console.log('✅ Successfully connected to Supabase');
    console.log('📋 Sample data from vocabulary table:');
    console.log(JSON.stringify(data, null, 2));
    
    // テーブルのカラム情報を取得
    const { data: columns, error: columnsError } = await supabase
      .from('information_schema.columns')
      .select('*')
      .eq('table_name', 'vocabulary')
      .eq('table_schema', 'public');
    
    if (columnsError) {
      console.error('❌ Error fetching column information:', columnsError);
      return;
    }
    
    console.log('\n📋 Vocabulary table columns:');
    columns.forEach(column => {
      console.log(`- ${column.column_name} (${column.data_type})`);
    });
    
    // vocabulary_meaningsテーブルの情報を取得
    const { data: meaningsData, error: meaningsError } = await supabase
      .from('vocabulary_meanings')
      .select('*')
      .limit(1);
    
    if (meaningsError) {
      console.error('❌ Error fetching vocabulary_meanings table structure:', meaningsError);
    } else {
      console.log('\n📋 Sample data from vocabulary_meanings table:');
      console.log(JSON.stringify(meaningsData, null, 2));
    }
    
    // vocabulary_meaningsテーブルのカラム情報を取得
    const { data: meaningsColumns, error: meaningsColumnsError } = await supabase
      .from('information_schema.columns')
      .select('*')
      .eq('table_name', 'vocabulary_meanings')
      .eq('table_schema', 'public');
    
    if (meaningsColumnsError) {
      console.error('❌ Error fetching vocabulary_meanings column information:', meaningsColumnsError);
    } else {
      console.log('\n📋 Vocabulary_meanings table columns:');
      meaningsColumns.forEach(column => {
        console.log(`- ${column.column_name} (${column.data_type})`);
      });
    }
    
    // vocabulary_tagsテーブルの情報を取得
    const { data: tagsData, error: tagsError } = await supabase
      .from('vocabulary_tags')
      .select('*')
      .limit(1);
    
    if (tagsError) {
      console.error('❌ Error fetching vocabulary_tags table structure:', tagsError);
    } else {
      console.log('\n📋 Sample data from vocabulary_tags table:');
      console.log(JSON.stringify(tagsData, null, 2));
    }
    
    // vocabulary_tagsテーブルのカラム情報を取得
    const { data: tagsColumns, error: tagsColumnsError } = await supabase
      .from('information_schema.columns')
      .select('*')
      .eq('table_name', 'vocabulary_tags')
      .eq('table_schema', 'public');
    
    if (tagsColumnsError) {
      console.error('❌ Error fetching vocabulary_tags column information:', tagsColumnsError);
    } else {
      console.log('\n📋 Vocabulary_tags table columns:');
      tagsColumns.forEach(column => {
        console.log(`- ${column.column_name} (${column.data_type})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// スクリプトを実行
checkDBStructure();