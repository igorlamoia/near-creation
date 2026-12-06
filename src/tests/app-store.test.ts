import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyDatabase } from '../lib/domain'
import { blankSheet } from '../lib/blankSheet'
import { createAppStore } from '../store/useAppStore'
import { usePricingDraft } from '../store/usePricingDraft'

const actions = vi.hoisted(() => ({ execute: vi.fn(), refresh: vi.fn() }))
vi.mock('../server/actions/management', () => ({ executeAction: actions.execute, refreshAction: actions.refresh }))

beforeEach(() => {
  vi.resetAllMocks()
  usePricingDraft.setState({ sheet: blankSheet(emptyDatabase()), productDraft: { name: '', sku: '', category: '' }, editingProduct: '' })
})

describe('estado compartilhado da gestão', () => {
  it('mantém a ficha entre páginas', () => {
    const draft = usePricingDraft.getState()
    draft.setEditingProduct('produto-1')
    draft.setSheet({ ...blankSheet(emptyDatabase()), batch: 10 })
    usePricingDraft.getState().setSheet((previous) => ({ ...previous, printHours: 0.5 }))
    expect(usePricingDraft.getState()).toMatchObject({ editingProduct: 'produto-1', sheet: { batch: 10, printHours: 0.5 } })
  })

  it('preserva os dados e a operação quando a resposta se perde', async () => {
    const initial = emptyDatabase()
    const store = createAppStore({ db: initial, revision: 2 })
    actions.execute.mockRejectedValue(new Error('network'))
    const command = { type: 'saveEnergy' as const, energy: 1.5 }
    expect(await store.getState().run(command, 'Salvo.')).toBe(false)
    const first = actions.execute.mock.calls[0][0]
    expect(store.getState().db).toBe(initial)
    actions.execute.mockResolvedValue({ ok: true, snapshot: { db: { ...initial, settings: { ...initial.settings, energyTariff: 1.5 } }, revision: 3 } })
    expect(await store.getState().run(command, 'Salvo.')).toBe(true)
    expect(actions.execute.mock.calls[1][0]).toEqual(first)
    expect(store.getState()).toMatchObject({ revision: 3, notice: 'Salvo.', pending: null })
  })

  it('recebe o estado atual em conflito sem apagar o rascunho', async () => {
    const initial = emptyDatabase()
    const store = createAppStore({ db: initial, revision: 1 })
    usePricingDraft.getState().setEditingProduct('produto-1')
    const current = { ...initial, settings: { ...initial.settings, energyTariff: 2 } }
    actions.execute.mockResolvedValue({ ok: false, code: 'CONFLICT', message: 'Dados mudaram.', snapshot: { db: current, revision: 2 } })
    expect(await store.getState().run({ type: 'saveEnergy', energy: 1 }, 'Salvo.')).toBe(false)
    expect(store.getState()).toMatchObject({ db: current, revision: 2, notice: 'Dados mudaram.' })
    expect(usePricingDraft.getState().editingProduct).toBe('produto-1')
  })

  it('ignora respostas antigas', async () => {
    const initial = emptyDatabase()
    const store = createAppStore({ db: initial, revision: 2 })
    actions.execute.mockResolvedValue({ ok: true, snapshot: { db: emptyDatabase(), revision: 1 } })
    await store.getState().run({ type: 'saveEnergy', energy: 3 }, 'Salvo.')
    expect(store.getState().revision).toBe(2)
    expect(store.getState().db).toBe(initial)
  })
})
