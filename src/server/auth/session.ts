import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { and, eq, gt } from 'drizzle-orm'
import { database } from '@/server/db/connection'
import { sessions, users } from '@/server/db/schema'
import { secureSessionCookie } from '@/server/auth/cookie-policy'

const COOKIE = 'near_session'
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
const sessionSeconds = () => Number(process.env.SESSION_TTL_SECONDS ?? 604800)

export async function currentSession() {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  const [session] = await database().select({ companyId: users.companyId, userId: users.id })
    .from(sessions).innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date().toISOString()), eq(users.active, true)))
  return session ?? null
}

export async function requireSession() {
  const session = await currentSession()
  if (!session) redirect('/login')
  return session
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('base64url')
  const maxAge = sessionSeconds()
  await database().insert(sessions).values({ tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + maxAge * 1000).toISOString() })
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: secureSessionCookie(process.env.SESSION_COOKIE_SECURE, process.env.NODE_ENV),
    sameSite: 'lax',
    path: '/',
    maxAge,
  })
}

export async function revokeSession() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) await database().delete(sessions).where(eq(sessions.tokenHash, hashToken(token)))
  jar.delete({ name: COOKIE, path: '/' })
}
