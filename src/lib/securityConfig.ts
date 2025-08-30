// Security configuration constants and utilities

export const SECURITY_CONFIG = {
  // Content Security Policy
  CSP: {
    directives: {
      'default-src': ["'self'"],
      'script-src': [
        "'self'",
        "'unsafe-inline'", // Required for Next.js
        "'unsafe-eval'",   // Required for Next.js dev mode
        'https://js.stripe.com',
        'https://checkout.stripe.com'
      ],
      'style-src': [
        "'self'",
        "'unsafe-inline'", // Required for styled-components and CSS-in-JS
        'https://fonts.googleapis.com'
      ],
      'font-src': [
        "'self'",
        'data:',
        'https://fonts.gstatic.com'
      ],
      'img-src': [
        "'self'",
        'data:',
        'https:',
        'blob:' // For canvas-generated images
      ],
      'connect-src': [
        "'self'",
        'https://api.stripe.com',
        'https://*.supabase.co',
        'wss://*.supabase.co',
        process.env.NODE_ENV === 'development' ? 'ws://localhost:*' : null,
        process.env.NODE_ENV === 'development' ? 'http://localhost:*' : null
      ].filter(Boolean),
      'media-src': [
        "'self'",
        'https://*.supabase.co',
        'blob:' // For audio recording
      ],
      'object-src': ["'none'"],
      'base-uri': ["'self'"],
      'form-action': ["'self'"],
      'frame-ancestors': ["'none'"],
      'upgrade-insecure-requests': []
    }
  },

  // HTTP Security Headers
  HEADERS: {
    'Strict-Transport-Security': {
      value: 'max-age=31536000; includeSubDomains; preload',
      environments: ['production']
    },
    'X-Frame-Options': {
      value: 'DENY',
      environments: ['development', 'production']
    },
    'X-Content-Type-Options': {
      value: 'nosniff',
      environments: ['development', 'production']
    },
    'Referrer-Policy': {
      value: 'strict-origin-when-cross-origin',
      environments: ['development', 'production']
    },
    'X-XSS-Protection': {
      value: '1; mode=block',
      environments: ['development', 'production']
    },
    'Permissions-Policy': {
      value: [
        'camera=(self)',
        'microphone=(self)',
        'geolocation=()',
        'payment=(self)',
        'usb=()',
        'magnetometer=()',
        'accelerometer=()',
        'gyroscope=()',
        'screen-wake-lock=()'
      ].join(', '),
      environments: ['development', 'production']
    },
    'Cross-Origin-Embedder-Policy': {
      value: 'require-corp',
      environments: ['production']
    },
    'Cross-Origin-Opener-Policy': {
      value: 'same-origin',
      environments: ['production']
    },
    'Cross-Origin-Resource-Policy': {
      value: 'same-site',
      environments: ['production']
    }
  },

  // Rate Limiting Configuration
  RATE_LIMITS: {
    global: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 1000, // limit each IP to 1000 requests per windowMs
      standardHeaders: true,
      legacyHeaders: false
    },
    api: {
      windowMs: 15 * 60 * 1000,
      max: 100
    },
    auth: {
      windowMs: 15 * 60 * 1000,
      max: 5 // stricter for auth endpoints
    },
    upload: {
      windowMs: 60 * 60 * 1000, // 1 hour
      max: 10 // max 10 file uploads per hour
    }
  },

  // CORS Configuration
  CORS: {
    development: {
      origin: [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3002'
      ],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-CSRF-Token',
        'X-Requested-With'
      ]
    },
    production: {
      origin: [
        'https://speak60.app',
        'https://www.speak60.app'
      ],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-CSRF-Token'
      ]
    }
  },

  // File Upload Security
  FILE_UPLOAD: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: [
      'audio/webm',
      'audio/mp4',
      'audio/mpeg',
      'audio/wav',
      'audio/ogg'
    ],
    allowedExtensions: [
      '.webm',
      '.mp4',
      '.mp3',
      '.wav',
      '.ogg',
      '.m4a'
    ],
    scanForMalware: true
  },

  // Session Security
  SESSION: {
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict' as const,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/'
    },
    csrfProtection: true,
    sessionTimeout: 24 * 60 * 60 * 1000 // 24 hours
  }
}

// Generate CSP header string
export function generateCSPHeader(): string {
  const directives = SECURITY_CONFIG.CSP.directives
  const cspParts: string[] = []

  for (const [directive, sources] of Object.entries(directives)) {
    if (sources.length === 0) {
      cspParts.push(directive)
    } else {
      cspParts.push(`${directive} ${sources.join(' ')}`)
    }
  }

  return cspParts.join('; ')
}

