export class DomainError extends Error {}

export type Unit = 'kg' | 'un' | 'ml'
export type MaterialKind = 'Filamento' | 'Acessório' | 'Embalagem' | 'Outro'
export type Material = {
  id: string
  name: string
  kind: MaterialKind
  unit: Unit
  minimum: number
  color: string | null
  createdAt: string
}
export type MaterialMovementType =
  'purchase' | 'adjustment_in' | 'adjustment_out' | 'opening_balance' | 'reversal' | 'legacy'
export type MaterialMovement = {
  id: string
  materialId: string
  type: MaterialMovementType
  quantityDelta: number
  valueDelta: number
  unitCost: number
  occurredAt: string
  note: string
  sourceType: 'purchase' | 'adjustment' | 'migration'
  sourceId: string
  reversesMovementId: string | null
  affectsBalance: boolean
  createdAt: string
}
export type PurchaseKind = 'materials' | 'expense'
export type ExpenseClassification = 'variable' | 'fixed' | 'investment'
export type PurchaseLine = {
  id: string
  materialId: string
  quantity: number
  unitCost: number
}
export type Purchase = {
  id: string
  kind: PurchaseKind
  classification: ExpenseClassification
  category: string
  description: string
  purchaseDate: string
  dueDate: string
  notes: string
  state: 'draft' | 'posted'
  reversalOfId: string | null
  lines: PurchaseLine[]
  amount: number
  createdAt: string
  postedAt: string | null
}
export type Payment = {
  id: string
  purchaseId: string
  amount: number
  date: string
  method: string
  note: string
  reversesPaymentId: string | null
  createdAt: string
}
export type Channel = { id: string; name: string; fixedFee: number; percentFee: number }
export type Printer = {
  id: string
  name: string
  purchasePrice: number
  lifeHours: number
  usedHours: number
  maintenanceLifetime: number
  powerKw: number
}
export type Settings = {
  printers: Printer[]
  energyTariff: number
  channels: Channel[]
  productCategories: string[]
  expenseCategories: string[]
}
export type FilamentLine = { materialId: string; weightGrams: number }
export type SheetLine = { materialId: string; quantity: number }
export type Sheet = {
  printerId: string
  filaments: FilamentLine[]
  lines: SheetLine[]
  printHours: number
  labor: number
  batch: number | null
  channelId: string
  mode: 'cost' | 'sale'
  margin: number | null
  salePrice?: number | null
}
export type Quote = {
  id: string
  createdAt: string
  sheet: Sheet
  costs: CostBreakdown
  unitCost: number
  batchCost: number
  batchPrice: number
  unitPrice: number
  profit: number
  percentageFee?: number
  totalFees?: number
  effectiveMargin?: number | null
  sourceCosts: { materialId: string; unitCost: number }[]
  assumptions: {
    printerName: string
    channelName: string
    fixedFee: number
    percentFee: number
    printerHourlyCost: number
    energyHourlyCost: number
  }
}
export type Product = {
  id: string
  name: string
  sku: string
  category: string
  createdAt: string
  quotes: Quote[]
}
export type Database = {
  schemaVersion: 7
  materials: Material[]
  movements: MaterialMovement[]
  purchases: Purchase[]
  payments: Payment[]
  settings: Settings
  products: Product[]
}
export type CostBreakdown = {
  filament: number
  supplies: number
  energy: number
  printer: number
  labor: number
}

export const emptyDatabase = (): Database => ({
  schemaVersion: 7,
  materials: [],
  movements: [],
  purchases: [],
  payments: [],
  products: [],
  settings: {
    printers: [],
    energyTariff: 0,
    channels: [{ id: 'direct', name: 'Venda direta', fixedFee: 0, percentFee: 0 }],
    productCategories: [],
    expenseCategories: [],
  },
})

export const id = () => crypto.randomUUID()
export const today = () => new Date().toISOString().slice(0, 10)
export const money = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
export const number = (value: number, digits = 2) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits }).format(value)

export function materialBalance(materialId: string, movements: MaterialMovement[]) {
  let quantity = 0
  let value = 0
  for (const movement of movements.filter(
    (item) => item.materialId === materialId && item.affectsBalance,
  )) {
    quantity += movement.quantityDelta
    value += movement.valueDelta
  }
  if (Math.abs(quantity) < 1e-9) return { quantity: 0, value: 0, average: 0 }
  return { quantity, value, average: value / quantity }
}

export type PurchaseInput = {
  kind: PurchaseKind
  classification: ExpenseClassification
  category: string
  description: string
  purchaseDate: string
  dueDate: string
  notes?: string
  lines?: Omit<PurchaseLine, 'id'>[]
  amount?: number
}

