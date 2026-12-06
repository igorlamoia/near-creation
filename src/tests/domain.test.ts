import { describe, expect, it } from 'vitest'
import {
  emptyDatabase,
  materialBalance,
  paidAmount,
  postMaterialAdjustment,
  postPurchase,
  upsertMaterialWithPurchase,
  priceQuote,
  purchasePaymentStatus,
  recordPayment,
  reverseMaterialAdjustment,
  reversePayment,
  reversePurchase,
  cashPaidInPeriod,
  expensesInPeriod,
  type Database,
  type MaterialMovement,
} from '../lib/domain'

const movement = (quantity: number, unitCost: number): MaterialMovement => ({
  id: `${quantity}-${unitCost}`,
  materialId: 'pla',
  type: 'purchase',
  quantityDelta: quantity,
  valueDelta: quantity * unitCost,
  unitCost,
  occurredAt: '2026-01-01',
  note: '',
  sourceType: 'migration',
  sourceId: `${quantity}-${unitCost}`,
  reversesMovementId: null,
  affectsBalance: true,
  createdAt: '2026-01-01T10:00:00.000Z',
})

const database = () => {
  const db = emptyDatabase()
  db.materials.push({
    id: 'pla',
    name: 'PLA',
    kind: 'Filamento',
    unit: 'kg',
    minimum: 0,
    color: null,
    createdAt: '',
  })
  db.settings.expenseCategories = ['Filamentos', 'Internet']
  return db
}

describe('ledger de materiais', () => {
  it('calcula quantidade, valor e custo médio pelas variações congeladas', () => {
    const movements = [movement(1, 100), movement(1, 120), movement(-0.5, 110)]
    expect(materialBalance('pla', movements)).toEqual({ quantity: 1.5, value: 165, average: 110 })
  })

  it('ignora o histórico legado sem efeito contábil', () => {
    expect(materialBalance('pla', [{ ...movement(10, 100), affectsBalance: false }])).toEqual({
      quantity: 0,
      value: 0,
      average: 0,
    })
  })

  it('congela o custo médio da saída e estorna o mesmo valor', () => {
    let db = postPurchase(database(), {
      kind: 'materials',
      classification: 'variable',
      category: 'Filamentos',
      description: 'PLA',
      purchaseDate: '2026-01-01',
      dueDate: '2026-01-01',
      lines: [{ materialId: 'pla', quantity: 2, unitCost: 100 }],
    })
    db = postMaterialAdjustment(db, {
      materialId: 'pla',
      direction: 'out',
      quantity: 0.5,
      date: '2026-01-02',
      note: 'Perda',
    })
    const adjustment = db.movements.at(-1)!
    expect(adjustment.valueDelta).toBe(-50)
    db = reverseMaterialAdjustment(db, adjustment.id, '2026-01-03', 'Contagem corrigida')
    expect(db.movements.at(-1)?.valueDelta).toBe(50)
    expect(materialBalance('pla', db.movements)).toEqual({ quantity: 2, value: 200, average: 100 })
    expect(() => reverseMaterialAdjustment(db, db.movements.at(-1)!.id, '2026-01-04', 'Outra correção')).toThrow('Apenas ajustes confirmados')
  })
})

