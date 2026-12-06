import { randomBytes, scrypt as scryptCallback } from 'node:crypto'
import { promisify } from 'node:util'
import pg from 'pg'

const scrypt = promisify(scryptCallback)
const companyName = process.env.PROVISION_COMPANY?.trim()
const login = process.env.PROVISION_LOGIN?.trim()
const password = process.env.PROVISION_PASSWORD
const url = process.env.DATABASE_URL
if (!companyName || !login || !password || password.length < 12 || !url) {
  throw new Error('Configure DATABASE_URL, PROVISION_COMPANY, PROVISION_LOGIN e PROVISION_PASSWORD (mínimo 12 caracteres).')
}

const salt = randomBytes(16).toString('hex')
const hash = (await scrypt(password, salt, 64)).toString('hex')
const client = new pg.Client({ connectionString: url })
await client.connect()
try {
  await client.query('BEGIN')
  const company = await client.query('INSERT INTO companies (name) VALUES ($1) RETURNING id', [companyName])
  const companyId = company.rows[0].id
  await client.query('INSERT INTO settings (company_id, energy_tariff) VALUES ($1, 0)', [companyId])
  await client.query("INSERT INTO channels (company_id, id, name, fixed_fee, percent_fee, position) VALUES ($1, 'direct', 'Venda direta', 0, 0, 0)", [companyId])
  await client.query('INSERT INTO users (company_id, login, login_key, password_hash) VALUES ($1, $2, $3, $4)', [companyId, login, login.toLowerCase(), `scrypt$${salt}$${hash}`])
  await client.query('COMMIT')
  process.stdout.write(`Empresa criada: ${companyId}\n`)
} catch (error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