const validPositive = (value: number) => Number.isFinite(value) && value > 0
const isoNow = () => new Date().toISOString()

export function purchaseTotal(purchase: Purchase) {
  return purchase.kind === 'materials'
    ? purchase.lines.reduce((sum, line) => sum + line.quantity * line.unitCost, 0)
    : purchase.amount
}

export function postedReversal(db: Database, purchaseId: string) {
  return db.purchases.find(
    (purchase) => purchase.state === 'posted' && purchase.reversalOfId === purchaseId,
  )
}

export function paymentIsReversed(db: Database, paymentId: string) {
  return db.payments.some((payment) => payment.reversesPaymentId === paymentId)
}

export function paidAmount(db: Database, purchaseId: string) {
  return db.payments
    .filter(
      (payment) =>
        payment.purchaseId === purchaseId &&
        !payment.reversesPaymentId &&
        !paymentIsReversed(db, payment.id),
    )
    .reduce((sum, payment) => sum + payment.amount, 0)
}

export function purchasePaymentStatus(db: Database, purchase: Purchase) {
  const paid = paidAmount(db, purchase.id)
  const total = purchaseTotal(purchase)
  if (paid <= 1e-9) return 'pending' as const
  if (paid + 1e-9 < total) return 'partial' as const
  return 'paid' as const
}

export function postPurchase(db: Database, input: PurchaseInput, now = isoNow()) {
  const description = input.description.trim()
  const requestedCategory = input.category.trim()
  const category = db.settings.expenseCategories.find(
    (item) => item.toLocaleLowerCase('pt-BR') === requestedCategory.toLocaleLowerCase('pt-BR'),
  )
  if (!description) throw new DomainError('Informe a descrição.')
  if (!category) throw new DomainError('Selecione uma categoria financeira cadastrada.')
  if (!input.purchaseDate || !input.dueDate)
    throw new DomainError('Informe as datas da compra e do vencimento.')
  const lines =
    input.kind === 'materials' ? (input.lines ?? []).map((line) => ({ ...line, id: id() })) : []
  if (input.kind === 'materials') {
    if (!lines.length) throw new DomainError('Adicione ao menos um material à compra.')
    for (const line of lines) {
      if (!db.materials.some((material) => material.id === line.materialId))
        throw new DomainError('Selecione materiais cadastrados.')
      if (!validPositive(line.quantity) || !validPositive(line.unitCost))
        throw new DomainError('Informe quantidades e custos positivos.')
    }
  } else if (!validPositive(input.amount ?? 0)) {
    throw new DomainError('Informe um valor positivo para a despesa.')
  }
  const purchase: Purchase = {
    id: id(),
    kind: input.kind,
    classification: input.classification,
    category,
    description,
    purchaseDate: input.purchaseDate,
    dueDate: input.dueDate,
    notes: input.notes?.trim() ?? '',
    state: 'posted',
    reversalOfId: null,
    lines,
    amount:
      input.kind === 'materials'
        ? lines.reduce((sum, line) => sum + line.quantity * line.unitCost, 0)
        : input.amount!,
    createdAt: now,
    postedAt: now,
  }
  const movements: MaterialMovement[] = lines.map((line) => ({
    id: id(),
    materialId: line.materialId,
    type: 'purchase',
    quantityDelta: line.quantity,
    valueDelta: line.quantity * line.unitCost,
    unitCost: line.unitCost,
    occurredAt: input.purchaseDate,
    note: description,
    sourceType: 'purchase',
    sourceId: purchase.id,
    reversesMovementId: null,
    affectsBalance: true,
    createdAt: now,
  }))
  return {
    ...db,
    purchases: [...db.purchases, purchase],
    movements: [...db.movements, ...movements],
  }
}

export type MaterialPurchaseInput = Omit<
  PurchaseInput,
  'kind' | 'lines' | 'amount' | 'description'
> & {
  quantity: number
  unitCost: number
  payment?: { date: string; method: string }
}

