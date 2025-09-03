import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { stripe, verifyWebhookSignature } from '@/lib/stripe'
import { db } from '@/lib/database'
import Stripe from 'stripe'

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const headersList = headers()
    const signature = headersList.get('stripe-signature')
    
    if (!signature) {
      console.error('Missing Stripe signature')
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 400 }
      )
    }
    
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!
    if (!webhookSecret) {
      console.error('Missing webhook secret')
      return NextResponse.json(
        { error: 'Webhook secret not configured' },
        { status: 500 }
      )
    }
    
    // Verify webhook signature
    let event: Stripe.Event
    try {
      event = verifyWebhookSignature(body, signature, webhookSecret)
    } catch (error) {
      console.error('Webhook signature verification failed:', error)
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      )
    }
    
    console.log('Processing webhook event:', event.type, event.id)
    
    // Handle different webhook events
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        await handleCheckoutCompleted(session)
        break
      }
      
      case 'customer.subscription.created': {
        const subscription = event.data.object as Stripe.Subscription
        await handleSubscriptionCreated(subscription)
        break
      }
      
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        await handleSubscriptionUpdated(subscription)
        break
      }
      
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        await handleSubscriptionDeleted(subscription)
        break
      }
      
      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice
        await handlePaymentSucceeded(invoice)
        break
      }
      
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        await handlePaymentFailed(invoice)
        break
      }
      
      default:
        console.log(`Unhandled webhook event: ${event.type}`)
    }
    
    return NextResponse.json({ received: true })
    
  } catch (error) {
    console.error('Webhook processing error:', error)
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    )
  }
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  console.log('Checkout completed:', session.id)
  
  try {
    // Retrieve the subscription
    if (session.subscription && typeof session.subscription === 'string') {
      const subscription = await stripe.subscriptions.retrieve(session.subscription)
      
      // Find user by customer ID if possible
      const customerId = session.customer as string
      const anonymousId = session.metadata?.anonymousId || subscription.metadata?.anonymousId
      
      // Get user by email if provided in metadata
      let userId: string | undefined
      if (session.customer_details?.email) {
        const user = await db.getUserByEmail(session.customer_details.email)
        userId = user?.id
      }
      
      // Store subscription in database
      if (userId) {
        await db.createOrUpdateSubscription({
          userId,
          stripeCustomerId: customerId,
          stripeSubscriptionId: subscription.id,
          stripePriceId: subscription.items.data[0]?.price.id,
          status: subscription.status,
          currentPeriodStart: new Date(subscription.current_period_start * 1000),
          currentPeriodEnd: new Date(subscription.current_period_end * 1000),
          anonymousId
        })
        
        console.log('Stored subscription for user:', { userId, subscriptionId: subscription.id })
      } else {
        console.warn('Could not find user for subscription:', subscription.id)
      }
    }
    
  } catch (error) {
    console.error('Error handling checkout completed:', error)
  }
}

async function handleSubscriptionCreated(subscription: Stripe.Subscription) {
  console.log('Subscription created:', subscription.id)
  
  try {
    // Get customer details to find user
    const customer = await stripe.customers.retrieve(subscription.customer as string)
    let userId: string | undefined
    
    if (customer && !customer.deleted && customer.email) {
      const user = await db.getUserByEmail(customer.email)
      userId = user?.id
    }
    
    if (userId) {
      await db.createOrUpdateSubscription({
        userId,
        stripeCustomerId: subscription.customer as string,
        stripeSubscriptionId: subscription.id,
        stripePriceId: subscription.items.data[0]?.price.id,
        status: subscription.status,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        anonymousId: subscription.metadata?.anonymousId
      })
      
      console.log('Subscription created and stored:', { userId, subscriptionId: subscription.id })
    }
  } catch (error) {
    console.error('Error handling subscription created:', error)
  }
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  console.log('Subscription updated:', subscription.id)
  
  try {
    // Get existing subscription from database
    const existingSubscription = await db.getSubscriptionByStripeId(subscription.id)
    
    if (existingSubscription) {
      // Handle cancellation at period end
      const cancelAtPeriodEnd = subscription.cancel_at_period_end
      const canceledAt = subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : null
      
      await db.createOrUpdateSubscription({
        userId: existingSubscription.user_id,
        stripeCustomerId: subscription.customer as string,
        stripeSubscriptionId: subscription.id,
        stripePriceId: subscription.items.data[0]?.price.id,
        status: subscription.status,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd,
        canceledAt,
        anonymousId: existingSubscription.anonymous_id
      })
      
      console.log('Subscription updated:', { 
        subscriptionId: subscription.id, 
        status: subscription.status,
        cancelAtPeriodEnd,
        canceledAt
      })
    } else {
      console.warn('Subscription not found in database:', subscription.id)
    }
  } catch (error) {
    console.error('Error handling subscription updated:', error)
  }
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  console.log('Subscription deleted:', subscription.id)
  
  try {
    // Get existing subscription from database
    const existingSubscription = await db.getSubscriptionByStripeId(subscription.id)
    
    if (existingSubscription) {
      await db.createOrUpdateSubscription({
        userId: existingSubscription.user_id,
        stripeCustomerId: subscription.customer as string,
        stripeSubscriptionId: subscription.id,
        stripePriceId: existingSubscription.stripe_price_id,
        status: 'canceled',
        currentPeriodStart: existingSubscription.current_period_start ? new Date(existingSubscription.current_period_start) : undefined,
        currentPeriodEnd: existingSubscription.current_period_end ? new Date(existingSubscription.current_period_end) : undefined,
        anonymousId: existingSubscription.anonymous_id
      })
      
      console.log('Subscription marked as canceled:', subscription.id)
    } else {
      console.warn('Subscription not found for deletion:', subscription.id)
    }
  } catch (error) {
    console.error('Error handling subscription deleted:', error)
  }
}

