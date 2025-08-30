'use client'

import { useAnonymousUser } from '@/hooks/useAnonymousUser'
import { resetAnonymousUser } from '@/lib/anonymousUser'

export default function AnonymousUserDebug() {
  const {
    isLoading,
    anonymousId,
    fingerprint,
    canAttempt,
    attemptCount,
    lastAttemptDate,
    checkServerAttemptLimit,
    recordAttempt,
    refresh
  } = useAnonymousUser()
  
  const handleCheckServer = async () => {
    const serverCanAttempt = await checkServerAttemptLimit()
    alert(`Server validation: ${serverCanAttempt ? 'Can attempt' : 'Cannot attempt'}`)
  }
  
  const handleRecordAttempt = async () => {
    const success = await recordAttempt()
    alert(`Record attempt: ${success ? 'Success' : 'Failed'}`)
  }
  
  const handleReset = () => {
    resetAnonymousUser()
    refresh()
  }
  
  if (isLoading) {
    return (
      <div className="p-4 bg-gray-100 rounded-lg">
        <p>Loading anonymous user data...</p>
      </div>
    )
  }
  
  return (
    <div className="p-4 bg-gray-100 rounded-lg space-y-4">
      <h3 className="font-bold text-lg">Anonymous User Debug</h3>
      
      <div className="space-y-2 text-sm">
        <p><strong>Anonymous ID:</strong> {anonymousId}</p>
        <p><strong>Fingerprint:</strong> {fingerprint}</p>
        <p><strong>Can Attempt:</strong> {canAttempt ? '✅ Yes' : '❌ No'}</p>
        <p><strong>Attempt Count:</strong> {attemptCount}</p>
        <p><strong>Last Attempt:</strong> {lastAttemptDate || 'Never'}</p>
      </div>
      
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={handleCheckServer}
          className="px-3 py-1 bg-blue-500 text-white rounded text-sm"
        >
          Check Server
        </button>
        
        <button
          onClick={handleRecordAttempt}
          disabled={!canAttempt}
          className={`px-3 py-1 rounded text-sm ${
            canAttempt 
              ? 'bg-green-500 text-white' 
              : 'bg-gray-400 text-gray-200 cursor-not-allowed'
          }`}
        >
          Record Attempt
        </button>
        
        <button
          onClick={refresh}
          className="px-3 py-1 bg-purple-500 text-white rounded text-sm"
        >
          Refresh
        </button>
        
        <button
          onClick={handleReset}
          className="px-3 py-1 bg-red-500 text-white rounded text-sm"
        >
          Reset User
        </button>
      </div>
    </div>
  )
}