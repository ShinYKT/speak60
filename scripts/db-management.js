#!/usr/bin/env node

/**
 * Database Management Utilities for Phrases
 * Provides common operations for SQLite phrase database
 */

require('dotenv').config({ path: '.env.local' });
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '../data/phrases.db');

console.log('🗄️  Phrase Database Management\n');
console.log('============================\n');

function getDatabase() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(`Database not found: ${DB_PATH}. Run setup-phrases-db.js first.`);
  }
  return new Database(DB_PATH);
}

// Show database statistics
function showStats() {
  const db = getDatabase();
  
  const stats = {
    total: db.prepare('SELECT COUNT(*) as count FROM phrases').get().count,
    completed: db.prepare("SELECT COUNT(*) as count FROM phrases WHERE japanese != ''").get().count,
    byProgress: db.prepare(`
      SELECT 
        CASE 
          WHEN japanese != '' THEN 'Completed'
          ELSE 'Pending'
        END as status,
        COUNT(*) as count
      FROM phrases 
      GROUP BY status
    `).all(),
    byWordCount: db.prepare(`
      SELECT word_count, COUNT(*) as count, 
             SUM(CASE WHEN japanese != '' THEN 1 ELSE 0 END) as completed
      FROM phrases 
      WHERE word_count BETWEEN 3 AND 8
      GROUP BY word_count 
      ORDER BY word_count
    `).all(),
    recentUpdates: db.prepare(`
      SELECT id, text, japanese, updated_at
      FROM phrases 
      WHERE japanese != ''
      ORDER BY updated_at DESC 
      LIMIT 5
    `).all()
  };
  
  console.log('📊 Database Statistics:');
  console.log(`   Total phrases: ${stats.total}`);
  console.log(`   Completed: ${stats.completed} (${Math.round(stats.completed/stats.total*100)}%)`);
  console.log(`   Remaining: ${stats.total - stats.completed}\n`);
  
  console.log('📈 Progress by Status:');
  stats.byProgress.forEach(({status, count}) => {
    console.log(`   ${status}: ${count} phrases`);
  });
  
  console.log('\n📝 Progress by Word Count (3-8 words):');
  stats.byWordCount.forEach(({word_count, count, completed}) => {
    const progress = Math.round(completed/count*100);
    console.log(`   ${word_count} words: ${completed}/${count} (${progress}%)`);
  });
  
  if (stats.recentUpdates.length > 0) {
    console.log('\n🔄 Recent Updates:');
    stats.recentUpdates.forEach(({id, text, japanese, updated_at}) => {
      console.log(`   ${id}: "${text}" → "${japanese}"`);
    });
  }
  
  db.close();
}

// Export phrases to JSON for API
function exportToJSON(limit = null) {
  const db = getDatabase();
  
  let query = `
    SELECT 
      id, text, normalized_text, audio_file, audio_url,
      word_count, duration, complexity,
      japanese, pronunciation, tips, category, difficulty, level,
      day_index, targets, wpm_target, hint,
      created_at, updated_at
    FROM phrases
    ORDER BY word_count, complexity, id
  `;
  
  if (limit) {
    query += ` LIMIT ${limit}`;
  }
  
  const phrases = db.prepare(query).all();
  
  // Process phrases for API format
  const processedPhrases = phrases.map(phrase => ({
    ...phrase,
    targets: phrase.targets ? JSON.parse(phrase.targets) : [],
    // Convert audio_url to use LJ Speech ID format
    audioUrl: `/v1/en-us/female/${phrase.id}.opus`
  }));
  
  const output = {
    metadata: {
      version: '2.0.0',
      createdAt: new Date().toISOString(),
      totalPhrases: processedPhrases.length,
      source: 'LJ Speech Dataset 1.1 + Manual Curation',
      description: 'Complete learning phrases with manual Japanese translations'
    },
    statistics: {
      total: processedPhrases.length,
      completed: processedPhrases.filter(p => p.japanese).length,
      byWordCount: {},
      byComplexity: {},
      byDifficulty: {}
    },
    phrases: processedPhrases
  };
  
  // Calculate statistics
  processedPhrases.forEach(phrase => {
    output.statistics.byWordCount[phrase.word_count] = (output.statistics.byWordCount[phrase.word_count] || 0) + 1;
    output.statistics.byComplexity[phrase.complexity] = (output.statistics.byComplexity[phrase.complexity] || 0) + 1;
    if (phrase.difficulty > 0) {
      output.statistics.byDifficulty[phrase.difficulty] = (output.statistics.byDifficulty[phrase.difficulty] || 0) + 1;
    }
  });
  
  const outputFile = path.join(__dirname, '../data/phrases-export.json');
  fs.writeFileSync(outputFile, JSON.stringify(output, null, 2));
  
  console.log(`📤 Exported ${processedPhrases.length} phrases to: ${outputFile}`);
  console.log(`   Completed: ${output.statistics.completed}/${output.statistics.total} phrases\n`);
  
  db.close();
  return outputFile;
}

