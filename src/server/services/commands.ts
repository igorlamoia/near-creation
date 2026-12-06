import { createHash } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import {
  DomainError, id, postMaterialAdjustment, postPurchase, priceQuote, purchaseTotal, recordPayment,
  reverseMaterialAdjustment, reversePayment, reversePurchase, upsertMaterialWithPurchase,
  type Database, type Product,
} from '@/lib/domain'
import { normalizeMaterialColor } from '@/lib/materialColor'
import { commandEnvelopeSchema, type Command } from '@/lib/commands'
import { withDatabaseTransaction } from '@/server/db/connection'
import { companies, commandReceipts } from '@/server/db/schema'
import { loadDatabase, saveDatabaseChanges } from '@/server/db/repository'

const categoryKey = (name: string) => name
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-zA-Z0-9]+/g, '_')
  .replace(/^_+|_+$/g, '')
  .toUpperCase()
const fail = (message: string): never => { throw new DomainError(message) }

function applyCommand(db: Database, command: Command): Database {
  switch (command.type) {
    case 'upsertMaterial': {
      const old = db.materials.find((item) => item.id === command.material.id)
      const material = { ...command.material, id: old?.id ?? id(), createdAt: old?.createdAt ?? new Date().toISOString(), color: normalizeMaterialColor(command.material.color ?? '') }
      if (command.material.color?.trim() && !material.color) fail('Informe uma cor vÃ¡lida.')
      if (material.kind === 'Filamento' && material.unit !== 'kg') fail('Filamentos devem ser cadastrados em kg.')
      if (old && db.movements.some((item) => item.materialId === old.id) && (old.kind !== material.kind || old.unit !== material.unit))
        fail('Tipo e unidade nÃ£o podem mudar depois da primeira movimentaÃ§Ã£o.')
      return upsertMaterialWithPurchase(db, material, command.purchase)
    }
    case 'postAdjustment': return postMaterialAdjustment(db, command.input)
    case 'reverseAdjustment': return reverseMaterialAdjustment(db, command.movementId, command.date, command.note)
    case 'postPurchase': {
      let next = postPurchase(db, command.input)
      if (command.payment) {
        const purchase = next.purchases.at(-1)!
        next = recordPayment(next, purchase.id, { amount: purchaseTotal(purchase), ...command.payment })
      }
      return next
    }
    case 'recordPayment': return recordPayment(db, command.purchaseId, command.input)
    case 'reversePayment': return reversePayment(db, command.paymentId, command.input)
    case 'reversePurchase': return reversePurchase(db, command.purchaseId, command.date, command.note)
    case 'savePrinter': {
      const printer = command.printer
      return { ...db, settings: { ...db.settings, printers: db.settings.printers.some((item) => item.id === printer.id) ? db.settings.printers.map((item) => item.id === printer.id ? printer : item) : [...db.settings.printers, printer] } }
    }
    case 'saveEnergy': return { ...db, settings: { ...db.settings, energyTariff: command.energy } }
    case 'saveChannel': {
      const channel = command.channel
      return { ...db, settings: { ...db.settings, channels: db.settings.channels.some((item) => item.id === channel.id) ? db.settings.channels.map((item) => item.id === channel.id ? channel : item) : [...db.settings.channels, channel] } }
    }
    case 'deleteChannel': {
      if (command.channelId === 'direct') fail('O canal de venda direta nÃ£o pode ser removido.')
      if (!db.settings.channels.some((item) => item.id === command.channelId)) fail('Canal nÃ£o encontrado.')
      return { ...db, settings: { ...db.settings, channels: db.settings.channels.filter((item) => item.id !== command.channelId) } }
    }
    case 'createCategory': {
      const key = command.kind === 'product' ? 'productCategories' : 'expenseCategories'
      const name = command.name.trim()
      if (categoryKey(name) === 'SEM_CATEGORIA') fail('Use outro nome; "Sem categoria" Ã© uma opÃ§Ã£o reservada.')
      if (db.settings[key].some((item) => categoryKey(item) === categoryKey(name))) fail('Essa categoria jÃ¡ estÃ¡ cadastrada.')
      return { ...db, settings: { ...db.settings, [key]: [...db.settings[key], name].sort((a, b) => a.localeCompare(b, 'pt-BR')) } }
    }
    case 'deleteCategory': {
      const key = command.kind === 'product' ? 'productCategories' : 'expenseCategories'
      const name = command.name
      if (command.kind === 'product' ? db.products.some((item) => categoryKey(item.category) === categoryKey(name)) : db.purchases.some((item) => categoryKey(item.category) === categoryKey(name)))
        fail('A categoria estÃ¡ em uso e nÃ£o pode ser removida.')
      return { ...db, settings: { ...db.settings, [key]: db.settings[key].filter((item) => categoryKey(item) !== categoryKey(name)) } }
    }
    case 'saveProduct': {
      const name = command.name.trim()
      const sku = command.sku.trim()
      const category = command.category.trim()
      const existing = command.productId ? db.products.find((item) => item.id === command.productId) : undefined
      if (command.productId && !existing) fail('Produto nÃ£o encontrado.')
      if (db.products.some((item) => item.id !== existing?.id && item.sku.toLowerCase() === sku.toLowerCase())) fail('JÃ¡ existe um produto com este SKU.')
      if (category && !db.settings.productCategories.some((item) => categoryKey(item) === categoryKey(category))) fail('Selecione uma categoria de produto cadastrada.')
      const calculated = priceQuote(command.sheet, db)
      const quote = { id: id(), createdAt: new Date().toISOString(), sheet: { ...command.sheet, margin: calculated.effectiveMargin }, ...calculated }
      const products: Product[] = existing
        ? db.products.map((item) => item.id === existing.id ? { ...item, name, sku, category, quotes: [...item.quotes, quote] } : item)
        : [...db.products, { id: id(), name, sku, category, createdAt: new Date().toISOString(), quotes: [quote] }]
      return { ...db, products }
    }
  }
}

