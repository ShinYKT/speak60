export async function logSecurityEvent(_payload: any) {
  // no-op for now
}

export function getClientIP(req: any): string {
  try {
    return req?.headers?.get?.('x-forwarded-for') || req?.ip || '0.0.0.0'
  } catch {
    return '0.0.0.0'
  }
}