export function upsertMaterialWithPurchase(
  db: Database,
  material: Material,
  purchase?: MaterialPurchaseInput,
) {
  const materials = db.materials.some((item) => item.id === material.id)
    ? db.materials.map((item) => (item.id === material.id ? material : item))
    : [...db.materials, material]
  let next = { ...db, materials }
  if (!purchase) return next
  next = postPurchase(next, {
    kind: 'materials',
    classification: purchase.classification,
    category: purchase.category,
    description: `Compra de ${material.name}`,
    purchaseDate: purchase.purchaseDate,
    dueDate: purchase.dueDate,
    notes: purchase.notes,
    lines: [{ materialId: material.id, quantity: purchase.quantity, unitCost: purchase.unitCost }],
  })
  if (purchase.payment) {
    const posted = next.purchases.at(-1)!
    next = recordPayment(next, posted.id, {
      amount: purchaseTotal(posted),
      date: purchase.payment.date,
      method: purchase.payment.method,
    })
  }
  return next
}

export type AdjustmentInput = {
  materialId: string
  direction: 'in' | 'out'
  quantity: number
  date: string
  note: string
  unitCost?: number
}

export function postMaterialAdjustment(db: Database, input: AdjustmentInput, now = isoNow()) {
  const material = db.materials.find((item) => item.id === input.materialId)
  if (!material) throw new DomainError('Selecione um material.')
  if (!validPositive(input.quantity) || !input.date || !input.note.trim())
    throw new DomainError('Informe quantidade, data e justificativa válidas.')
  const balance = materialBalance(material.id, db.movements)
  if (input.direction === 'out' && input.quantity > balance.quantity + 1e-9)
    throw new DomainError('O ajuste deixaria o estoque negativo.')
  const unitCost =
    input.direction === 'out'
      ? balance.average
      : input.unitCost == null
        ? balance.average
        : input.unitCost
  if (!Number.isFinite(unitCost) || unitCost < 0)
    throw new DomainError('Informe um custo unitário válido.')
  const sign = input.direction === 'in' ? 1 : -1
  const movement: MaterialMovement = {
    id: id(),
    materialId: material.id,
    type: input.direction === 'in' ? 'adjustment_in' : 'adjustment_out',
    quantityDelta: sign * input.quantity,
    valueDelta: sign * input.quantity * unitCost,
    unitCost,
    occurredAt: input.date,
    note: input.note.trim(),
    sourceType: 'adjustment',
    sourceId: id(),
    reversesMovementId: null,
    affectsBalance: true,
    createdAt: now,
  }
  return { ...db, movements: [...db.movements, movement] }
}

export function reverseMaterialAdjustment(
  db: Database,
  movementId: string,
  date: string,
  note: string,
  now = isoNow(),
) {
  const original = db.movements.find((movement) => movement.id === movementId)
  if (!original || original.sourceType !== 'adjustment' || original.type === 'reversal' || !original.affectsBalance)
    throw new DomainError('Apenas ajustes confirmados podem ser estornados por esta ação.')
  if (db.movements.some((movement) => movement.reversesMovementId === original.id))
    throw new DomainError('Este ajuste já foi estornado.')
  if (!date || !note.trim()) throw new DomainError('Informe a data e o motivo do estorno.')
  if (original.quantityDelta > 0) {
    const balance = materialBalance(original.materialId, db.movements)
    if (balance.quantity + 1e-9 < original.quantityDelta)
      throw new DomainError('O estoque atual não permite estornar esta entrada.')
  }
  const reversal: MaterialMovement = {
    ...original,
    id: id(),
    type: 'reversal',
    quantityDelta: -original.quantityDelta,
    valueDelta: -original.valueDelta,
    occurredAt: date,
    note: note.trim(),
    sourceId: id(),
    reversesMovementId: original.id,
    createdAt: now,
  }
  return { ...db, movements: [...db.movements, reversal] }
}

export type PaymentInput = { amount: number; date: string; method: string; note?: string }

export function recordPayment(
  db: Database,
  purchaseId: string,
  input: PaymentInput,
  now = isoNow(),
) {
  const purchase = db.purchases.find((item) => item.id === purchaseId && item.state === 'posted')
  if (!purchase || purchase.reversalOfId || postedReversal(db, purchase.id))
    throw new DomainError('Selecione um lançamento ativo.')
  const remaining = purchaseTotal(purchase) - paidAmount(db, purchase.id)
  if (!validPositive(input.amount) || input.amount > remaining + 1e-9)
    throw new DomainError('O pagamento deve ser positivo e não pode exceder o saldo.')
  if (!input.date || !input.method.trim()) throw new DomainError('Informe data e forma de pagamento.')
  const payment: Payment = {
    id: id(),
    purchaseId,
    amount: input.amount,
    date: input.date,
    method: input.method.trim(),
    note: input.note?.trim() ?? '',
    reversesPaymentId: null,
    createdAt: now,
  }
  return { ...db, payments: [...db.payments, payment] }
}

