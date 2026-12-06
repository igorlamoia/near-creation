'use server'

import { eq } from 'drizzle-orm'
import { database } from '@/server/db/connection'
import { users } from '@/server/db/schema'
import { createSession, revokeSession } from './session'
import { verifyPassword } from './password'

export async function loginAction(login: string, password: string) {
  const invalid = { ok: false as const, message: 'Usuário ou senha inválidos.' }
  if (!login.trim() || !password) return invalid
  const [user] = await database().select().from(users).where(eq(users.loginKey, login.trim().toLowerCase()))
  if (!user?.active || !(await verifyPassword(password, user.passwordHash))) return invalid
  await createSession(user.id)
  return { ok: true as const }
}

export async function logoutAction() {
  await revokeSession()
}
