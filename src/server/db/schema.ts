import { sql } from 'drizzle-orm'
import {
  bigint, boolean, check, date, foreignKey, index, integer, jsonb, numeric,
  pgTable, primaryKey, text, timestamp, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core'
import type { Quote } from '@/lib/domain'

const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'string' })
const decimal = (name: string) => numeric(name, { mode: 'number' })
const position = () => bigint('position', { mode: 'number' }).notNull()

export const companies = pgTable('companies', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  revision: bigint('revision', { mode: 'number' }).notNull().default(0),
  createdAt: instant('created_at').notNull().defaultNow(),
})

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').notNull().references(() => companies.id),
  login: text('login').notNull(),
  loginKey: text('login_key').notNull(),
  passwordHash: text('password_hash').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: instant('created_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('users_company_unique').on(t.companyId), uniqueIndex('users_login_unique').on(t.loginKey)])

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  createdAt: instant('created_at').notNull().defaultNow(),
  expiresAt: instant('expires_at').notNull(),
}, (t) => [index('sessions_user_idx').on(t.userId), index('sessions_expiry_idx').on(t.expiresAt)])

export const settings = pgTable('settings', {
  companyId: uuid('company_id').primaryKey().references(() => companies.id),
  energyTariff: decimal('energy_tariff').notNull().default(0),
}, (t) => [check('energy_tariff_nonnegative', sql`${t.energyTariff} >= 0`)])

export const printers = pgTable('printers', {
  companyId: uuid('company_id').notNull().references(() => companies.id),
  id: text('id').notNull(),
  name: text('name').notNull(),
  purchasePrice: decimal('purchase_price').notNull(),
  lifeHours: decimal('life_hours').notNull(),
  usedHours: decimal('used_hours').notNull(),
  maintenanceLifetime: decimal('maintenance_lifetime').notNull(),
  powerKw: decimal('power_kw').notNull(),
  position: position(),
}, (t) => [primaryKey({ columns: [t.companyId, t.id] }), check('printer_values', sql`${t.purchasePrice} >= 0 AND ${t.lifeHours} > 0 AND ${t.usedHours} >= 0 AND ${t.maintenanceLifetime} >= 0 AND ${t.powerKw} >= 0`)])

export const channels = pgTable('channels', {
  companyId: uuid('company_id').notNull().references(() => companies.id),
  id: text('id').notNull(),
  name: text('name').notNull(),
  fixedFee: decimal('fixed_fee').notNull(),
  percentFee: decimal('percent_fee').notNull(),
  position: position(),
}, (t) => [primaryKey({ columns: [t.companyId, t.id] }), check('channel_values', sql`${t.fixedFee} >= 0 AND ${t.percentFee} >= 0 AND ${t.percentFee} < 100`)])

export const productCategories = pgTable('product_categories', {
  companyId: uuid('company_id').notNull().references(() => companies.id),
  nameKey: text('name_key').notNull(),
  name: text('name').notNull(),
}, (t) => [primaryKey({ columns: [t.companyId, t.nameKey] })])

export const expenseCategories = pgTable('expense_categories', {
  companyId: uuid('company_id').notNull().references(() => companies.id),
  nameKey: text('name_key').notNull(),
  name: text('name').notNull(),
}, (t) => [primaryKey({ columns: [t.companyId, t.nameKey] })])

export const materials = pgTable('materials', {
  companyId: uuid('company_id').notNull().references(() => companies.id),
  id: text('id').notNull(),
  name: text('name').notNull(),
  kind: text('kind').notNull(),
  unit: text('unit').notNull(),
  minimum: decimal('minimum').notNull(),
  color: text('color'),
  createdAt: instant('created_at').notNull(),
  position: position(),
}, (t) => [primaryKey({ columns: [t.companyId, t.id] }), check('material_kind', sql`${t.kind} IN ('Filamento','Acessório','Embalagem','Outro')`), check('material_unit', sql`${t.unit} IN ('kg','un','ml')`), check('material_values', sql`${t.minimum} >= 0 AND (${t.kind} <> 'Filamento' OR ${t.unit} = 'kg')`)])

export const purchases = pgTable('purchases', {
  companyId: uuid('company_id').notNull().references(() => companies.id),
  id: text('id').notNull(),
  kind: text('kind').notNull(),
  classification: text('classification').notNull(),
  categoryKey: text('category_key').notNull(),
  description: text('description').notNull(),
  purchaseDate: date('purchase_date').notNull(),
  dueDate: date('due_date').notNull(),
  notes: text('notes').notNull(),
  state: text('state').notNull(),
  reversalOfId: text('reversal_of_id'),
  amount: decimal('amount').notNull(),
  createdAt: instant('created_at').notNull(),
  postedAt: instant('posted_at'),
  position: position(),
}, (t) => [
  primaryKey({ columns: [t.companyId, t.id] }),
  foreignKey({ columns: [t.companyId, t.categoryKey], foreignColumns: [expenseCategories.companyId, expenseCategories.nameKey] }),
  foreignKey({ columns: [t.companyId, t.reversalOfId], foreignColumns: [t.companyId, t.id] }),
  uniqueIndex('purchase_reversal_unique').on(t.companyId, t.reversalOfId),
  index('purchase_date_idx').on(t.companyId, t.purchaseDate),
  index('purchase_due_idx').on(t.companyId, t.dueDate),
  check('purchase_kind', sql`${t.kind} IN ('materials','expense')`),
  check('purchase_classification', sql`${t.classification} IN ('variable','fixed','investment')`),
  check('purchase_state', sql`${t.state} IN ('draft','posted')`),
  check('purchase_amount', sql`${t.amount} > 0`),
])

