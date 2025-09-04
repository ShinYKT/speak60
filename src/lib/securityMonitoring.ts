export const securityMonitoringService = {
  async resolveAlert(_id: string, _resolution: string) {
    // no-op stub for build/runtime compatibility
    return true
  },
  async runMonitoringChecks() {
    // no-op stub
    return { ok: true }
  },
}