export function reversePayment(
  db: Database,
  paymentId: string,
  input: Omit<PaymentInput, 'amount'>,
  now = isoNow(),
) {
  const original = db.payments.find(
    (payment) => payment.id === paymentId && !payment.reversesPaymentId,
  )
  if (!original) throw new DomainError('Pagamento não encontrado.')
  if (paymentIsReversed(db, original.id)) throw new DomainError('Este pagamento já foi estornado.')
  if (!input.date || !input.method.trim()) throw new DomainError('Informe data e forma do estorno.')
  const reversal: Payment = {
    id: id(),
    purchaseId: original.purchaseId,
    amount: -original.amount,
    date: input.date,
    method: input.method.trim(),
    note: input.note?.trim() ?? '',
    reversesPaymentId: original.id,
    createdAt: now,
  }
  return { ...db, payments: [...db.payments, reversal] }
}

export function reversePurchase(
  db: Database,
  purchaseId: string,
  date: string,
  note: string,
  now = isoNow(),
) {
  const original = db.purchases.find(
    (purchase) =>
      purchase.id === purchaseId && purchase.state === 'posted' && !purchase.reversalOfId,
  )
  if (!original) throw new DomainError('Lançamento não encontrado.')
  if (postedReversal(db, original.id)) throw new DomainError('Este lançamento já foi estornado.')
  if (paidAmount(db, original.id) > 1e-9)
    throw new DomainError('Estorne os pagamentos antes de estornar o lançamento.')
  if (!date || !note.trim()) throw new DomainError('Informe a data e o motivo do estorno.')
  const required = new Map<string, number>()
  for (const line of original.lines)
    required.set(line.materialId, (required.get(line.materialId) ?? 0) + line.quantity)
  for (const [materialId, quantity] of required) {
    if (materialBalance(materialId, db.movements).quantity + 1e-9 < quantity)
      throw new DomainError('O estoque atual não permite estornar esta compra.')
  }
  const reversal: Purchase = {
    ...original,
    id: id(),
    description: `Estorno: ${original.description}`,
    purchaseDate: date,
    dueDate: date,
    notes: note.trim(),
    reversalOfId: original.id,
    createdAt: now,
    postedAt: now,
  }
  const originalMovements = db.movements.filter(
    (movement) => movement.sourceType === 'purchase' && movement.sourceId === original.id,
  )
  const movements: MaterialMovement[] = originalMovements.map((movement) => ({
    ...movement,
    id: id(),
    type: 'reversal',
    quantityDelta: -movement.quantityDelta,
    valueDelta: -movement.valueDelta,
    occurredAt: date,
    note: note.trim(),
    sourceId: reversal.id,
    reversesMovementId: movement.id,
    createdAt: now,
  }))
  return {
    ...db,
    purchases: [...db.purchases, reversal],
    movements: [...db.movements, ...movements],
  }
}

export function cashPaidInPeriod(db: Database, from: string, to: string) {
  return db.payments
    .filter((payment) => payment.date >= from && payment.date <= to)
    .reduce((sum, payment) => sum + payment.amount, 0)
}

export function expensesInPeriod(db: Database, from: string, to: string) {
  return db.purchases
    .filter(
      (purchase) =>
        purchase.state === 'posted' &&
        purchase.kind === 'expense' &&
        purchase.classification !== 'investment' &&
        purchase.purchaseDate >= from &&
        purchase.purchaseDate <= to,
    )
    .reduce((sum, purchase) => sum + purchaseTotal(purchase) * (purchase.reversalOfId ? -1 : 1), 0)
}

