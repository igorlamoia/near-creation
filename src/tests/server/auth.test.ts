import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from '@/server/auth/password'

describe('senhas administrativas', () => {
  it('aceita a senha correta e rejeita valores diferentes ou hashes inválidos', async () => {
    const encoded = await hashPassword('senha-local-de-teste')
    expect(encoded).not.toContain('senha-local-de-teste')
    expect(await verifyPassword('senha-local-de-teste', encoded)).toBe(true)
    expect(await verifyPassword('outra-senha', encoded)).toBe(false)
    expect(await verifyPassword('senha-local-de-teste', 'inválido')).toBe(false)
  })
})
