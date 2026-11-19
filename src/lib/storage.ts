import {
  type Database,
  type Material,
  type MaterialMovement,
  type Product,
  emptyDatabase,
  id,
} from './domain'

export interface DataRepository {
  load(): Promise<Database>
  save(database: Database): Promise<void>
}

const KEY = 'near-creation-3d:v7'
const V6_KEY = 'near-creation-3d:v6'
const V5_KEY = 'near-creation-3d:v5'
const V4_KEY = 'near-creation-3d:v4'
const V3_KEY = 'near-creation-3d:v3'
const V2_KEY = 'near-creation-3d:v2'
const V1_KEY = 'near-creation-3d:v1'

type LegacyMovement = {
  id: string
  materialId: string
  type: 'purchase' | 'adjustment'
  quantity: number
  unitCost: number
  date: string
  note: string
  createdAt: string
}
type LegacyBaseline = { quantity: number; unitCost: number; includedMovementIds: string[] }
type LegacyMaterial = Material & { stockBaseline?: LegacyBaseline | null }
type LegacyAppSettings = Omit<Database['settings'], 'productCategories' | 'expenseCategories'>
type LegacyDatabase = {
  schemaVersion: 1 | 2 | 3 | 4 | 5
  materials: LegacyMaterial[]
  movements: LegacyMovement[]
  settings: LegacyAppSettings
  products: Product[]
}
type LegacySettings = {
  printerName: string
  printerPrice: number
  lifeHours: number
  usedHours: number
  maintenanceLifetime: number
  powerKw: number
  energyTariff: number
  channels: LegacyAppSettings['channels']
}
type Version6Database = Omit<Database, 'schemaVersion' | 'settings'> & {
  schemaVersion: 6
  settings: LegacyAppSettings
}

function isDatabaseLike(data: unknown, version: number): data is Record<string, unknown> {
  return (
    !!data &&
    typeof data === 'object' &&
    'schemaVersion' in data &&
    data.schemaVersion === version &&
    'materials' in data &&
    Array.isArray(data.materials) &&
    'movements' in data &&
    Array.isArray(data.movements) &&
    'products' in data &&
    Array.isArray(data.products) &&
    'settings' in data &&
    !!data.settings &&
    typeof data.settings === 'object'
  )
}

function toV5(data: Record<string, unknown>, preserveColor: boolean): LegacyDatabase {
  return {
    ...(data as unknown as LegacyDatabase),
    schemaVersion: 5,
    materials: (data.materials as LegacyMaterial[]).map((material) => ({
      ...material,
      color: preserveColor ? (material.color ?? null) : null,
      stockBaseline: material.stockBaseline ?? null,
    })),
  }
}

function migrateSingleFilament(data: Record<string, unknown>): LegacyDatabase {
  const products = (data.products as Product[]).map((product) => ({
    ...product,
    quotes: product.quotes.map((quote) => {
      const { filamentId, weightGrams, ...sheet } = quote.sheet as typeof quote.sheet & {
        filamentId: string
        weightGrams: number
      }
      return { ...quote, sheet: { ...sheet, filaments: [{ materialId: filamentId, weightGrams }] } }
    }),
  }))
  return toV5({ ...data, products }, true)
}

function migrateV1(data: Record<string, unknown>): LegacyDatabase {
  const settings = data.settings as LegacySettings
  if (!Array.isArray(settings.channels) || typeof settings.printerName !== 'string')
    throw new Error('Dados antigos incompletos.')
  const printer = {
    id: 'legacy-printer',
    name: settings.printerName || 'Bambu Lab A1',
    purchasePrice: settings.printerPrice,
    lifeHours: settings.lifeHours,
    usedHours: settings.usedHours,
    maintenanceLifetime: settings.maintenanceLifetime,
    powerKw: settings.powerKw,
  }
  const products = (data.products as Product[]).map((product) => ({
    ...product,
    quotes: product.quotes.map((quote) => ({
      ...quote,
      sheet: { ...quote.sheet, printerId: printer.id },
      assumptions: { ...quote.assumptions, printerName: printer.name },
    })),
  }))
  return migrateSingleFilament({
    ...data,
    products,
    settings: {
      printers: [printer],
      energyTariff: settings.energyTariff,
      channels: settings.channels,
    },
  })
}

