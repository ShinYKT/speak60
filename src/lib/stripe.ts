import { loadStripe, Stripe } from '@stripe/stripe-js'

// Client-side Stripe instance
let stripePromise: Promise<Stripe | null>

export const getStripe = () => {
  if (!stripePromise) {
    const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    if (!publishableKey || publishableKey === 'your_stripe_publishable_key') {
      // Return null for development when Stripe is not configured
      stripePromise = Promise.resolve(null)
    } else {
      stripePromise = loadStripe(publishableKey)
    }
  }
  return stripePromise
}

// Server-side Stripe instance
import StripeSDK from 'stripe'

const stripeSecretKey = process.env.STRIPE_SECRET_KEY
export const stripe = stripeSecretKey && stripeSecretKey !== 'your_stripe_secret_key' 
  ? new StripeSDK(stripeSecretKey, {
      apiVersion: '2024-06-20', // Latest API version
      typescript: true,
    })
  : null

// Product and pricing configuration
export const STRIPE_CONFIG = {
  // Speak60 Monthly Subscription - ¥100/month
  MONTHLY_PRICE_ID: process.env.STRIPE_MONTHLY_PRICE_ID || 'price_monthly_speak60',
  PRODUCT_NAME: 'Speak60 Monthly Subscription',
  CURRENCY: 'jpy',
  AMOUNT: 100, // ¥100 per month
  
  // Billing configuration
  BILLING_CYCLE: 'month' as const,
  TRIAL_PERIOD: null, // No trial period (we use free attempts instead)
  
  // Success and cancel URLs
  SUCCESS_URL: process.env.NEXT_PUBLIC_APP_URL + '/success?session_id={CHECKOUT_SESSION_ID}',
  CANCEL_URL: process.env.NEXT_PUBLIC_APP_URL + '/upgrade',
}

// Create or retrieve Stripe product and price
export async function ensureStripeProduct() {
  if (!stripe) {
    throw new Error('Stripe is not configured')
  }
  
  try {
    // Check if product already exists
    const products = await stripe.products.list({
      limit: 100,
      active: true,
    })
    
    let product = products.data.find(p => p.name === STRIPE_CONFIG.PRODUCT_NAME)
    
    if (!product) {
      // Create product
      product = await stripe.products.create({
        name: STRIPE_CONFIG.PRODUCT_NAME,
        description: '英語発音学習アプリ Speak60 - 1日1フレーズ×60秒で発音習慣化',
        images: [
          // Add product image URL here if available
          // `${process.env.NEXT_PUBLIC_APP_URL}/images/speak60-logo.png`
        ],
        metadata: {
          app: 'speak60',
          type: 'subscription'
        }
      })
      console.log('Created Stripe product:', product.id)
    }
    
    // Check if price exists
    const prices = await stripe.prices.list({
      product: product.id,
      active: true,
    })
    
    let price = prices.data.find(p => 
      p.unit_amount === STRIPE_CONFIG.AMOUNT && 
      p.currency === STRIPE_CONFIG.CURRENCY &&
      p.recurring?.interval === STRIPE_CONFIG.BILLING_CYCLE
    )
    
    if (!price) {
      // Create recurring price
      price = await stripe.prices.create({
        product: product.id,
        unit_amount: STRIPE_CONFIG.AMOUNT,
        currency: STRIPE_CONFIG.CURRENCY,
        recurring: {
          interval: STRIPE_CONFIG.BILLING_CYCLE,
        },
        nickname: 'Speak60 Monthly',
        metadata: {
          app: 'speak60',
          plan: 'monthly'
        }
      })
      console.log('Created Stripe price:', price.id)
    }
    
    return { product, price }
    
  } catch (error) {
    console.error('Error ensuring Stripe product:', error)
    throw error
  }
}

// Create checkout session for subscription
export async function createCheckoutSession(params: {
  customerId?: string
  customerEmail?: string
  anonymousId?: string
  successUrl?: string
  cancelUrl?: string
}) {
  const { customerId, customerEmail, anonymousId, successUrl, cancelUrl } = params
  
  // Use the price ID from environment variables
  const priceId = STRIPE_CONFIG.MONTHLY_PRICE_ID
  
  if (!priceId) {
    throw new Error('STRIPE_MONTHLY_PRICE_ID is not configured')
  }
  
  // Create checkout session
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    customer: customerId,
    customer_email: !customerId ? customerEmail : undefined,
    success_url: successUrl || STRIPE_CONFIG.SUCCESS_URL,
    cancel_url: cancelUrl || STRIPE_CONFIG.CANCEL_URL,
    allow_promotion_codes: true,
    billing_address_collection: 'auto',
    // customer_creation is not supported in subscription mode
    metadata: {
      anonymousId: anonymousId || '',
      app: 'speak60',
      version: '1.0'
    },
    subscription_data: {
      metadata: {
        anonymousId: anonymousId || '',
        app: 'speak60'
      }
    }
  })
  
  return session
}

// Retrieve customer subscriptions
export async function getCustomerSubscriptions(customerId: string) {
  const subscriptions = await stripe.subscriptions.list({
    customer: customerId,
    status: 'all',
    expand: ['data.default_payment_method']
  })
  
  return subscriptions.data
}

// Cancel subscription
export async function cancelSubscription(subscriptionId: string) {
  const subscription = await stripe.subscriptions.cancel(subscriptionId)
  return subscription
}

// Check if customer has active subscription
export async function hasActiveSubscription(customerId: string): Promise<boolean> {
  const subscriptions = await getCustomerSubscriptions(customerId)
  
  return subscriptions.some(sub => 
    sub.status === 'active' || 
    sub.status === 'trialing' || 
    sub.status === 'past_due'
  )
}

// Webhook signature verification
export function verifyWebhookSignature(
  payload: string | Buffer,
  signature: string,
  secret: string
): any {
  try {
    return stripe.webhooks.constructEvent(payload, signature, secret)
  } catch (error) {
    console.error('Webhook signature verification failed:', error)
    throw error
  }
}

// Format amount for display (¥100 -> "¥100")
export function formatAmount(amount: number, currency: string = 'jpy'): string {
  return new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
  }).format(amount)
}

// Get subscription status in Japanese
export function getSubscriptionStatusText(status: string): string {
  const statusMap: Record<string, string> = {
    'active': 'アクティブ',
    'trialing': 'トライアル中',
    'past_due': '支払い遅延',
    'canceled': 'キャンセル済み',
    'unpaid': '未払い',
    'incomplete': '未完了',
    'incomplete_expired': '期限切れ',
    'paused': '一時停止',
  }
  
  return statusMap[status] || status
}