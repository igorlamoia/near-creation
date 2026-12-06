import { z } from 'zod'

const finite = z.number().finite()
const nonnegative = finite.nonnegative()
const positive = finite.positive()
const date = z.iso.date()
const name = z.string().trim().min(1)
const identifier = z.string().min(1)

const payment = z.object({ amount: positive, date, method: name, note: z.string().optional() })
const purchase = z.object({
  kind: z.enum(['materials', 'expense']),
  classification: z.enum(['variable', 'fixed', 'investment']),
  category: name,
  description: name,
  purchaseDate: date,
  dueDate: date,
  notes: z.string().optional(),
  lines: z.array(z.object({ materialId: identifier, quantity: positive, unitCost: positive })).optional(),
  amount: positive.optional(),
})
const printer = z.object({
  id: identifier,
  name,
  purchasePrice: nonnegative,
  lifeHours: positive,
  usedHours: nonnegative,
  maintenanceLifetime: nonnegative,
  powerKw: nonnegative,
})
const channel = z.object({ id: identifier, name, fixedFee: nonnegative, percentFee: nonnegative.lt(100) })
const material = z.object({
  id: identifier,
  name,
  kind: z.enum(['Filamento', 'Acessório', 'Embalagem', 'Outro']),
  unit: z.enum(['kg', 'un', 'ml']),
  minimum: nonnegative,
  color: z.string().nullable(),
  createdAt: z.iso.datetime(),
})
const sheet = z.object({
  printerId: identifier,
  filaments: z.array(z.object({ materialId: identifier, weightGrams: positive })).min(1),
  lines: z.array(z.object({ materialId: identifier, quantity: nonnegative })),
  printHours: nonnegative,
  labor: nonnegative,
  batch: z.number().int().positive(),
  channelId: identifier,
  mode: z.enum(['cost', 'sale']),
  margin: finite.nullable(),
  salePrice: positive.nullable().optional(),
})

export const commandSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('upsertMaterial'), material, purchase: z.object({ classification: purchase.shape.classification, category: name, purchaseDate: date, dueDate: date, notes: z.string().optional(), quantity: positive, unitCost: positive, payment: z.object({ date, method: name }).optional() }).optional() }),
  z.object({ type: z.literal('postAdjustment'), input: z.object({ materialId: identifier, direction: z.enum(['in', 'out']), quantity: positive, date, note: name, unitCost: nonnegative.optional() }) }),
  z.object({ type: z.literal('reverseAdjustment'), movementId: identifier, date, note: name }),
  z.object({ type: z.literal('postPurchase'), input: purchase, payment: z.object({ date, method: name }).optional() }),
  z.object({ type: z.literal('recordPayment'), purchaseId: identifier, input: payment }),
  z.object({ type: z.literal('reversePayment'), paymentId: identifier, input: z.object({ date, method: name, note: z.string().optional() }) }),
  z.object({ type: z.literal('reversePurchase'), purchaseId: identifier, date, note: name }),
  z.object({ type: z.literal('savePrinter'), printer }),
  z.object({ type: z.literal('saveEnergy'), energy: nonnegative }),
  z.object({ type: z.literal('saveChannel'), channel }),
  z.object({ type: z.literal('deleteChannel'), channelId: identifier }),
  z.object({ type: z.literal('createCategory'), kind: z.enum(['product', 'expense']), name }),
  z.object({ type: z.literal('deleteCategory'), kind: z.enum(['product', 'expense']), name }),
  z.object({ type: z.literal('saveProduct'), productId: z.string().optional(), name, sku: name, category: z.string(), sheet }),
])

export const commandEnvelopeSchema = z.object({
  operationId: z.uuid(),
  expectedRevision: z.number().int().nonnegative(),
  command: commandSchema,
})

export type Command = z.infer<typeof commandSchema>
export type CommandEnvelope = z.infer<typeof commandEnvelopeSchema>
