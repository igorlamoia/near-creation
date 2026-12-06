'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/ui/panel'
import Field from '@/components/Field'
import { loginAction } from '@/server/auth/actions'

export default function LoginForm() {
  const router = useRouter()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    try {
      const result = await loginAction(login, password)
      if (!result.ok) setError(result.message)
      else { router.push('/'); router.refresh() }
    } catch { setError('Não foi possível entrar agora.') }
    finally { setPending(false) }
  }

  return <main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
    <Panel className="w-full">
      <h1 className="mb-5 text-2xl font-bold">Acessar gestão</h1>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Usuário"><Input autoComplete="username" value={login} onChange={(event) => setLogin(event.target.value)} required /></Field>
        <Field label="Senha"><Input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></Field>
        {error && <p role="alert" className="text-sm text-brand-pink">{error}</p>}
        <Button type="submit" variant="gradient" size="app" disabled={pending}>{pending ? 'Entrando…' : 'Entrar'}</Button>
      </form>
    </Panel>
  </main>
}