export function priceQuote(sheet: Sheet, db: Database) {
  const batch = sheet.batch
  const margin = sheet.margin
  if (batch === null || !Number.isInteger(batch) || batch < 1)
    throw new DomainError('Informe um lote com pelo menos 1 unidade.')
  const manualPrice = sheet.salePrice != null
  if (!manualPrice && (margin === null || !Number.isFinite(margin) || margin < 0))
    throw new DomainError('Informe uma margem válida a partir de 0%.')
  if (!manualPrice && sheet.mode === 'sale' && margin! >= 100)
    throw new DomainError('A margem sobre venda deve ser menor que 100%.')
  if (manualPrice && (!Number.isFinite(sheet.salePrice) || sheet.salePrice! <= 0))
    throw new DomainError('Informe um preço de venda maior que zero.')
  if (sheet.printHours < 0 || sheet.labor < 0)
    throw new DomainError('Os custos e quantidades não podem ser negativos.')
  if (!sheet.filaments.length) throw new DomainError('Adicione ao menos um filamento à ficha técnica.')
  const printer = db.settings.printers.find((p) => p.id === sheet.printerId)
  if (!printer) throw new DomainError('Selecione uma impressora cadastrada.')
  if (
    printer.lifeHours <= 0 ||
    [printer.purchasePrice, printer.usedHours, printer.maintenanceLifetime, printer.powerKw].some(
      (value) => !Number.isFinite(value) || value < 0,
    )
  )
    throw new DomainError('Confira os valores da impressora.')
  const channel = db.settings.channels.find((c) => c.id === sheet.channelId)
  if (!channel) throw new DomainError('Selecione um canal de venda.')
  if (
    !Number.isFinite(channel.percentFee) ||
    !Number.isFinite(channel.fixedFee) ||
    channel.percentFee < 0 ||
    channel.percentFee >= 100 ||
    channel.fixedFee < 0
  )
    throw new DomainError('Verifique as taxas do canal.')
  const denominator =
    1 - channel.percentFee / 100 - (sheet.mode === 'sale' ? (margin ?? 0) / 100 : 0)
  if (!manualPrice && denominator <= 0)
    throw new DomainError('A soma da margem e da taxa percentual deve ser menor que 100%.')
  const sourceCosts = new Map<string, number>()
  const average = (materialId: string) => {
    const balance = materialBalance(materialId, db.movements)
    if (balance.quantity <= 0)
      throw new DomainError('Registre uma compra dos materiais usados antes de precificar.')
    const cost = balance.average
    sourceCosts.set(materialId, cost)
    return cost
  }
  const supplies = sheet.lines.reduce((sum, line) => {
    const material = db.materials.find((m) => m.id === line.materialId)
    if (!material || line.quantity < 0 || !Number.isFinite(line.quantity))
      throw new DomainError('Verifique os insumos da ficha técnica.')
    return sum + line.quantity * average(line.materialId)
  }, 0)
  const filamentCost = sheet.filaments.reduce((sum, line) => {
    const material = db.materials.find((item) => item.id === line.materialId)
    if (!material || material.unit !== 'kg' || material.kind !== 'Filamento')
      throw new DomainError('Selecione filamentos cadastrados em kg.')
    if (!Number.isFinite(line.weightGrams) || line.weightGrams <= 0)
      throw new DomainError('Informe um peso maior que zero para cada filamento.')
    return sum + (line.weightGrams / 1000) * average(material.id)
  }, 0)
  const costs: CostBreakdown = {
    filament: filamentCost,
    supplies,
    energy: printer.powerKw * sheet.printHours * db.settings.energyTariff,
    printer:
      sheet.printHours *
      ((printer.purchasePrice + printer.maintenanceLifetime) / printer.lifeHours),
    labor: sheet.labor,
  }
  if (Object.values(costs).some((v) => !Number.isFinite(v) || v < 0))
    throw new DomainError('Confira os valores nas configurações.')
  const unitCost = Object.values(costs).reduce((a, b) => a + b, 0)
  const batchCost = unitCost * batch
  const batchPrice = manualPrice
    ? sheet.salePrice! * batch
    : sheet.mode === 'sale'
      ? (batchCost + channel.fixedFee) / denominator
      : (batchCost * (1 + margin! / 100) + channel.fixedFee) / denominator
  const unitPrice = batchPrice / batch
  const profit = batchPrice * (1 - channel.percentFee / 100) - channel.fixedFee - batchCost
  const percentageFee = (batchPrice * channel.percentFee) / 100
  const totalFees = percentageFee + channel.fixedFee
  const effectiveMargin = manualPrice
    ? sheet.mode === 'sale'
      ? (profit / batchPrice) * 100
      : batchCost > 0
        ? (profit / batchCost) * 100
        : null
    : margin
  if (![batchPrice, unitPrice, profit, totalFees].every(Number.isFinite))
    throw new DomainError('Os valores informados excedem o limite de cálculo.')
  const assumptions = {
    printerName: printer.name,
    channelName: channel.name,
    fixedFee: channel.fixedFee,
    percentFee: channel.percentFee,
    printerHourlyCost: (printer.purchasePrice + printer.maintenanceLifetime) / printer.lifeHours,
    energyHourlyCost: printer.powerKw * db.settings.energyTariff,
  }
  return {
    costs,
    unitCost,
    batchCost,
    batchPrice,
    unitPrice,
    profit,
    percentageFee,
    totalFees,
    effectiveMargin,
    sourceCosts: [...sourceCosts].map(([materialId, unitCost]) => ({ materialId, unitCost })),
    assumptions,
  }
}
