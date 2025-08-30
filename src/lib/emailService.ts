import { Resend } from 'resend'
import nodemailer from 'nodemailer'

// Email service configuration
export const EMAIL_CONFIG = {
  // Service provider ('resend' | 'nodemailer')
  PROVIDER: process.env.EMAIL_PROVIDER || 'resend',
  
  // Sender information
  FROM_EMAIL: process.env.EMAIL_FROM || 'noreply@speak60.app',
  FROM_NAME: process.env.EMAIL_FROM_NAME || 'Speak60',
  
  // Email templates
  SUBJECTS: {
    MAGIC_LINK: 'Speak60 ログイン用リンク',
    WELCOME: 'Speak60へようこそ！',
    PASSWORD_RESET: 'Speak60 パスワードリセット',
  },
  
  // Magic link configuration
  MAGIC_LINK_EXPIRY: 15 * 60 * 1000, // 15 minutes
  MAGIC_LINK_BASE_URL: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002',
}

// Email service interfaces
export interface EmailProvider {
  sendEmail(params: SendEmailParams): Promise<EmailResult>
}

export interface SendEmailParams {
  to: string
  subject: string
  html: string
  text?: string
}

export interface EmailResult {
  success: boolean
  messageId?: string
  error?: string
}

// Resend email provider
class ResendProvider implements EmailProvider {
  private resend: Resend

