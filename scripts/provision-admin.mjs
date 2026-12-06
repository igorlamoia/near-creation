import { randomBytes, scrypt as scryptCallback } from 'node:crypto'
import { promisify } from 'node:util'
import pg from 'pg'
import { seedCategories } from './seed-categories.mjs'

const scrypt = promisify(scryptCallback)
const companyName = process.env.PROVISION_COMPANY?.trim()
const login = process.env.PROVISION_LOGIN?.trim()
const password = process.env.PROVISION_PASSWORD
const loginKey = login?.toLowerCase()
const url = process.env.DATABASE_URL
if (!companyName || !login || !password || password.length < 12 || !url) {
  throw new Error(
    'Configure DATABASE_URL, PROVISION_COMPANY, PROVISION_LOGIN e PROVISION_PASSWORD (mínimo 12 caracteres).',
  )
}

const client = new pg.Client({ connectionString: url })
await client.connect()
try {
  await client.query('BEGIN')
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
    'near-creation-admin-provision',
  ])
  const existingUser = await client.query(
    'SELECT c.name, c.id FROM users u JOIN companies c ON c.id = u.company_id WHERE u.login_key = $1',
    [loginKey],
  )
  let companyId
  if (existingUser.rowCount) {
    if (existingUser.rows[0].name !== companyName)
      throw new Error('O usuário já pertence a outra empresa; nenhum dado foi alterado.')
    companyId = existingUser.rows[0].id
    const state = await client.query(
      "SELECT EXISTS(SELECT 1 FROM settings WHERE company_id = $1) AS settings, EXISTS(SELECT 1 FROM channels WHERE company_id = $1 AND id = 'direct') AS channel",
      [companyId],
    )
    if (!state.rows[0].settings || !state.rows[0].channel)
      throw new Error(
        'A empresa existe, mas suas configurações estão incompletas; nenhum dado foi alterado.',
      )
  } else {
    const existingCompany = await client.query('SELECT id FROM companies WHERE name = $1 LIMIT 1', [
      companyName,
    ])
    if (existingCompany.rowCount)
      throw new Error('A empresa já existe com outro usuário; nenhum dado foi alterado.')
    const salt = randomBytes(16).toString('hex')
    const hash = (await scrypt(password, salt, 64)).toString('hex')
    const company = await client.query('INSERT INTO companies (name) VALUES ($1) RETURNING id', [
      companyName,
    ])
    companyId = company.rows[0].id
    await client.query('INSERT INTO settings (company_id, energy_tariff) VALUES ($1, 0)', [
      companyId,
    ])
    await client.query(
      "INSERT INTO channels (company_id, id, name, fixed_fee, percent_fee, position) VALUES ($1, 'direct', 'Venda direta', 0, 0, 0)",
      [companyId],
    )
    await client.query(
      'INSERT INTO users (company_id, login, login_key, password_hash) VALUES ($1, $2, $3, $4)',
      [companyId, login, loginKey, `scrypt$${salt}$${hash}`],
    )
  }
  await seedCategories(client, companyId)
  await client.query('COMMIT')
  process.stdout.write(
    `${existingUser.rowCount ? 'Dados iniciais confirmados' : 'Empresa criada'}: ${companyId}\n`,
  )
} catch (error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
