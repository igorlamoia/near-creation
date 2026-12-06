import { beforeAll, describe, expect, it } from 'vitest'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { eq } from 'drizzle-orm'
import { database } from '@/server/db/connection'
import { companies, channels, expenseCategories, productCategories, settings, users } from '@/server/db/schema'
import { executeCompanyCommand, readCompanySnapshot } from '@/server/services/commands'
import { materialBalance } from '@/lib/domain'
import { hashPassword, verifyPassword } from '@/server/auth/password'

describe.skipIf(!process.env.TEST_DATABASE_URL)('comandos por empresa no PostgreSQL', () => {
  beforeAll(() => {
    const testUrl = process.env.TEST_DATABASE_URL
    if (!testUrl || testUrl !== process.env.DATABASE_URL || !new URL(testUrl).pathname.endsWith('_test'))
      throw new Error('Use DATABASE_URL e TEST_DATABASE_URL iguais e apontando para um banco *_test.')
  })

  async function company() {
    const db = database()
    const [created] = await db.insert(companies).values({ name: `Teste ${crypto.randomUUID()}` }).returning({ id: companies.id })
    await db.insert(settings).values({ companyId: created.id, energyTariff: 0 })
    await db.insert(channels).values({ companyId: created.id, id: 'direct', name: 'Venda direta', fixedFee: 0, percentFee: 0, position: 0 })
    return created.id
  }

  it('cria a empresa local uma vez e guarda o hash da senha', async () => {
    const run = promisify(execFile)
    const env = {
      ...process.env,
      LOCAL_SEED: '1',
      NODE_ENV: 'development' as const,
      DEV_ADMIN_LOGIN: 'admin@near.local',
      DEV_ADMIN_PASSWORD: 'near-creation-local-123',
    }
    await run(process.execPath, ['scripts/seed-local.mjs'], { env })
    const repeated = await run(process.execPath, ['scripts/seed-local.mjs'], { env })
    expect(repeated.stdout).toContain('Seed local já existente')
    const seeded = await database().select({ company: companies.name, passwordHash: users.passwordHash })
      .from(users).innerJoin(companies, eq(users.companyId, companies.id))
      .where(eq(users.loginKey, 'admin@near.local'))
    expect(seeded).toHaveLength(1)
    expect(seeded[0].company).toBe('Near Creation')
    expect(await verifyPassword(env.DEV_ADMIN_PASSWORD, seeded[0].passwordHash)).toBe(true)
  })

  it('provisiona os mesmos dados iniciais em produção sem duplicar na repetição', async () => {
    const run = promisify(execFile)
    const companyName = `Produção ${crypto.randomUUID()}`
    const login = `admin-${crypto.randomUUID()}@near.local`
    const env = {
      ...process.env,
      PROVISION_COMPANY: companyName,
      PROVISION_LOGIN: login,
      PROVISION_PASSWORD: 'senha-producao-teste-123',
    }
    await run(process.execPath, ['scripts/provision-admin.mjs'], { env })
    const repeated = await run(process.execPath, ['scripts/provision-admin.mjs'], { env })
    expect(repeated.stdout).toContain('Dados iniciais confirmados')

    const [account] = await database().select({ companyId: companies.id, companyName: companies.name, passwordHash: users.passwordHash })
      .from(users).innerJoin(companies, eq(users.companyId, companies.id))
      .where(eq(users.loginKey, login.toLowerCase()))
    expect(account.companyName).toBe(companyName)
    expect(await verifyPassword(env.PROVISION_PASSWORD, account.passwordHash)).toBe(true)
    expect(await database().select().from(settings).where(eq(settings.companyId, account.companyId))).toHaveLength(1)
    expect(await database().select().from(channels).where(eq(channels.companyId, account.companyId))).toMatchObject([{ id: 'direct' }])
    expect(await database().select().from(productCategories).where(eq(productCategories.companyId, account.companyId))).toHaveLength(10)
    expect(await database().select().from(expenseCategories).where(eq(expenseCategories.companyId, account.companyId))).toHaveLength(15)
  })

  it('completa categorias de um administrador já provisionado sem alterar sua senha', async () => {
    const companyId = await company()
    const [existingCompany] = await database().select({ name: companies.name }).from(companies).where(eq(companies.id, companyId))
    const login = `old-admin-${crypto.randomUUID()}@near.local`
    const passwordHash = await hashPassword('senha-antiga-segura-123')
    await database().insert(users).values({ companyId, login, loginKey: login.toLowerCase(), passwordHash })
    const env = {
      ...process.env,
      PROVISION_COMPANY: existingCompany.name,
      PROVISION_LOGIN: login,
      PROVISION_PASSWORD: 'nova-senha-que-nao-deve-substituir',
    }
    await promisify(execFile)(process.execPath, ['scripts/provision-admin.mjs'], { env })
    const [account] = await database().select({ passwordHash: users.passwordHash }).from(users).where(eq(users.loginKey, login.toLowerCase()))
    expect(account.passwordHash).toBe(passwordHash)
    expect(await database().select().from(productCategories).where(eq(productCategories.companyId, companyId))).toHaveLength(10)
    expect(await database().select().from(expenseCategories).where(eq(expenseCategories.companyId, companyId))).toHaveLength(15)
  })

  it('isola empresas e reconhece tentativas repetidas antes da revisão', async () => {
    const a = await company()
    const b = await company()
    const operationId = crypto.randomUUID()
    const envelope = { operationId, expectedRevision: 0, command: { type: 'saveEnergy', energy: 1.5 } }
    const first = await executeCompanyCommand(a, envelope)
    expect(first.ok).toBe(true)
    const replay = await executeCompanyCommand(a, envelope)
    expect(replay).toMatchObject({ ok: true, snapshot: { revision: 1 } })
    expect((await readCompanySnapshot(a)).db.settings.energyTariff).toBe(1.5)
    expect((await readCompanySnapshot(b)).db.settings.energyTariff).toBe(0)
    expect(await executeCompanyCommand(a, { ...envelope, command: { type: 'saveEnergy', energy: 2 } })).toMatchObject({ ok: false, code: 'VALIDATION' })
    expect(await executeCompanyCommand(a, { ...envelope, operationId: crypto.randomUUID() })).toMatchObject({ ok: false, code: 'CONFLICT' })
  })

  it('grava compra e estoque juntos e impede duas saídas concorrentes', async () => {
    const companyId = await company()
    const category = await executeCompanyCommand(companyId, { operationId: crypto.randomUUID(), expectedRevision: 0, command: { type: 'createCategory', kind: 'expense', name: 'Filamentos' } })
    expect(category.ok).toBe(true)
    const material = await executeCompanyCommand(companyId, { operationId: crypto.randomUUID(), expectedRevision: 1, command: { type: 'upsertMaterial', material: { id: 'draft', name: 'PLA', kind: 'Filamento', unit: 'kg', minimum: 0, color: null, createdAt: new Date().toISOString() } } })
    expect(material.ok).toBe(true)
    if (!material.ok) return
    const materialId = material.snapshot.db.materials[0].id
    const purchase = await executeCompanyCommand(companyId, { operationId: crypto.randomUUID(), expectedRevision: 2, command: { type: 'postPurchase', input: { kind: 'materials', classification: 'variable', category: 'Filamentos', description: 'PLA', purchaseDate: '2026-01-01', dueDate: '2026-01-01', lines: [{ materialId, quantity: 2, unitCost: 100 }] }, payment: { date: '2026-01-01', method: 'Pix' } } })
    expect(purchase.ok).toBe(true)
    if (!purchase.ok) return
    expect(purchase.snapshot.db).toMatchObject({ purchases: [{ amount: 200 }], payments: [{ amount: 200 }] })
    expect(materialBalance(materialId, purchase.snapshot.db.movements).quantity).toBe(2)
    const command = { type: 'postAdjustment', input: { materialId, direction: 'out', quantity: 2, date: '2026-01-02', note: 'Uso' } }
    const [left, right] = await Promise.all([
      executeCompanyCommand(companyId, { operationId: crypto.randomUUID(), expectedRevision: 3, command }),
      executeCompanyCommand(companyId, { operationId: crypto.randomUUID(), expectedRevision: 3, command }),
    ])
    expect([left, right].filter((item) => item.ok)).toHaveLength(1)
    expect([left, right].filter((item) => !item.ok)).toMatchObject([{ ok: false, code: 'CONFLICT' }])
    expect(materialBalance(materialId, (await readCompanySnapshot(companyId)).db.movements).quantity).toBe(0)
    expect(await executeCompanyCommand(companyId, { operationId: crypto.randomUUID(), expectedRevision: 4, command })).toMatchObject({ ok: false, code: 'VALIDATION' })
  })

  it('persiste cotações versionadas e estornos com suas relações', async () => {
    const companyId = await company()
    const send = async (expectedRevision: number, command: unknown) =>
      executeCompanyCommand(companyId, { operationId: crypto.randomUUID(), expectedRevision, command })
    expect((await send(0, { type: 'createCategory', kind: 'expense', name: 'Filamentos' })).ok).toBe(true)
    expect((await send(1, { type: 'createCategory', kind: 'product', name: 'Peças' })).ok).toBe(true)
    const material = await send(2, { type: 'upsertMaterial', material: { id: 'draft', name: 'PLA', kind: 'Filamento', unit: 'kg', minimum: 0, color: null, createdAt: new Date().toISOString() } })
    if (!material.ok) throw new Error(material.message)
    const materialId = material.snapshot.db.materials[0].id
    expect((await send(3, { type: 'savePrinter', printer: { id: 'printer', name: 'Impressora', purchasePrice: 1000, lifeHours: 1000, usedHours: 0, maintenanceLifetime: 0, powerKw: 0.2 } })).ok).toBe(true)
    const purchase = await send(4, { type: 'postPurchase', input: { kind: 'materials', classification: 'variable', category: 'Filamentos', description: 'PLA', purchaseDate: '2026-01-01', dueDate: '2026-01-01', lines: [{ materialId, quantity: 2, unitCost: 100 }] } })
    if (!purchase.ok) throw new Error(purchase.message)
    const purchaseId = purchase.snapshot.db.purchases[0].id
    const saved = await send(5, { type: 'saveProduct', name: 'Peça', sku: 'SKU-1', category: 'Peças', sheet: { printerId: 'printer', filaments: [{ materialId, weightGrams: 100 }], lines: [], printHours: 1, labor: 0, batch: 1, channelId: 'direct', mode: 'sale', margin: 30 } })
    if (!saved.ok) throw new Error(saved.message)
    expect(saved.snapshot.db.products[0].quotes).toHaveLength(1)
    const reloaded = await readCompanySnapshot(companyId)
    expect(reloaded.db.products[0].quotes[0]).toEqual(saved.snapshot.db.products[0].quotes[0])
    const reversed = await send(6, { type: 'reversePurchase', purchaseId, date: '2026-01-02', note: 'Correção' })
    if (!reversed.ok) throw new Error(reversed.message)
    expect(reversed.snapshot.db.purchases).toHaveLength(2)
    expect(materialBalance(materialId, reversed.snapshot.db.movements).quantity).toBe(0)
    expect((await readCompanySnapshot(companyId)).db).toMatchObject({ purchases: [{ id: purchaseId }, { reversalOfId: purchaseId }] })
  })
})
