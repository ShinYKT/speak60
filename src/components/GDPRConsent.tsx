'use client'

import React, { useState, useEffect } from 'react'

interface ConsentRecord {
  id: string
  consent_type: string
  status: 'given' | 'withdrawn' | 'pending'
  purpose: string
  legal_basis: string
  given_at?: string
  withdrawn_at?: string
  version: string
  created_at: string
}

interface GDPRConsentProps {
  onConsentChange?: (consents: ConsentRecord[]) => void
  className?: string
}

export function GDPRConsent({ onConsentChange, className = '' }: GDPRConsentProps) {
  const [consents, setConsents] = useState<ConsentRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // GDPR consent types for Speak60
  const consentTypes = [
    {
      type: 'audio_processing',
      title: 'Audio Processing',
      purpose: 'Process your audio recordings for pronunciation analysis',
      legal_basis: 'Legitimate interest for service provision',
      required: true,
      description: 'We need to process your audio recordings to provide pronunciation feedback. Audio is automatically deleted after 24 hours.'
    },
    {
      type: 'performance_analytics',
      title: 'Performance Analytics',
      purpose: 'Analyze learning progress and improve service quality',
      legal_basis: 'Legitimate interest for service improvement',
      required: false,
      description: 'Anonymous analysis of learning patterns to improve our teaching methods and user experience.'
    },
    {
      type: 'marketing_communications',
      title: 'Marketing Communications',
      purpose: 'Send promotional emails and learning tips',
      legal_basis: 'Consent',
      required: false,
      description: 'Receive emails about new features, learning tips, and special offers. You can unsubscribe at any time.'
    },
    {
      type: 'third_party_integrations',
      title: 'Third-party Integrations',
      purpose: 'Enable integrations with external learning platforms',
      legal_basis: 'Consent',
      required: false,
      description: 'Allow integration with platforms like Google Classroom or learning management systems.'
    }
  ]

  useEffect(() => {
    fetchConsents()
  }, [])

  const fetchConsents = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/gdpr/consent')
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch consent information')
      }

      setConsents(data.consents || [])
      if (onConsentChange) {
        onConsentChange(data.consents || [])
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load consent information')
    } finally {
      setIsLoading(false)
    }
  }

  const updateConsent = async (consentType: string, status: 'given' | 'withdrawn', purpose: string, legalBasis: string) => {
    try {
      const response = await fetch('/api/gdpr/consent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          consent_type: consentType,
          status,
          purpose,
          legal_basis: legalBasis
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update consent')
      }

      // Refresh consents
      await fetchConsents()

      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update consent')
      return false
    }
  }

  const getConsentStatus = (consentType: string): 'given' | 'withdrawn' | 'pending' => {
    const consent = consents.find(c => c.consent_type === consentType)
    return consent?.status || 'pending'
  }

  const handleConsentToggle = async (consentType: string, purpose: string, legalBasis: string) => {
    const currentStatus = getConsentStatus(consentType)
    const newStatus = currentStatus === 'given' ? 'withdrawn' : 'given'
    
    await updateConsent(consentType, newStatus, purpose, legalBasis)
  }

  if (isLoading) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="border rounded-lg p-4">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border p-6 ${className}`}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Privacy Consent Management</h2>
        <p className="text-gray-600">
          Manage how your personal data is processed in accordance with GDPR requirements.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <div className="space-y-6">
        {consentTypes.map((consentType) => {
          const status = getConsentStatus(consentType.type)
          const isGiven = status === 'given'

          return (
            <div 
              key={consentType.type} 
              className={`border rounded-lg p-6 ${isGiven ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {consentType.title}
                    </h3>
                    {consentType.required && (
                      <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                        Required
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 mb-2">{consentType.description}</p>
                  <div className="text-sm text-gray-500 space-y-1">
                    <p><span className="font-medium">Purpose:</span> {consentType.purpose}</p>
                    <p><span className="font-medium">Legal Basis:</span> {consentType.legal_basis}</p>
                  </div>
                </div>

                {!consentType.required && (
                  <div className="ml-4">
                    <button
                      onClick={() => handleConsentToggle(
                        consentType.type,
                        consentType.purpose,
                        consentType.legal_basis
                      )}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        isGiven ? 'bg-green-600' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          isGiven ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-4">
                  <span className={`flex items-center ${
                    isGiven ? 'text-green-600' : 
                    status === 'withdrawn' ? 'text-red-600' : 'text-gray-500'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      isGiven ? 'bg-green-500' : 
                      status === 'withdrawn' ? 'bg-red-500' : 'bg-gray-400'
                    }`}></div>
                    {isGiven ? 'Consent Given' : 
                     status === 'withdrawn' ? 'Consent Withdrawn' : 'Pending'}
                  </span>
                </div>

                {consentType.required && (
                  <span className="text-gray-500 text-xs">
                    Required for service functionality
                  </span>
                )}
              </div>

              {status !== 'pending' && (
                <div className="mt-3 pt-3 border-t border-gray-200 text-xs text-gray-500">
                  {status === 'given' ? 'Consent given' : 'Consent withdrawn'} on{' '}
                  {new Date(
                    status === 'given' ? 
                      consents.find(c => c.consent_type === consentType.type)?.given_at || '' :
                      consents.find(c => c.consent_type === consentType.type)?.withdrawn_at || ''
                  ).toLocaleString()}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-8 p-4 bg-blue-50 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2">Your GDPR Rights</h3>
        <div className="text-sm text-blue-800 space-y-1">
          <p>• <strong>Right to Access:</strong> Request a copy of your personal data</p>
          <p>• <strong>Right to Rectification:</strong> Request correction of inaccurate data</p>
          <p>• <strong>Right to Erasure:</strong> Request deletion of your personal data</p>
          <p>• <strong>Right to Portability:</strong> Request export of your data in a machine-readable format</p>
          <p>• <strong>Right to Restrict Processing:</strong> Request limitation of data processing</p>
          <p>• <strong>Right to Object:</strong> Object to certain types of data processing</p>
        </div>
        <p className="text-xs text-blue-700 mt-3">
          To exercise any of these rights, visit the Privacy & Data section in your security settings.
        </p>
      </div>
    </div>
  )
}