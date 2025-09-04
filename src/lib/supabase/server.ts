import { cookies } from 'next/headers'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'

export const getClientSession = async () => {
  const session = await getServerSession(authOptions)
  return session
}

export const createClient = (cookieStore: ReturnType<typeof cookies>) => {
  // This is a placeholder function to maintain compatibility
  // In the new auth system, we use next-auth's getServerSession directly
  return {
    auth: {
      getUser: async () => {
        const session = await getServerSession(authOptions)
        return { data: { user: session?.user || null }, error: null }
      }
    }
  }
}