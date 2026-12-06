import { describe, expect, it } from 'vitest'
import { secureSessionCookie } from '@/server/auth/cookie-policy'

describe('cookie de sessão', () => {
  it('usa NODE_ENV quando SESSION_COOKIE_SECURE está ausente', () => {
    expect(secureSessionCookie(undefined, 'production')).toBe(true)
    expect(secureSessionCookie(undefined, 'development')).toBe(false)
  })

  it('respeita a configuração explícita para HTTP e HTTPS', () => {
    expect(secureSessionCookie('false', 'production')).toBe(false)
    expect(secureSessionCookie('true', 'development')).toBe(true)
  })
})
