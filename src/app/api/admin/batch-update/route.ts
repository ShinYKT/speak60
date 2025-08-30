import { NextRequest, NextResponse } from 'next/server';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

// Batch update phrases with metadata
export async function POST(request: NextRequest) {
  try {
    // Check authorization
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const adminSecret = process.env.ADMIN_SECRET;
    
    if (token !== adminSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { phrases } = body;

    if (!Array.isArray(phrases)) {
      return NextResponse.json({ error: 'Phrases must be an array' }, { status: 400 });
    }

    const dbPath = path.join(process.cwd(), 'data', 'phrases.db');
    
    if (!fs.existsSync(dbPath)) {
      return NextResponse.json({ error: 'Database not found' }, { status: 500 });
    }

    const db = new Database(dbPath);
    
    try {
      // Prepare update statement
      const updateStmt = db.prepare(`
        UPDATE phrases 
        SET japanese = ?, 
            pronunciation = ?, 
            tips = ?, 
            category = ?, 
            difficulty = ?, 
            level = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `);

      // Use transaction for better performance
      const transaction = db.transaction((phrasesToUpdate) => {
        let updated = 0;
        let failed = 0;
        const errors = [];

        for (const phrase of phrasesToUpdate) {
          try {
            const result = updateStmt.run(
              phrase.japanese || '',
              phrase.pronunciation || '',
              phrase.tips || '',
              phrase.category || '',
              phrase.difficulty || 0,
              phrase.level || '',
              phrase.id
            );
            
            if (result.changes > 0) {
              updated++;
            } else {
              failed++;
              errors.push(`Phrase ${phrase.id} not found`);
            }
          } catch (error) {
            failed++;
            errors.push(`Error updating ${phrase.id}: ${error.message}`);
          }
        }

        return { updated, failed, errors };
      });

      const result = transaction(phrases);

      return NextResponse.json({
        success: true,
        message: `Batch update completed: ${result.updated} updated, ${result.failed} failed`,
        updated: result.updated,
        failed: result.failed,
        errors: result.errors.slice(0, 10) // Limit error messages
      });

    } finally {
      db.close();
    }

  } catch (error) {
    console.error('Batch update error:', error);
    return NextResponse.json(
      { error: 'Batch update failed', details: error.message },
      { status: 500 }
    );
  }
}