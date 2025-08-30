import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// Admin endpoint to create missing database tables
export async function POST(request: NextRequest) {
  try {
    // Check admin access
    const adminSecret = request.headers.get('x-admin-secret')
    if (adminSecret !== process.env.ADMIN_SECRET) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    console.log('🔧 Creating subscriptions table...')

    // Try to check if table already exists by querying it
    const { data: existingData, error: existingError } = await supabase
      .from('subscriptions')
      .select('count(*)')
      .limit(1)

    if (!existingError) {
      return NextResponse.json({
        success: true,
        message: 'Subscriptions table already exists',
        tableExists: true
      })
    }

    // Table doesn't exist, we need to create it via SQL
    // Using PostgREST direct SQL execution
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/exec`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY!
        },
        body: JSON.stringify({
          sql: `
            CREATE TABLE subscriptions (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              user_id VARCHAR(50),
              stripe_subscription_id VARCHAR(100) UNIQUE NOT NULL,
              stripe_customer_id VARCHAR(100) NOT NULL,
              stripe_price_id VARCHAR(100) NOT NULL,
              status VARCHAR(50) NOT NULL DEFAULT 'active',
              current_period_start TIMESTAMP WITH TIME ZONE,
              current_period_end TIMESTAMP WITH TIME ZONE,
              anonymous_id VARCHAR(100),
              created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
              updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
          `
        })
      }
    )

    const createError = !response.ok ? await response.text() : null

    if (createError) {
      console.error('Error creating table:', createError)
      return NextResponse.json(
        { error: 'Failed to create table', details: createError.message },
        { status: 500 }
      )
    }

    console.log('✅ Subscriptions table created')

    // Create indexes
    const indexesSQL = `
      CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_subscription_id ON subscriptions(stripe_subscription_id);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_customer_id ON subscriptions(stripe_customer_id);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_anonymous_id ON subscriptions(anonymous_id) WHERE anonymous_id IS NOT NULL;
    `

    const { error: indexError } = await supabase.rpc('exec_sql', { 
      sql: indexesSQL 
    })

    if (indexError) {
      console.warn('Warning creating indexes:', indexError)
    } else {
      console.log('✅ Indexes created')
    }

    // Test table creation by querying
    const { data: testData, error: testError } = await supabase
      .from('subscriptions')
      .select('count(*)')
      .limit(1)

    if (testError) {
      console.error('Table verification failed:', testError)
      return NextResponse.json(
        { error: 'Table creation verification failed', details: testError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Subscriptions table created successfully',
      tableExists: true,
      verification: testData
    })

  } catch (error) {
    console.error('Create tables error:', error)
    return NextResponse.json(
      { error: 'Failed to create tables', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// GET endpoint for checking table status
export async function GET(request: NextRequest) {
  try {
    const adminSecret = request.headers.get('x-admin-secret')
    if (adminSecret !== process.env.ADMIN_SECRET) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if subscriptions table exists
    const { data, error } = await supabase
      .from('subscriptions')
      .select('count(*)')
      .limit(1)

    return NextResponse.json({
      subscriptionsTableExists: !error,
      error: error?.message || null,
      databaseConnected: true
    })

  } catch (error) {
    return NextResponse.json({
      subscriptionsTableExists: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      databaseConnected: false
    })
  }
}