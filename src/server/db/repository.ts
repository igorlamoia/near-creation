import { and, asc, eq } from 'drizzle-orm'
import {
  channels, expenseCategories, materialMovements, materials, payments, printers,
  productCategories, products, purchaseLines, purchases, quotes, settings,
} from './schema'
import type { Connection } from './connection'
import { emptyDatabase, type Database, type Material, type MaterialMovement, type Purchase, type Quote } from '@/lib/domain'

const categoryKey = (name: string) => name
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-zA-Z0-9]+/g, '_')
  .replace(/^_+|_+$/g, '')
  .toUpperCase()

export async function loadDatabase(db: Connection, companyId: string): Promise<Database> {
  const [setting] = await db.select().from(settings).where(eq(settings.companyId, companyId))
  if (!setting) throw new Error('Empresa sem configurações.')
  const printerRows = await db.select().from(printers).where(eq(printers.companyId, companyId)).orderBy(asc(printers.position))
  const channelRows = await db.select().from(channels).where(eq(channels.companyId, companyId)).orderBy(asc(channels.position))
  const productCategoryRows = await db.select().from(productCategories).where(eq(productCategories.companyId, companyId)).orderBy(asc(productCategories.name))
  const expenseCategoryRows = await db.select().from(expenseCategories).where(eq(expenseCategories.companyId, companyId)).orderBy(asc(expenseCategories.name))
  const materialRows = await db.select().from(materials).where(eq(materials.companyId, companyId)).orderBy(asc(materials.position))
  const purchaseRows = await db.select().from(purchases).where(eq(purchases.companyId, companyId)).orderBy(asc(purchases.position))
  const lineRows = await db.select().from(purchaseLines).where(eq(purchaseLines.companyId, companyId)).orderBy(asc(purchaseLines.position))
  const movementRows = await db.select().from(materialMovements).where(eq(materialMovements.companyId, companyId)).orderBy(asc(materialMovements.position))
  const paymentRows = await db.select().from(payments).where(eq(payments.companyId, companyId)).orderBy(asc(payments.position))
  const productRows = await db.select().from(products).where(eq(products.companyId, companyId)).orderBy(asc(products.position))
  const quoteRows = await db.select().from(quotes).where(eq(quotes.companyId, companyId)).orderBy(asc(quotes.version))

  const result: Database = emptyDatabase()
  result.settings.energyTariff = setting.energyTariff
  result.settings.printers = printerRows.map(({ id, name, purchasePrice, lifeHours, usedHours, maintenanceLifetime, powerKw }) => ({ id, name, purchasePrice, lifeHours, usedHours, maintenanceLifetime, powerKw }))
  result.settings.channels = channelRows.map(({ id, name, fixedFee, percentFee }) => ({ id, name, fixedFee, percentFee }))
  result.settings.productCategories = productCategoryRows.map((row) => row.name)
  result.settings.expenseCategories = expenseCategoryRows.map((row) => row.name)
  result.materials = materialRows.map(({ id, name, kind, unit, minimum, color, createdAt }) => ({ id, name, kind: kind as Material['kind'], unit: unit as Material['unit'], minimum, color, createdAt }))
  result.purchases = purchaseRows.map(({ id, kind, classification, categoryKey: key, description, purchaseDate, dueDate, notes, state, reversalOfId, amount, createdAt, postedAt }) => ({ id, kind: kind as Purchase['kind'], classification: classification as Purchase['classification'], category: expenseCategoryRows.find((category) => category.nameKey === key)?.name ?? '', description, purchaseDate, dueDate, notes, state: state as Purchase['state'], reversalOfId, amount, createdAt, postedAt, lines: lineRows.filter((line) => line.purchaseId === id).map(({ id, materialId, quantity, unitCost }) => ({ id, materialId, quantity, unitCost })) }))
  result.movements = movementRows.map(({ id, materialId, type, quantityDelta, valueDelta, unitCost, occurredAt, note, sourceType, sourceId, reversesMovementId, affectsBalance, createdAt }) => ({ id, materialId, type: type as MaterialMovement['type'], quantityDelta, valueDelta, unitCost, occurredAt, note, sourceType: sourceType as MaterialMovement['sourceType'], sourceId, reversesMovementId, affectsBalance, createdAt }))
  result.payments = paymentRows.map(({ id, purchaseId, amount, date, method, note, reversesPaymentId, createdAt }) => ({ id, purchaseId, amount, date, method, note, reversesPaymentId, createdAt }))
  result.products = productRows.map(({ id, name, sku, categoryKey: key, createdAt }) => ({ id, name, sku, category: productCategoryRows.find((category) => category.nameKey === key)?.name ?? '', createdAt, quotes: quoteRows.filter((quote) => quote.productId === id).map((quote) => quote.snapshot) }))
  return result
}