describe('compras e pagamentos', () => {
  it('cadastra material e primeira compra paga em uma única atualização', () => {
    const initial = emptyDatabase()
    initial.settings.expenseCategories = ['Filamentos']
    const material = {
      id: 'pla',
      name: 'PLA',
      kind: 'Filamento' as const,
      unit: 'kg' as const,
      minimum: 0,
      color: null,
      createdAt: '2026-01-01T00:00:00.000Z',
    }
    const next = upsertMaterialWithPurchase(initial, material, {
      classification: 'variable',
      category: 'Filamentos',
      purchaseDate: '2026-01-01',
      dueDate: '2026-01-01',
      quantity: 2,
      unitCost: 100,
      payment: { date: '2026-01-01', method: 'Pix' },
    })
    expect(initial.materials).toHaveLength(0)
    expect(initial.purchases).toHaveLength(0)
    expect(next.materials).toEqual([material])
    expect(materialBalance(material.id, next.movements)).toEqual({
      quantity: 2,
      value: 200,
      average: 100,
    })
    expect(purchasePaymentStatus(next, next.purchases[0])).toBe('paid')
  })

  it('permite cadastrar material sem compra', () => {
    const initial = emptyDatabase()
    const material = {
      id: 'pla',
      name: 'PLA',
      kind: 'Filamento' as const,
      unit: 'kg' as const,
      minimum: 0,
      color: null,
      createdAt: '2026-01-01T00:00:00.000Z',
    }
    const next = upsertMaterialWithPurchase(initial, material)
    expect(next.materials).toEqual([material])
    expect(next.purchases).toEqual([])
    expect(next.movements).toEqual([])
  })

  it('registra compra posterior sem duplicar material e não salva parcialmente se a compra falhar', () => {
    const initial = database()
    const material = initial.materials[0]
    const purchase = {
      classification: 'variable' as const,
      category: 'Filamentos',
      purchaseDate: '2026-01-01',
      dueDate: '2026-01-10',
      quantity: 1,
      unitCost: 80,
    }
    const next = upsertMaterialWithPurchase(initial, material, purchase)
    expect(next.materials).toHaveLength(1)
    expect(next.purchases).toHaveLength(1)
    expect(materialBalance(material.id, next.movements).value).toBe(80)
    expect(() =>
      upsertMaterialWithPurchase(
        initial,
        { ...material, name: 'Alterado' },
        { ...purchase, quantity: 0 },
      ),
    ).toThrow()
    expect(initial.materials[0].name).toBe('PLA')
    expect(initial.purchases).toHaveLength(0)
  })

  it('mantém despesa avulsa sem material e sem movimento de estoque', () => {
    const initial = emptyDatabase()
    initial.settings.expenseCategories = ['Internet']
    const db = postPurchase(initial, {
      kind: 'expense',
      classification: 'fixed',
      category: 'Internet',
      description: 'Internet',
      purchaseDate: '2026-01-01',
      dueDate: '2026-01-10',
      amount: 50,
      lines: [{ materialId: 'pla', quantity: 2, unitCost: 100 }],
    })
    expect(db.purchases[0].lines).toEqual([])
    expect(db.movements).toEqual([])
    expect(expensesInPeriod(db, '2026-01-01', '2026-01-31')).toBe(50)
  })

  it('aceita somente categorias financeiras cadastradas', () => {
    expect(() =>
      postPurchase(database(), {
        kind: 'expense',
        classification: 'fixed',
        category: 'Categoria inexistente',
        description: 'Teste',
        purchaseDate: '2026-01-01',
        dueDate: '2026-01-01',
        amount: 10,
      }),
    ).toThrow('categoria financeira cadastrada')
  })

  it('confirma compra como estoque e obrigação pendente', () => {
    const db = postPurchase(database(), {
      kind: 'materials',
      classification: 'variable',
      category: 'Filamentos',
      description: 'Filamento',
      purchaseDate: '2026-01-01',
      dueDate: '2026-01-10',
      lines: [{ materialId: 'pla', quantity: 2, unitCost: 100 }],
    })
    expect(materialBalance('pla', db.movements)).toEqual({ quantity: 2, value: 200, average: 100 })
    expect(purchasePaymentStatus(db, db.purchases[0])).toBe('pending')
  })

  it('deriva pagamentos parciais, totais e estornados', () => {
    let db = postPurchase(database(), {
      kind: 'expense',
      classification: 'fixed',
      category: 'Internet',
      description: 'Internet',
      purchaseDate: '2026-01-01',
      dueDate: '2026-01-10',
      amount: 100,
    })
    const purchase = db.purchases[0]
    db = recordPayment(db, purchase.id, { amount: 40, date: '2026-01-02', method: 'Pix' })
    expect(purchasePaymentStatus(db, purchase)).toBe('partial')
    db = recordPayment(db, purchase.id, { amount: 60, date: '2026-01-03', method: 'Pix' })
    expect(purchasePaymentStatus(db, purchase)).toBe('paid')
    db = reversePayment(db, db.payments[0].id, { date: '2026-01-04', method: 'Pix' })
    expect(paidAmount(db, purchase.id)).toBe(60)
    expect(purchasePaymentStatus(db, purchase)).toBe('partial')
  })

  it('exige estornar pagamentos e possuir estoque antes de estornar a compra', () => {
    let db = postPurchase(database(), {
      kind: 'materials',
      classification: 'variable',
      category: 'Filamentos',
      description: 'PLA',
      purchaseDate: '2026-01-01',
      dueDate: '2026-01-01',
      lines: [{ materialId: 'pla', quantity: 2, unitCost: 100 }],
    })
    const purchaseId = db.purchases[0].id
    db = recordPayment(db, purchaseId, { amount: 200, date: '2026-01-01', method: 'Pix' })
    expect(() => reversePurchase(db, purchaseId, '2026-01-02', 'Erro')).toThrow('pagamentos')
    db = reversePayment(db, db.payments[0].id, { date: '2026-01-02', method: 'Pix' })
    db = reversePurchase(db, purchaseId, '2026-01-03', 'Erro')
    expect(materialBalance('pla', db.movements)).toEqual({ quantity: 0, value: 0, average: 0 })
  })

  it('soma linhas repetidas do material ao validar um estorno de compra', () => {
    let db = postPurchase(database(), {
      kind: 'materials', classification: 'variable', category: 'Filamentos', description: 'PLA',
      purchaseDate: '2026-01-01', dueDate: '2026-01-01',
      lines: [{ materialId: 'pla', quantity: 1, unitCost: 100 }, { materialId: 'pla', quantity: 1, unitCost: 100 }],
    })
    db = postMaterialAdjustment(db, { materialId: 'pla', direction: 'out', quantity: 1, date: '2026-01-02', note: 'Uso' })
    expect(() => reversePurchase(db, db.purchases[0].id, '2026-01-03', 'Erro')).toThrow('estoque atual')
  })

  it('separa caixa, despesa por competência e compra de estoque', () => {
    let db = postPurchase(database(), {
      kind: 'materials',
      classification: 'variable',
      category: 'Filamentos',
      description: 'PLA',
      purchaseDate: '2026-01-01',
      dueDate: '2026-01-01',
      lines: [{ materialId: 'pla', quantity: 1, unitCost: 100 }],
    })
    db = recordPayment(db, db.purchases[0].id, { amount: 100, date: '2026-02-01', method: 'Pix' })
    db = postPurchase(db, {
      kind: 'expense',
      classification: 'fixed',
      category: 'Internet',
      description: 'Internet',
      purchaseDate: '2026-01-15',
      dueDate: '2026-02-10',
      amount: 50,
    })
    expect(expensesInPeriod(db, '2026-01-01', '2026-01-31')).toBe(50)
    expect(cashPaidInPeriod(db, '2026-01-01', '2026-01-31')).toBe(0)
    expect(cashPaidInPeriod(db, '2026-02-01', '2026-02-28')).toBe(100)
    expect(materialBalance('pla', db.movements).value).toBe(100)
  })
})

