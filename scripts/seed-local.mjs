import { randomBytes, scrypt as scryptCallback } from 'node:crypto'
import { promisify } from 'node:util'
import pg from 'pg'

const companyName = 'Near Creation'
const productCategories = [
  'Decoração',
  'Organizadores e utilidades',
  'Chaveiros e acessórios',
  'Presentes personalizados',
  'Miniaturas e colecionáveis',
  'Peças técnicas e funcionais',
  'Brindes corporativos',
  'Festas e eventos',
  'Modelagem 3D sob demanda',
  'Impressão 3D sob demanda',
]
const financialCategories = [
  'Venda de produtos',
  'Impressão 3D sob demanda',
  'Outras receitas',
  'Matéria-prima',
  'Insumos e embalagens',
  'Energia elétrica',
  'Manutenção',
  'Equipamentos e investimentos',
  'Softwares e assinaturas',
  'Marketing',
  'Taxas de vendas',
  'Fretes',
  'Impostos',
  'Pessoal e terceiros',
  'Outras despesas',
]
const login = process.env.DEV_ADMIN_LOGIN?.trim()
const password = process.env.DEV_ADMIN_PASSWORD
const databaseUrl = process.env.DATABASE_URL
console.log(process.env.LOCAL_SEED, 'process.env.LOCAL_SEED', 'e ', process.env.NODE_ENV)
if (process.env.LOCAL_SEED !== '1' || process.env.NODE_ENV === 'production')
  throw new Error('O seed só pode ser executado pelo ambiente de desenvolvimento local.')
if (!databaseUrl || !login || !password || password.length < 12)
  throw new Error(
    'Configure DATABASE_URL, DEV_ADMIN_LOGIN e DEV_ADMIN_PASSWORD (mínimo 12 caracteres).',
  )

const loginKey = login.toLowerCase()
const client = new pg.Client({ connectionString: databaseUrl })
const categoryKey = (name) => name
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-zA-Z0-9]+/g, '_')
  .replace(/^_+|_+$/g, '')
  .toUpperCase()

async function seedProductCategories(dbClient, companyId) {
  for (const name of productCategories)
    await dbClient.query(
      'INSERT INTO product_categories (company_id, name_key, name) VALUES ($1, $2, $3) ON CONFLICT (company_id, name_key) DO NOTHING',
      [companyId, categoryKey(name), name],
    )
}

async function seedFinancialCategories(dbClient, companyId) {
  for (const name of financialCategories)
    await dbClient.query(
      'INSERT INTO expense_categories (company_id, name_key, name) VALUES ($1, $2, $3) ON CONFLICT (company_id, name_key) DO NOTHING',
      [companyId, categoryKey(name), name],
    )
}

await client.connect()
try {
  await client.query('BEGIN')
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['near-creation-local-seed'])
  const existingUser = await client.query(
    'SELECT c.name, c.id FROM users u JOIN companies c ON c.id = u.company_id WHERE u.login_key = $1',
    [loginKey],
  )
  if (existingUser.rowCount) {
    if (existingUser.rows[0].name !== companyName)
      throw new Error('O usuário local já pertence a outra empresa; nenhum dado foi alterado.')
    const companyId = existingUser.rows[0].id
    const state = await client.query(
      "SELECT EXISTS(SELECT 1 FROM settings WHERE company_id = $1) AS settings, EXISTS(SELECT 1 FROM channels WHERE company_id = $1 AND id = 'direct') AS channel",
      [companyId],
    )
    if (!state.rows[0].settings || !state.rows[0].channel)
      throw new Error(
        'A empresa local existe, mas suas configurações estão incompletas; nenhum dado foi alterado.',
      )
    await seedProductCategories(client, companyId)
    await seedFinancialCategories(client, companyId)
    await client.query('COMMIT')
    process.stdout.write(`Seed local já existente: ${companyId}\n`)
  } else {
    const existingCompany = await client.query('SELECT id FROM companies WHERE name = $1 LIMIT 1', [
      companyName,
    ])
    if (existingCompany.rowCount)
      throw new Error(
        'A empresa Near Creation já existe com outro usuário; nenhum dado foi alterado.',
      )
    const salt = randomBytes(16).toString('hex')
    const hash = (await promisify(scryptCallback)(password, salt, 64)).toString('hex')
    const company = await client.query('INSERT INTO companies (name) VALUES ($1) RETURNING id', [
      companyName,
    ])
    const companyId = company.rows[0].id
    await client.query('INSERT INTO settings (company_id, energy_tariff) VALUES ($1, 0)', [
      companyId,
    ])
    await client.query(
      "INSERT INTO channels (company_id, id, name, fixed_fee, percent_fee, position) VALUES ($1, 'direct', 'Venda direta', 0, 0, 0)",
      [companyId],
    )
    await seedProductCategories(client, companyId)
    await seedFinancialCategories(client, companyId)
    await client.query(
      'INSERT INTO users (company_id, login, login_key, password_hash) VALUES ($1, $2, $3, $4)',
      [companyId, login, loginKey, `scrypt$${salt}$${hash}`],
    )
    await client.query('COMMIT')
    process.stdout.write(`Seed local criado: ${companyId}\n`)
  }
} catch (error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
