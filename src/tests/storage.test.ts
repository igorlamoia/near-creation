import { afterEach, describe, expect, it } from 'vitest'
import { emptyDatabase, materialBalance } from '../lib/domain'
import { LocalStorageRepository } from '../lib/storage'

const values = new Map<string, string>()
Object.defineProperty(globalThis, 'window', {
  value: {
    localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  },
  configurable: true,
})
afterEach(() => values.clear())

describe('LocalStorageRepository', () => {
  it('salva e recupera o schema 7', async () => {
    const repository = new LocalStorageRepository()
    const database = emptyDatabase()
    await repository.save(database)
    expect(await repository.load()).toEqual(database)
    expect(values.has('near-creation-3d:v7')).toBe(true)
  })

  it('preserva dados inválidos e informa erro de leitura', async () => {
    values.set('near-creation-3d:v7', '{invalid')
    await expect(new LocalStorageRepository().load()).rejects.toThrow(
      'Nenhuma informação foi substituída',
    )
    expect(values.get('near-creation-3d:v7')).toBe('{invalid')
  })

  it('migra movimentos do schema 5 sem criar obrigações retroativas', async () => {
    const legacy = {
      schemaVersion: 5,
      materials: [
        {
          id: 'pla',
          name: 'PLA',
          kind: 'Filamento',
          unit: 'kg',
          minimum: 0,
          color: null,
          stockBaseline: null,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      movements: [
        {
          id: 'buy',
          materialId: 'pla',
          type: 'purchase',
          quantity: 2,
          unitCost: 100,
          date: '2026-01-01',
          note: '',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      products: [],
      settings: emptyDatabase().settings,
    }
    values.set('near-creation-3d:v5', JSON.stringify(legacy))
    const migrated = await new LocalStorageRepository().load()
    expect(migrated.schemaVersion).toBe(7)
    expect(materialBalance('pla', migrated.movements)).toEqual({
      quantity: 2,
      value: 200,
      average: 100,
    })
    expect(migrated.purchases).toEqual([])
    expect(migrated.payments).toEqual([])
    expect(values.has('near-creation-3d:v5')).toBe(true)
  })

  it('preserva saldo e custo de um baseline do schema 5', async () => {
    const legacy = {
      schemaVersion: 5,
      materials: [
        {
          id: 'pla',
          name: 'PLA',
          kind: 'Filamento',
          unit: 'kg',
          minimum: 0,
          color: null,
          stockBaseline: { quantity: 5, unitCost: 80, includedMovementIds: ['old'] },
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      movements: [
        {
          id: 'old',
          materialId: 'pla',
          type: 'purchase',
          quantity: 1,
          unitCost: 100,
          date: '2026-01-01',
          note: '',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'new',
          materialId: 'pla',
          type: 'purchase',
          quantity: 2,
          unitCost: 120,
          date: '2026-01-02',
          note: '',
          createdAt: '2026-01-02T00:00:00.000Z',
        },
      ],
      products: [],
      settings: emptyDatabase().settings,
    }
    values.set('near-creation-3d:v5', JSON.stringify(legacy))
    const migrated = await new LocalStorageRepository().load()
    expect(materialBalance('pla', migrated.movements)).toEqual({
      quantity: 7,
      value: 640,
      average: 640 / 7,
    })
    expect(migrated.movements.find((movement) => movement.id === 'old')?.affectsBalance).toBe(false)
  })

  it('cria os dois catálogos de categorias ao migrar o schema 6', async () => {
    const current = emptyDatabase()
    const {
      productCategories: _productCategories,
      expenseCategories: _expenseCategories,
      ...settings
    } = current.settings
    const legacy = {
      ...current,
      schemaVersion: 6,
      settings,
      products: [
        {
          id: 'product',
          name: 'Chaveiro',
          sku: 'CH-1',
          category: 'Chaveiros',
          createdAt: '',
          quotes: [],
        },
      ],
      purchases: [
        {
          id: 'purchase',
          kind: 'expense',
          classification: 'fixed',
          category: 'Internet',
          description: 'Plano mensal',
          purchaseDate: '2026-01-01',
          dueDate: '2026-01-10',
          notes: '',
          state: 'posted',
          reversalOfId: null,
          lines: [],
          amount: 100,
          createdAt: '',
          postedAt: '',
        },
      ],
    }
    values.set('near-creation-3d:v6', JSON.stringify(legacy))
    const migrated = await new LocalStorageRepository().load()
    expect(migrated.settings.productCategories).toEqual(['Chaveiros'])
    expect(migrated.settings.expenseCategories).toEqual(['Internet'])
  })
})