function migrateV5(data: LegacyDatabase): Version6Database {
  const materials = data.materials.map(({ stockBaseline: _stockBaseline, ...material }) => material)
  const movements: MaterialMovement[] = []
  for (const material of data.materials) {
    const baseline = material.stockBaseline ?? null
    const included = new Set(baseline?.includedMovementIds ?? [])
    let quantity = baseline?.quantity ?? 0
    let value = baseline ? baseline.quantity * baseline.unitCost : 0
    if (baseline) {
      for (const movement of data.movements.filter(
        (item) => item.materialId === material.id && included.has(item.id),
      )) {
        movements.push({
          id: movement.id,
          materialId: material.id,
          type: 'legacy',
          quantityDelta: movement.quantity,
          valueDelta: movement.quantity * movement.unitCost,
          unitCost: movement.unitCost,
          occurredAt: movement.date,
          note: movement.note,
          sourceType: 'migration',
          sourceId: movement.id,
          reversesMovementId: null,
          affectsBalance: false,
          createdAt: movement.createdAt,
        })
      }
      if (baseline.quantity !== 0 || baseline.unitCost !== 0) {
        movements.push({
          id: id(),
          materialId: material.id,
          type: 'opening_balance',
          quantityDelta: baseline.quantity,
          valueDelta: baseline.quantity * baseline.unitCost,
          unitCost: baseline.unitCost,
          occurredAt: material.createdAt.slice(0, 10) || '1970-01-01',
          note: 'Saldo inicial migrado da versão anterior.',
          sourceType: 'migration',
          sourceId: `baseline:${material.id}`,
          reversesMovementId: null,
          affectsBalance: true,
          createdAt: material.createdAt,
        })
      }
    }
    for (const movement of data.movements.filter(
      (item) => item.materialId === material.id && !included.has(item.id),
    )) {
      const cost =
        movement.quantity < 0
          ? quantity > 0
            ? value / quantity
            : movement.unitCost
          : movement.unitCost
      const valueDelta = movement.quantity * cost
      movements.push({
        id: movement.id,
        materialId: material.id,
        type: movement.type === 'purchase' ? 'purchase' : 'legacy',
        quantityDelta: movement.quantity,
        valueDelta,
        unitCost: cost,
        occurredAt: movement.date,
        note: movement.note,
        sourceType: 'migration',
        sourceId: movement.id,
        reversesMovementId: null,
        affectsBalance: true,
        createdAt: movement.createdAt,
      })
      quantity += movement.quantity
      value += valueDelta
    }
  }
  return {
    schemaVersion: 6,
    materials,
    movements,
    purchases: [],
    payments: [],
    settings: data.settings,
    products: data.products,
  }
}

function distinctCategories(values: string[]) {
  const categories: string[] = []
  for (const value of values) {
    const name = value.trim()
    if (
      !name ||
      name.toLocaleLowerCase('pt-BR') === 'sem categoria' ||
      categories.some(
        (category) => category.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'),
      )
    )
      continue
    categories.push(name)
  }
  return categories.sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

function migrateV6(data: Version6Database): Database {
  return {
    ...data,
    schemaVersion: 7,
    settings: {
      ...data.settings,
      productCategories: distinctCategories(data.products.map((product) => product.category)),
      expenseCategories: distinctCategories(data.purchases.map((purchase) => purchase.category)),
    },
  }
}

export class LocalStorageRepository implements DataRepository {
  async load(): Promise<Database> {
    const keys = [KEY, V6_KEY, V5_KEY, V4_KEY, V3_KEY, V2_KEY, V1_KEY]
    const found = keys
      .map((key) => [key, window.localStorage.getItem(key)] as const)
      .find(([, value]) => value)
    if (!found) return emptyDatabase()
    const [key, serialized] = found
    try {
      const data: unknown = JSON.parse(serialized!)
      if (key === KEY) {
        const record = data as Record<string, unknown>
        if (
          !isDatabaseLike(data, 7) ||
          !Array.isArray(record.purchases) ||
          !Array.isArray(record.payments) ||
          !Array.isArray((record.settings as Record<string, unknown>).printers) ||
          !Array.isArray((record.settings as Record<string, unknown>).productCategories) ||
          !Array.isArray((record.settings as Record<string, unknown>).expenseCategories)
        )
          throw new Error()
        return data as Database
      }
      const version = Number(key.at(-1))
      if (!isDatabaseLike(data, version)) throw new Error()
      if (version === 6) return migrateV6(data as unknown as Version6Database)
      if (version === 5) return migrateV6(migrateV5(data as unknown as LegacyDatabase))
      if (version === 4) return migrateV6(migrateV5(toV5(data, true)))
      if (version === 3) return migrateV6(migrateV5(toV5(data, false)))
      if (version === 2) return migrateV6(migrateV5(migrateSingleFilament(data)))
      return migrateV6(migrateV5(migrateV1(data)))
    } catch {
      throw new Error('Os dados salvos não puderam ser lidos. Nenhuma informação foi substituída.')
    }
  }

  async save(database: Database): Promise<void> {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(database))
    } catch {
      throw new Error(
        'Não foi possível salvar neste navegador. Verifique o espaço disponível e as permissões de armazenamento.',
      )
    }
  }
}
