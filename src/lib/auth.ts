export async function verifyJWTToken(_token: string): Promise<{ userId?: string } | null> {
  // Stub: trust token in test; return a fake user
  if (process.env.TEST_FAKE_AUTH === '1') return { userId: 'test-user-id' }
  return null
}