function added<T extends { id: string }>(oldItems: T[], newItems: T[]) {
  const existing = new Set(oldItems.map((item) => item.id))
  return newItems.filter((item) => !existing.has(item.id))
}

export async function saveDatabaseChanges(db: Connection, companyId: string, before: Database, next: Database) {
  if (before.settings.energyTariff !== next.settings.energyTariff)
    await db.update(settings).set({ energyTariff: next.settings.energyTariff }).where(eq(settings.companyId, companyId))

  for (const [table, previous, current] of [
    [productCategories, before.settings.productCategories, next.settings.productCategories],
    [expenseCategories, before.settings.expenseCategories, next.settings.expenseCategories],
  ] as const) {
    const oldKeys = new Set(previous.map(categoryKey))
    for (const name of current) if (!oldKeys.has(categoryKey(name)))
      await db.insert(table).values({ companyId, nameKey: categoryKey(name), name })
  }

  for (const [index, printer] of next.settings.printers.entries()) {
    const original = before.settings.printers.find((item) => item.id === printer.id)
    if (!original) await db.insert(printers).values({ ...printer, companyId, position: index })
    else if (JSON.stringify(original) !== JSON.stringify(printer))
      await db.update(printers).set(printer).where(and(eq(printers.companyId, companyId), eq(printers.id, printer.id)))
  }
  for (const [index, channel] of next.settings.channels.entries()) {
    const original = before.settings.channels.find((item) => item.id === channel.id)
    if (!original) await db.insert(channels).values({ ...channel, companyId, position: index })
    else if (JSON.stringify(original) !== JSON.stringify(channel))
      await db.update(channels).set(channel).where(and(eq(channels.companyId, companyId), eq(channels.id, channel.id)))
  }

  for (const [index, material] of next.materials.entries()) {
    const original = before.materials.find((item) => item.id === material.id)
    if (!original) await db.insert(materials).values({ ...material, companyId, position: index })
    else if (JSON.stringify(original) !== JSON.stringify(material))
      await db.update(materials).set(material).where(and(eq(materials.companyId, companyId), eq(materials.id, material.id)))
  }

  for (const [index, purchase] of next.purchases.entries()) {
    if (before.purchases.some((item) => item.id === purchase.id)) continue
    const { lines, category, ...row } = purchase
    await db.insert(purchases).values({ ...row, companyId, categoryKey: categoryKey(category), position: index })
    for (const [lineIndex, line] of lines.entries())
      await db.insert(purchaseLines).values({ ...line, companyId, purchaseId: purchase.id, position: lineIndex })
  }

  for (const [index, movement] of next.movements.entries()) {
    if (before.movements.some((item) => item.id === movement.id)) continue
    await db.insert(materialMovements).values({ ...movement, companyId, sourcePurchaseId: movement.sourceType === 'purchase' ? movement.sourceId : null, position: index })
  }
  for (const [index, payment] of next.payments.entries()) {
    if (before.payments.some((item) => item.id === payment.id)) continue
    await db.insert(payments).values({ ...payment, companyId, position: index })
  }

  for (const [index, product] of next.products.entries()) {
    const original = before.products.find((item) => item.id === product.id)
    const record = { name: product.name, sku: product.sku, skuKey: product.sku.trim().toLowerCase(), categoryKey: product.category ? categoryKey(product.category) : null }
    if (!original) await db.insert(products).values({ companyId, id: product.id, createdAt: product.createdAt, position: index, ...record })
    else if (original.name !== product.name || original.sku !== product.sku || original.category !== product.category)
      await db.update(products).set(record).where(and(eq(products.companyId, companyId), eq(products.id, product.id)))
    for (const quote of added(original?.quotes ?? [], product.quotes))
      await db.insert(quotes).values({ companyId, id: quote.id, productId: product.id, version: product.quotes.findIndex((item) => item.id === quote.id) + 1, createdAt: quote.createdAt, snapshot: quote as Quote })
  }

  for (const channel of before.settings.channels) if (!next.settings.channels.some((item) => item.id === channel.id))
    await db.delete(channels).where(and(eq(channels.companyId, companyId), eq(channels.id, channel.id)))
  for (const [table, previous, current] of [
    [productCategories, before.settings.productCategories, next.settings.productCategories],
    [expenseCategories, before.settings.expenseCategories, next.settings.expenseCategories],
  ] as const) {
    const currentKeys = new Set(current.map(categoryKey))
    for (const name of previous) if (!currentKeys.has(categoryKey(name)))
      await db.delete(table).where(and(eq(table.companyId, companyId), eq(table.nameKey, categoryKey(name))))
  }
}
