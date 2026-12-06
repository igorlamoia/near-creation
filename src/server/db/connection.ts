import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

let pool: Pool | undefined

export function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) throw new Error('DATABASE_URL não configurada.')
    pool = new Pool({ connectionString, max: 10 })
  }
  return pool
}

export function database() {
  return drizzle(getPool())
}

export type Connection = NodePgDatabase<Record<string, never>>

export async function withDatabaseTransaction<T>(run: (db: Connection) => Promise<T>): Promise<T> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await run(drizzle(client))
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