// Get security headers for current environment
export function getSecurityHeaders(): Record<string, string> {
  const environment = process.env.NODE_ENV || 'development'
  const headers: Record<string, string> = {}

  // Add CSP header
  headers['Content-Security-Policy'] = generateCSPHeader()

  // Add other security headers based on environment
  for (const [headerName, config] of Object.entries(SECURITY_CONFIG.HEADERS)) {
    if (config.environments.includes(environment)) {
      headers[headerName] = config.value
    }
  }

  return headers
}

// Validate file upload security
export function validateFileUpload(file: File): {
  valid: boolean
  error?: string
} {
  const config = SECURITY_CONFIG.FILE_UPLOAD

  // Check file size
  if (file.size > config.maxSize) {
    return {
      valid: false,
      error: `File size exceeds maximum allowed size of ${config.maxSize / (1024 * 1024)}MB`
    }
  }

  // Check MIME type
  if (!config.allowedMimeTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed`
    }
  }

  // Check file extension
  const extension = '.' + file.name.split('.').pop()?.toLowerCase()
  if (!extension || !config.allowedExtensions.includes(extension)) {
    return {
      valid: false,
      error: `File extension ${extension} is not allowed`
    }
  }

  return { valid: true }
}

// Security audit configuration
export const SECURITY_AUDIT = {
  events: {
    // Authentication events
    'login_success': { severity: 'info', retention: 90 },
    'login_failure': { severity: 'warning', retention: 90 },
    'logout': { severity: 'info', retention: 30 },
    
    // Authorization events
    'unauthorized_access': { severity: 'warning', retention: 180 },
    'privilege_escalation': { severity: 'critical', retention: 365 },
    
    // Data access events
    'data_access': { severity: 'info', retention: 30 },
    'data_export': { severity: 'warning', retention: 365 },
    'data_deletion': { severity: 'critical', retention: 2555 }, // 7 years for legal compliance
    
    // Security events
    'rate_limit_exceeded': { severity: 'warning', retention: 90 },
    'brute_force_detected': { severity: 'critical', retention: 365 },
    'malware_detected': { severity: 'critical', retention: 365 },
    
    // GDPR events
    'consent_given': { severity: 'info', retention: 2555 },
    'consent_withdrawn': { severity: 'info', retention: 2555 },
    'right_to_erasure': { severity: 'warning', retention: 2555 },
    
    // System events
    'system_error': { severity: 'error', retention: 30 },
    'configuration_change': { severity: 'warning', retention: 365 }
  },

  alerts: {
    thresholds: {
      'failed_login_rate': { count: 5, window: 300 }, // 5 failures in 5 minutes
      'error_rate': { count: 50, window: 900 }, // 50 errors in 15 minutes
      'suspicious_activity': { count: 10, window: 600 } // 10 suspicious events in 10 minutes
    },
    
    notifications: {
      email: {
        enabled: true,
        recipients: [process.env.ADMIN_EMAIL || 'admin@speak60.app'],
        severities: ['critical', 'high']
      },
      
      webhook: {
        enabled: false,
        url: process.env.SECURITY_WEBHOOK_URL,
        severities: ['critical']
      }
    }
  }
}

// Environment-specific security configurations
export const ENVIRONMENT_SECURITY = {
  development: {
    strictSSL: false,
    allowHttp: true,
    debugMode: true,
    verboseLogging: true
  },
  
  staging: {
    strictSSL: true,
    allowHttp: false,
    debugMode: false,
    verboseLogging: true
  },
  
  production: {
    strictSSL: true,
    allowHttp: false,
    debugMode: false,
    verboseLogging: false
  }
}

// Get environment-specific configuration
export function getEnvironmentConfig() {
  const env = process.env.NODE_ENV || 'development'
  return ENVIRONMENT_SECURITY[env as keyof typeof ENVIRONMENT_SECURITY] || ENVIRONMENT_SECURITY.development
}

// Utility function to check if security feature is enabled
export function isSecurityFeatureEnabled(feature: string): boolean {
  const config = getEnvironmentConfig()
  
  switch (feature) {
    case 'hsts':
      return process.env.NODE_ENV === 'production'
    case 'csrf':
      return SECURITY_CONFIG.SESSION.csrfProtection
    case 'audit_logging':
      return true
    case 'rate_limiting':
      return true
    case 'malware_scanning':
      return SECURITY_CONFIG.FILE_UPLOAD.scanForMalware
    default:
      return false
  }
}