export const purchaseLines = pgTable('purchase_lines', {
  companyId: uuid('company_id').notNull(),
  purchaseId: text('purchase_id').notNull(),
  id: text('id').notNull(),
  materialId: text('material_id').notNull(),
  quantity: decimal('quantity').notNull(),
  unitCost: decimal('unit_cost').notNull(),
  position: position(),
}, (t) => [
  primaryKey({ columns: [t.companyId, t.purchaseId, t.id] }),
  foreignKey({ columns: [t.companyId, t.purchaseId], foreignColumns: [purchases.companyId, purchases.id] }),
  foreignKey({ columns: [t.companyId, t.materialId], foreignColumns: [materials.companyId, materials.id] }),
  index('purchase_line_material_idx').on(t.companyId, t.materialId),
  check('purchase_line_values', sql`${t.quantity} > 0 AND ${t.unitCost} > 0`),
])

export const materialMovements = pgTable('material_movements', {
  companyId: uuid('company_id').notNull(),
  id: text('id').notNull(),
  materialId: text('material_id').notNull(),
  type: text('type').notNull(),
  quantityDelta: decimal('quantity_delta').notNull(),
  valueDelta: decimal('value_delta').notNull(),
  unitCost: decimal('unit_cost').notNull(),
  occurredAt: date('occurred_at').notNull(),
  note: text('note').notNull(),
  sourceType: text('source_type').notNull(),
  sourceId: text('source_id').notNull(),
  sourcePurchaseId: text('source_purchase_id'),
  reversesMovementId: text('reverses_movement_id'),
  affectsBalance: boolean('affects_balance').notNull(),
  createdAt: instant('created_at').notNull(),
  position: position(),
}, (t) => [
  primaryKey({ columns: [t.companyId, t.id] }),
  foreignKey({ columns: [t.companyId, t.materialId], foreignColumns: [materials.companyId, materials.id] }),
  foreignKey({ columns: [t.companyId, t.sourcePurchaseId], foreignColumns: [purchases.companyId, purchases.id] }),
  foreignKey({ columns: [t.companyId, t.reversesMovementId], foreignColumns: [t.companyId, t.id] }),
  uniqueIndex('movement_reversal_unique').on(t.companyId, t.reversesMovementId),
  index('movement_material_order_idx').on(t.companyId, t.materialId, t.position),
  index('movement_date_idx').on(t.companyId, t.occurredAt),
  check('movement_source', sql`${t.sourceType} IN ('purchase','adjustment','migration')`),
  check('movement_unit_cost', sql`${t.unitCost} >= 0`),
])

export const payments = pgTable('payments', {
  companyId: uuid('company_id').notNull(),
  id: text('id').notNull(),
  purchaseId: text('purchase_id').notNull(),
  amount: decimal('amount').notNull(),
  date: date('date').notNull(),
  method: text('method').notNull(),
  note: text('note').notNull(),
  reversesPaymentId: text('reverses_payment_id'),
  createdAt: instant('created_at').notNull(),
  position: position(),
}, (t) => [
  primaryKey({ columns: [t.companyId, t.id] }),
  foreignKey({ columns: [t.companyId, t.purchaseId], foreignColumns: [purchases.companyId, purchases.id] }),
  foreignKey({ columns: [t.companyId, t.reversesPaymentId], foreignColumns: [t.companyId, t.id] }),
  uniqueIndex('payment_reversal_unique').on(t.companyId, t.reversesPaymentId),
  index('payment_purchase_idx').on(t.companyId, t.purchaseId, t.position),
  index('payment_date_idx').on(t.companyId, t.date),
  check('payment_nonzero', sql`${t.amount} <> 0`),
])

export const products = pgTable('products', {
  companyId: uuid('company_id').notNull().references(() => companies.id),
  id: text('id').notNull(),
  name: text('name').notNull(),
  sku: text('sku').notNull(),
  skuKey: text('sku_key').notNull(),
  categoryKey: text('category_key'),
  createdAt: instant('created_at').notNull(),
  position: position(),
}, (t) => [
  primaryKey({ columns: [t.companyId, t.id] }),
  uniqueIndex('product_sku_unique').on(t.companyId, t.skuKey),
  foreignKey({ columns: [t.companyId, t.categoryKey], foreignColumns: [productCategories.companyId, productCategories.nameKey] }),
])

export const quotes = pgTable('quotes', {
  companyId: uuid('company_id').notNull(),
  id: text('id').notNull(),
  productId: text('product_id').notNull(),
  version: integer('version').notNull(),
  createdAt: instant('created_at').notNull(),
  snapshotVersion: integer('snapshot_version').notNull().default(1),
  snapshot: jsonb('snapshot').$type<Quote>().notNull(),
}, (t) => [
  primaryKey({ columns: [t.companyId, t.id] }),
  foreignKey({ columns: [t.companyId, t.productId], foreignColumns: [products.companyId, products.id] }),
  uniqueIndex('quote_product_version_unique').on(t.companyId, t.productId, t.version),
  check('quote_version_positive', sql`${t.version} > 0`),
])

export const commandReceipts = pgTable('command_receipts', {
  companyId: uuid('company_id').notNull().references(() => companies.id),
  operationId: uuid('operation_id').notNull(),
  commandType: text('command_type').notNull(),
  payloadHash: text('payload_hash').notNull(),
  result: jsonb('result').$type<{ revision: number }>().notNull(),
  createdAt: instant('created_at').notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.companyId, t.operationId] })])