function pricingDatabase(): Database {
  const db = database()
  db.movements.push(movement(1, 100))
  db.settings.printers.push({
    id: 'a1',
    name: 'Bambu Lab A1',
    purchasePrice: 3000,
    lifeHours: 3000,
    usedHours: 0,
    maintenanceLifetime: 300,
    powerKw: 0.1,
  })
  db.settings.energyTariff = 1
  db.settings.channels.push({ id: 'market', name: 'Market', fixedFee: 5, percentFee: 10 })
  return db
}

describe('precificação', () => {
  const sheet = {
    printerId: 'a1',
    filaments: [{ materialId: 'pla', weightGrams: 100 }],
    lines: [],
    printHours: 1,
    labor: 0,
    batch: 2,
    channelId: 'market',
    mode: 'sale' as const,
    margin: 30,
  }

  it('combina material, energia, impressora, taxa e margem sobre venda', () => {
    const quote = priceQuote(sheet, pricingDatabase())
    expect(quote.unitCost).toBeCloseTo(11.2)
    expect(quote.batchPrice).toBeCloseTo((22.4 + 5) / 0.6)
    expect(quote.profit).toBeCloseTo(quote.batchPrice * 0.3)
  })

  it('distingue acréscimo sobre custo de margem sobre venda', () => {
    const db = pricingDatabase()
    expect(priceQuote({ ...sheet, mode: 'cost', margin: 150 }, db).batchPrice).toBeCloseTo(
      (22.4 * 2.5 + 5) / 0.9,
    )
    expect(() => priceQuote({ ...sheet, margin: 100 }, db)).toThrow('menor que 100%')
  })

  it('preserva preço manual e calcula a margem líquida', () => {
    const quote = priceQuote({ ...sheet, salePrice: 30 }, pricingDatabase())
    expect(quote.unitPrice).toBe(30)
    expect(quote.profit).toBeCloseTo(26.6)
  })

  it('discrimina taxa percentual e aplica a taxa fixa uma vez no lote', () => {
    const quote = priceQuote(sheet, pricingDatabase())
    expect(quote.percentageFee).toBeCloseTo(quote.batchPrice * 0.1)
    expect(quote.totalFees).toBeCloseTo(quote.percentageFee + 5)
    expect(quote.batchPrice - quote.totalFees - quote.batchCost).toBeCloseTo(quote.profit)
  })

  it('representa prejuízo sem trocar o preço manual', () => {
    const quote = priceQuote({ ...sheet, salePrice: 5 }, pricingDatabase())
    expect(quote.unitPrice).toBe(5)
    expect(quote.profit).toBeLessThan(0)
    expect(quote.effectiveMargin).toBeLessThan(0)
  })

  it('rejeita preços, margens e divisores inválidos', () => {
    const db = pricingDatabase()
    expect(() => priceQuote({ ...sheet, salePrice: 0 }, db)).toThrow('preço de venda')
    expect(() => priceQuote({ ...sheet, margin: -1 }, db)).toThrow('margem válida')
    expect(() => priceQuote({ ...sheet, margin: 90 }, db)).toThrow()
  })

  it('exige custo de aquisição do material', () => {
    const db = pricingDatabase()
    db.movements = []
    expect(() => priceQuote(sheet, db)).toThrow('Registre uma compra')
  })

  it('exige lote, margem, impressora e filamento válidos', () => {
    const db = pricingDatabase()
    expect(() => priceQuote({ ...sheet, batch: null }, db)).toThrow('Informe um lote')
    expect(() => priceQuote({ ...sheet, margin: null }, db)).toThrow('Informe uma margem')
    expect(() => priceQuote({ ...sheet, printerId: '' }, db)).toThrow('Selecione uma impressora')
    expect(() => priceQuote({ ...sheet, filaments: [] }, db)).toThrow(
      'Adicione ao menos um filamento',
    )
  })

  it('soma vários filamentos e preserva seus custos de origem', () => {
    const db = pricingDatabase()
    db.materials.push({
      id: 'petg',
      name: 'PETG',
      kind: 'Filamento',
      unit: 'kg',
      minimum: 0,
      color: null,
      createdAt: '',
    })
    db.movements.push({ ...movement(1, 200), id: 'petg-entry', materialId: 'petg' })
    const quote = priceQuote(
      { ...sheet, filaments: [...sheet.filaments, { materialId: 'petg', weightGrams: 50 }] },
      db,
    )
    expect(quote.costs.filament).toBeCloseTo(20)
    expect(quote.sourceCosts).toEqual(
      expect.arrayContaining([
        { materialId: 'pla', unitCost: 100 },
        { materialId: 'petg', unitCost: 200 },
      ]),
    )
  })
})