  constructor() {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) {
      throw new Error('RESEND_API_KEY environment variable is required')
    }
    this.resend = new Resend(apiKey)
  }

  async sendEmail(params: SendEmailParams): Promise<EmailResult> {
    try {
      const result = await this.resend.emails.send({
        from: `${EMAIL_CONFIG.FROM_NAME} <${EMAIL_CONFIG.FROM_EMAIL}>`,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text || params.html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
      })

      return {
        success: true,
        messageId: result.data?.id
      }
    } catch (error) {
      console.error('Resend email error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }
}

// Nodemailer email provider (for Gmail, SMTP, etc.)
class NodemailerProvider implements EmailProvider {
  private transporter: nodemailer.Transporter

  constructor() {
    const smtpConfig = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    }

    if (!smtpConfig.auth.user || !smtpConfig.auth.pass) {
      throw new Error('SMTP_USER and SMTP_PASS environment variables are required')
    }

    this.transporter = nodemailer.createTransporter(smtpConfig)
  }

  async sendEmail(params: SendEmailParams): Promise<EmailResult> {
    try {
      const result = await this.transporter.sendMail({
        from: `${EMAIL_CONFIG.FROM_NAME} <${EMAIL_CONFIG.FROM_EMAIL}>`,
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text || params.html.replace(/<[^>]*>/g, ''),
      })

      return {
        success: true,
        messageId: result.messageId
      }
    } catch (error) {
      console.error('Nodemailer email error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }
}

// Email service factory
function createEmailProvider(): EmailProvider {
  switch (EMAIL_CONFIG.PROVIDER.toLowerCase()) {
    case 'resend':
      return new ResendProvider()
    case 'nodemailer':
      return new NodemailerProvider()
    default:
      throw new Error(`Unknown email provider: ${EMAIL_CONFIG.PROVIDER}`)
  }
}

// Global email service instance
let emailProvider: EmailProvider | null = null

export function getEmailService(): EmailProvider {
  if (!emailProvider) {
    emailProvider = createEmailProvider()
  }
  return emailProvider
}

// Email template functions
export function generateMagicLinkEmail(params: {
  email: string
  magicLink: string
  expiresIn: string
}): { html: string; text: string } {
  const { email, magicLink, expiresIn } = params

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Speak60 ログイン</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #fef7ed; }
        .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; padding: 40px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .header { text-align: center; margin-bottom: 30px; }
        .logo { font-size: 32px; font-weight: bold; color: #d97706; margin-bottom: 10px; }
        .subtitle { color: #78716c; font-size: 16px; }
        .content { margin-bottom: 30px; }
        .button { display: inline-block; background: linear-gradient(135deg, #d97706 0%, #ea580c 100%); color: white; text-decoration: none; padding: 16px 32px; border-radius: 8px; font-weight: 600; font-size: 16px; margin: 20px 0; }
        .button:hover { opacity: 0.9; }
        .footer { text-align: center; color: #9ca3af; font-size: 14px; border-top: 1px solid #e5e7eb; padding-top: 20px; }
        .warning { background: #fef3c7; border: 1px solid #fbbf24; border-radius: 6px; padding: 15px; margin: 20px 0; }
        .warning-title { font-weight: 600; color: #92400e; margin-bottom: 5px; }
        .warning-text { color: #a16207; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">🎤 Speak60</div>
          <div class="subtitle">英語発音練習アプリ</div>
        </div>
        
        <div class="content">
          <h2>ログイン用マジックリンク</h2>
          
          <p>こんにちは！</p>
          
          <p><strong>${email}</strong> でSpeak60にログインするためのリンクをお送りします。</p>
          
          <p style="text-align: center;">
            <a href="${magicLink}" class="button">
              🔐 Speak60にログイン
            </a>
          </p>
          
          <div class="warning">
            <div class="warning-title">⚠️ セキュリティについて</div>
            <div class="warning-text">
              • このリンクは${expiresIn}で期限切れになります<br>
              • このメールをご本人が請求していない場合は、無視してください<br>
              • リンクは1回のみ使用可能です
            </div>
          </div>
          
          <p>リンクが機能しない場合は、以下のURLをブラウザにコピー＆ペーストしてください：</p>
          <p style="background: #f3f4f6; padding: 10px; border-radius: 4px; word-break: break-all; font-family: monospace; font-size: 12px;">
            ${magicLink}
          </p>
        </div>
        
        <div class="footer">
          <p>このメールはSpeak60から自動送信されています。<br>
          ご質問は <a href="mailto:support@speak60.app">support@speak60.app</a> までお願いします。</p>
        </div>
      </div>
    </body>
    </html>
  `

  const text = `
🎤 Speak60 ログイン用マジックリンク

こんにちは！

${email} でSpeak60にログインするためのリンクをお送りします。

ログインリンク:
${magicLink}

⚠️ セキュリティについて:
• このリンクは${expiresIn}で期限切れになります
• このメールをご本人が請求していない場合は、無視してください  
• リンクは1回のみ使用可能です

このメールはSpeak60から自動送信されています。
ご質問は support@speak60.app までお願いします。
  `

  return { html, text }
}

export function generateWelcomeEmail(params: {
  email: string
  loginLink: string
}): { html: string; text: string } {
  const { email, loginLink } = params

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Speak60へようこそ！</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #fef7ed; }
        .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; padding: 40px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .header { text-align: center; margin-bottom: 30px; }
        .logo { font-size: 32px; font-weight: bold; color: #d97706; margin-bottom: 10px; }
        .subtitle { color: #78716c; font-size: 16px; }
        .content { margin-bottom: 30px; }
        .feature { background: #f0fdfa; border-left: 4px solid #0d9488; padding: 15px; margin: 15px 0; }
        .feature-title { font-weight: 600; color: #0d9488; margin-bottom: 5px; }
        .button { display: inline-block; background: linear-gradient(135deg, #d97706 0%, #ea580c 100%); color: white; text-decoration: none; padding: 16px 32px; border-radius: 8px; font-weight: 600; font-size: 16px; margin: 20px 0; }
        .footer { text-align: center; color: #9ca3af; font-size: 14px; border-top: 1px solid #e5e7eb; padding-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">🎉 Speak60へようこそ！</div>
          <div class="subtitle">英語発音練習の新しい習慣をはじめましょう</div>
        </div>
        
        <div class="content">
          <p>こんにちは！</p>
          
          <p>Speak60にご登録いただき、ありがとうございます。これから毎日1フレーズ×約60秒で、確実に英語力を向上させていきましょう。</p>
          
          <h3>✨ Speak60でできること</h3>
          
          <div class="feature">
            <div class="feature-title">🎤 毎日の発音練習</div>
            365日分のフレーズで、1日1回×約60秒の練習ができます
          </div>
          
          <div class="feature">
            <div class="feature-title">🤖 AI発音分析</div>
            語彙・発音・イントネーション・ペースを100点満点で採点
          </div>
          
          <div class="feature">
            <div class="feature-title">📊 学習進捗追跡</div>
            連続学習日数やスコア推移を自動で記録・表示
          </div>
          
          <p style="text-align: center;">
            <a href="${loginLink}" class="button">
              🚀 さっそく始める
            </a>
          </p>
          
          <p><strong>継続のコツ:</strong> 毎日決まった時間（朝の通勤時、夜寝る前など）に練習すると習慣化しやすくなります。</p>
        </div>
        
        <div class="footer">
          <p>何かご不明な点がございましたら、<br>
          <a href="mailto:support@speak60.app">support@speak60.app</a> までお気軽にお問い合わせください。</p>
        </div>
      </div>
    </body>
    </html>
  `

  const text = `
🎉 Speak60へようこそ！

こんにちは！

Speak60にご登録いただき、ありがとうございます。これから毎日1フレーズ×約60秒で、確実に英語力を向上させていきましょう。

✨ Speak60でできること

🎤 毎日の発音練習
365日分のフレーズで、1日1回×約60秒の練習ができます

🤖 AI発音分析  
語彙・発音・イントネーション・ペースを100点満点で採点

📊 学習進捗追跡
連続学習日数やスコア推移を自動で記録・表示

さっそく始める: ${loginLink}

継続のコツ: 毎日決まった時間（朝の通勤時、夜寝る前など）に練習すると習慣化しやすくなります。

何かご不明な点がございましたら、support@speak60.app までお気軽にお問い合わせください。
  `

  return { html, text }
}

// Send magic link email
export async function sendMagicLinkEmail(params: {
  email: string
  magicLink: string
}): Promise<EmailResult> {
  const { email, magicLink } = params
  const expiresIn = `${Math.floor(EMAIL_CONFIG.MAGIC_LINK_EXPIRY / (60 * 1000))}分後`

  const { html, text } = generateMagicLinkEmail({
    email,
    magicLink,
    expiresIn
  })

  const emailService = getEmailService()
  return await emailService.sendEmail({
    to: email,
    subject: EMAIL_CONFIG.SUBJECTS.MAGIC_LINK,
    html,
    text
  })
}

// Send welcome email
export async function sendWelcomeEmail(params: {
  email: string
  loginLink: string
}): Promise<EmailResult> {
  const { email, loginLink } = params

  const { html, text } = generateWelcomeEmail({
    email,
    loginLink
  })

  const emailService = getEmailService()
  return await emailService.sendEmail({
    to: email,
    subject: EMAIL_CONFIG.SUBJECTS.WELCOME,
    html,
    text
  })
}

// Test email service configuration
export async function testEmailService(): Promise<{
  configured: boolean
  provider: string
  error?: string
}> {
  try {
    const provider = EMAIL_CONFIG.PROVIDER
    getEmailService() // This will throw if not configured correctly
    
    return {
      configured: true,
      provider
    }
  } catch (error) {
    return {
      configured: false,
      provider: EMAIL_CONFIG.PROVIDER,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}