export type Snapshot = { db: Database; revision: number }

export async function readCompanySnapshot(companyId: string): Promise<Snapshot> {
  return withDatabaseTransaction(async (db) => {
    const [company] = await db.select({ revision: companies.revision }).from(companies).where(eq(companies.id, companyId)).for('share')
    if (!company) throw new Error('Empresa nÃ£o encontrada.')
    return { db: await loadDatabase(db, companyId), revision: company.revision }
  })
}

export type CommandResult =
  | { ok: true; snapshot: Snapshot }
  | { ok: false; code: 'VALIDATION' | 'CONFLICT' | 'INTERNAL'; message: string; snapshot?: Snapshot }

export async function executeCompanyCommand(companyId: string, raw: unknown): Promise<CommandResult> {
  const parsed = commandEnvelopeSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, code: 'VALIDATION', message: 'Confira os dados informados.' }
  const { operationId, expectedRevision, command } = parsed.data
  const payloadHash = createHash('sha256').update(JSON.stringify(command)).digest('hex')
  try {
    return await withDatabaseTransaction(async (db) => {
      const [company] = await db.select().from(companies).where(eq(companies.id, companyId)).for('update')
      if (!company) throw new DomainError('Empresa nÃ£o encontrada.')
      const [receipt] = await db.select().from(commandReceipts).where(and(eq(commandReceipts.companyId, companyId), eq(commandReceipts.operationId, operationId)))
      if (receipt) {
        if (receipt.payloadHash !== payloadHash || receipt.commandType !== command.type)
          return { ok: false as const, code: 'VALIDATION' as const, message: 'Identificador de operaÃ§Ã£o reutilizado.' }
        return { ok: true as const, snapshot: { db: await loadDatabase(db, companyId), revision: company.revision } }
      }
      if (company.revision !== expectedRevision)
        return { ok: false as const, code: 'CONFLICT' as const, message: 'Os dados mudaram. Confira antes de salvar novamente.', snapshot: { db: await loadDatabase(db, companyId), revision: company.revision } }
      const before = await loadDatabase(db, companyId)
      const next = applyCommand(before, command)
      await saveDatabaseChanges(db, companyId, before, next)
      const revision = company.revision + 1
      await db.update(companies).set({ revision }).where(eq(companies.id, companyId))
      await db.insert(commandReceipts).values({ companyId, operationId, commandType: command.type, payloadHash, result: { revision } })
      return { ok: true as const, snapshot: { db: next, revision } }
    })
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, code: 'VALIDATION', message: error.message }
    console.error('Falha ao executar comando:', error)
    return { ok: false, code: 'INTERNAL', message: 'NÃ£o foi possÃ­vel salvar agora.' }
  }
}
