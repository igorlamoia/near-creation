import { access } from 'node:fs/promises'
import { constants } from 'node:fs'
import { getPool } from '@/server/db/connection'

export const runtime = 'nodejs'

export async function GET() {
  try {
    const result = await getPool().query("select to_regclass('public.companies') as table_name")
    if (!result.rows[0]?.table_name) throw new Error('schema')
    await access(process.env.STORAGE_ROOT ?? '/app/storage', constants.W_OK)
    return Response.json({ status: 'ready' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return Response.json({ status: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
