export function secureSessionCookie(value: string | undefined, nodeEnv: string | undefined) {
  return value === undefined ? nodeEnv === 'production' : value === 'true'
}