async function handlePaymentSucceeded(invoice: Stripe.Invoice) {
  console.log('Payment succeeded for invoice:', invoice.id)
  
  try {
    // Get subscription and update payment history
    if (invoice.subscription) {
      const subscription = await stripe.subscriptions.retrieve(invoice.subscription as string)
      const existingSubscription = await db.getSubscriptionByStripeId(subscription.id)
      
      if (existingSubscription) {
        // Update subscription status to active if it was past_due
        if (subscription.status === 'active' && existingSubscription.status !== 'active') {
          await db.createOrUpdateSubscription({
            userId: existingSubscription.user_id,
            stripeCustomerId: subscription.customer as string,
            stripeSubscriptionId: subscription.id,
            stripePriceId: subscription.items.data[0]?.price.id,
            status: 'active',
            currentPeriodStart: new Date(subscription.current_period_start * 1000),
            currentPeriodEnd: new Date(subscription.current_period_end * 1000),
            anonymousId: existingSubscription.anonymous_id
          })
          
          console.log('Subscription reactivated after successful payment:', subscription.id)
        }
        
        // TODO: Store payment record in payment history table
        // await db.createPaymentRecord({
        //   userId: existingSubscription.user_id,
        //   stripeInvoiceId: invoice.id,
        //   amount: invoice.amount_paid,
        //   currency: invoice.currency,
        //   status: 'succeeded',
        //   paidAt: new Date(invoice.status_transitions.paid_at! * 1000)
        // })
      }
    }
  } catch (error) {
    console.error('Error handling payment succeeded:', error)
  }
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  console.log('Payment failed for invoice:', invoice.id)
  
  try {
    // Get subscription and update status
    if (invoice.subscription) {
      const subscription = await stripe.subscriptions.retrieve(invoice.subscription as string)
      const existingSubscription = await db.getSubscriptionByStripeId(subscription.id)
      
      if (existingSubscription) {
        // Update subscription status to past_due
        await db.createOrUpdateSubscription({
          userId: existingSubscription.user_id,
          stripeCustomerId: subscription.customer as string,
          stripeSubscriptionId: subscription.id,
          stripePriceId: subscription.items.data[0]?.price.id,
          status: subscription.status, // Could be past_due, unpaid, etc.
          currentPeriodStart: new Date(subscription.current_period_start * 1000),
          currentPeriodEnd: new Date(subscription.current_period_end * 1000),
          anonymousId: existingSubscription.anonymous_id
        })
        
        console.log('Subscription status updated due to payment failure:', {
          subscriptionId: subscription.id,
          status: subscription.status
        })
        
        // TODO: Send payment failure notification email
        // TODO: Implement dunning logic (retry payments)
      }
    }
  } catch (error) {
    console.error('Error handling payment failed:', error)
  }
}

// GET endpoint for webhook status
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'stripe-webhook',
    database: 'supabase',
    configuredEvents: [
      'checkout.session.completed',
      'customer.subscription.created',
      'customer.subscription.updated',
      'customer.subscription.deleted',
      'invoice.payment_succeeded',
      'invoice.payment_failed'
    ]
  })
}