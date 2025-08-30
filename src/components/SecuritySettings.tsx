'use client'

import React, { useState, useEffect } from 'react'
import { useSecurity, useDeviceFingerprint, useNetworkSecurity } from '@/hooks/useSecurity'

interface SecuritySettingsProps {
  className?: string
}

export function SecuritySettings({ className = '' }: SecuritySettingsProps) {
  const {
    auditLogs,
    securityStats,
    isLoading,
    error,
    fetchAuditLogs,
    logSecurityEvent,
    exportUserData,
    deleteUserData
  } = useSecurity()
  
  const fingerprint = useDeviceFingerprint()
  const { isSecureConnection, connectionDetails } = useNetworkSecurity()
  
  const [selectedTab, setSelectedTab] = useState<'overview' | 'audit' | 'privacy'>('overview')
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [deleteReason, setDeleteReason] = useState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  useEffect(() => {
    fetchAuditLogs()
  }, [fetchAuditLogs])

  const handleExportData = async () => {
    const exportData = await exportUserData()
    if (exportData) {
      // Create download link
      const blob = new Blob([JSON.stringify(exportData.user_data, null, 2)], { 
        type: 'application/json' 
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `speak60-data-export-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }
  }

  const handleDeleteData = async () => {
    if (deleteConfirmation === 'CONFIRM_DELETE') {
      const result = await deleteUserData('CONFIRM_DELETE', deleteReason)
      if (result) {
        alert('Your data has been permanently deleted. You will be logged out.')
        window.location.href = '/'
      }
    } else {
      alert('Please type "CONFIRM_DELETE" to confirm permanent data deletion.')
    }
  }

  const getThreatLevelColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-green-600 bg-green-50'
      case 'medium': return 'text-yellow-600 bg-yellow-50'
      case 'high': return 'text-orange-600 bg-orange-50'
      case 'critical': return 'text-red-600 bg-red-50'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  const formatEventType = (eventType: string) => {
    return eventType.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ')
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border p-6 ${className}`}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Security & Privacy</h2>
        <p className="text-gray-600">Manage your security settings and privacy preferences</p>
      </div>

      {/* Security Status */}
      <div className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-2">Connection Status</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">HTTPS</span>
                <span className={`text-sm font-medium ${isSecureConnection ? 'text-green-600' : 'text-red-600'}`}>
                  {isSecureConnection ? 'Secure' : 'Insecure'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Device ID</span>
                <span className="text-sm font-mono text-gray-500">{fingerprint.slice(0, 8)}...</span>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-2">Threat Level</h3>
            {securityStats && (
              <div className="space-y-2">
                <div className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getThreatLevelColor(securityStats.threat_level)}`}>
                  {securityStats.threat_level.toUpperCase()}
                </div>
                <p className="text-xs text-gray-500">
                  Based on recent activity analysis
                </p>
              </div>
            )}
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-2">Activity Summary</h3>
            {securityStats && (
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Recent Logins</span>
                  <span className="font-medium">{securityStats.recent_logins}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Failed Attempts</span>
                  <span className="font-medium">{securityStats.failed_attempts}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', name: 'Security Overview' },
            { id: 'audit', name: 'Activity Log' },
            { id: 'privacy', name: 'Privacy & Data' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                selectedTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {selectedTab === 'overview' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Security Features Active</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <div>
                  <p className="font-medium text-green-800">Rate Limiting</p>
                  <p className="text-sm text-green-600">API requests are monitored and limited</p>
                </div>
                <div className="h-2 w-2 bg-green-500 rounded-full"></div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <div>
                  <p className="font-medium text-green-800">Audit Logging</p>
                  <p className="text-sm text-green-600">All activities are logged for security</p>
                </div>
                <div className="h-2 w-2 bg-green-500 rounded-full"></div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <div>
                  <p className="font-medium text-green-800">Data Encryption</p>
                  <p className="text-sm text-green-600">Sensitive data is encrypted at rest</p>
                </div>
                <div className="h-2 w-2 bg-green-500 rounded-full"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedTab === 'audit' && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading activity log...</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800">Failed to load activity log: {error}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {auditLogs.length > 0 ? (
                auditLogs.slice(0, 10).map((log) => (
                  <div key={log.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900">{formatEventType(log.event_type)}</p>
                        <p className="text-sm text-gray-600 mt-1">
                          {new Date(log.created_at).toLocaleString()}
                        </p>
                        {log.ip_address && (
                          <p className="text-xs text-gray-500 mt-1">IP: {log.ip_address}</p>
                        )}
                      </div>
                      {log.details && Object.keys(log.details).length > 0 && (
                        <div className="ml-4 text-right">
                          <details className="text-xs text-gray-500">
                            <summary className="cursor-pointer hover:text-gray-700">Details</summary>
                            <pre className="mt-2 p-2 bg-gray-50 rounded text-left whitespace-pre-wrap">
                              {JSON.stringify(log.details, null, 2)}
                            </pre>
                          </details>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-8">No activity logged yet</p>
              )}
            </div>
          )}
        </div>
      )}

      {selectedTab === 'privacy' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Data Management</h3>
            <p className="text-gray-600 mb-6">
              Manage your personal data according to GDPR and privacy regulations.
            </p>
            
            <div className="space-y-4">
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Export Your Data</h4>
                <p className="text-sm text-gray-600 mb-3">
                  Download all your personal data in JSON format.
                </p>
                <button
                  onClick={handleExportData}
                  disabled={isLoading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {isLoading ? 'Exporting...' : 'Export Data'}
                </button>
              </div>

              <div className="border border-red-200 rounded-lg p-4 bg-red-50">
                <h4 className="font-medium text-red-900 mb-2">Delete Account & Data</h4>
                <p className="text-sm text-red-700 mb-3">
                  Permanently delete your account and all associated data. This action cannot be undone.
                </p>
                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-red-900 mb-4">
              Confirm Account Deletion
            </h3>
            
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                This will permanently delete your account, subscription, and all associated data. 
                This action cannot be undone.
              </p>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reason for deletion (optional):
                </label>
                <textarea
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  rows={3}
                  placeholder="Help us improve by sharing why you're leaving..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type "CONFIRM_DELETE" to confirm:
                </label>
                <input
                  type="text"
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  placeholder="CONFIRM_DELETE"
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteData}
                disabled={isLoading || deleteConfirmation !== 'CONFIRM_DELETE'}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {isLoading ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}