// Find phrases needing work
function findPending(wordCount = null, limit = 20) {
  const db = getDatabase();
  
  let query = `
    SELECT id, text, word_count, duration, complexity
    FROM phrases 
    WHERE japanese = ''
  `;
  
  const params = [];
  
  if (wordCount) {
    query += ' AND word_count = ?';
    params.push(wordCount);
  }
  
  query += ' ORDER BY word_count, complexity, id LIMIT ?';
  params.push(limit);
  
  const pending = db.prepare(query).all(...params);
  
  console.log(`🔍 Pending phrases (${pending.length} found):`);
  if (wordCount) {
    console.log(`   Filtered by: ${wordCount} words\n`);
  }
  
  pending.forEach((phrase, index) => {
    console.log(`   ${(index + 1).toString().padStart(2)}. ${phrase.id}: [${phrase.word_count}w, ${phrase.duration}s, L${phrase.complexity}]`);
    console.log(`       "${phrase.text}"`);
  });
  
  db.close();
}

// Update a phrase (example function)
function updatePhrase(id, updates) {
  const db = getDatabase();
  
  const fields = Object.keys(updates);
  const values = Object.values(updates);
  
  const setClause = fields.map(field => `${field} = ?`).join(', ');
  const query = `UPDATE phrases SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
  
  const result = db.prepare(query).run(...values, id);
  
  if (result.changes > 0) {
    console.log(`✅ Updated phrase ${id}`);
    
    // Show the updated phrase
    const updated = db.prepare('SELECT * FROM phrases WHERE id = ?').get(id);
    console.log(`   Text: "${updated.text}"`);
    if (updates.japanese) console.log(`   Japanese: "${updated.japanese}"`);
    if (updates.pronunciation) console.log(`   Pronunciation: "${updated.pronunciation}"`);
    if (updates.tips) console.log(`   Tips: "${updated.tips}"`);
  } else {
    console.log(`❌ Phrase ${id} not found`);
  }
  
  db.close();
}

// Command line interface
function main() {
  const command = process.argv[2];
  const args = process.argv.slice(3);
  
  try {
    switch (command) {
      case 'stats':
        showStats();
        break;
        
      case 'export':
        const limit = args[0] ? parseInt(args[0]) : null;
        exportToJSON(limit);
        break;
        
      case 'pending':
        const wordCount = args[0] ? parseInt(args[0]) : null;
        const pendingLimit = args[1] ? parseInt(args[1]) : 20;
        findPending(wordCount, pendingLimit);
        break;
        
      case 'update':
        if (args.length < 3) {
          console.log('Usage: node db-management.js update <id> <field> <value>');
          return;
        }
        const [id, field, value] = args;
        updatePhrase(id, { [field]: value });
        break;
        
      default:
        console.log('📋 Available Commands:');
        console.log('   node db-management.js stats           - Show database statistics');
        console.log('   node db-management.js export [limit]  - Export phrases to JSON');
        console.log('   node db-management.js pending [words] - Find pending phrases');
        console.log('   node db-management.js update <id> <field> <value> - Update phrase');
        console.log('\nExamples:');
        console.log('   node db-management.js stats');
        console.log('   node db-management.js pending 3');
        console.log('   node db-management.js export 100');
        console.log('   node db-management.js update LJ001-0001 japanese "時間が経つにつれて"');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { showStats, exportToJSON, findPending, updatePhrase, getDatabase };