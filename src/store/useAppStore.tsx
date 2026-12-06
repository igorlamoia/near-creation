'use client'

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createStore, type StoreApi } from 'zustand/vanilla'
import { useStore } from 'zustand'
import type { Database } from '@/lib/domain'
import type { Command } from '@/lib/commands'
import type { Snapshot } from '@/server/services/commands'
import { executeAction, refreshAction } from '@/server/actions/management'
import { usePricingDraft } from './usePricingDraft'
import { blankSheet } from '@/lib/blankSheet'

type Pending = { commandKey: string; operationId: string; expectedRevision: number }
export type AppState = {
  db: Database
  revision: number
  notice: string
  pending: Pending | null
  run: (command: Command, message: string) => Promise<boolean>
  refresh: () => Promise<void>
  setNotice: (notice: string) => void
}

export function createAppStore(initial: Snapshot) {
  return createStore<AppState>((set, get) => ({
    db: initial.db,
    revision: initial.revision,
    notice: '',
    pending: null,
    setNotice: (notice) => set({ notice }),
    refresh: async () => {
      const snapshot = await refreshAction()
      if (snapshot.revision > get().revision) set({ db: snapshot.db, revision: snapshot.revision })
    },
    run: async (command, message) => {
      const commandKey = JSON.stringify(command)
      const retry = get().pending?.commandKey === commandKey ? get().pending : null
      const operationId = retry?.operationId ?? crypto.randomUUID()
      const expectedRevision = retry?.expectedRevision ?? get().revision
      set({ pending: { commandKey, operationId, expectedRevision } })
      try {
        const result = await executeAction({ operationId, expectedRevision, command })
        if (result.snapshot && result.snapshot.revision > get().revision)
          set({ db: result.snapshot.db, revision: result.snapshot.revision })
        if (result.ok) {
          set({ notice: message, pending: null })
          return true
        }
        set({ notice: result.message, pending: null })
        return false
      } catch {
        set({ notice: 'Não foi possível confirmar a gravação. Tente novamente.' })
        return false
      }
    },
  }))
}

const StoreContext = createContext<StoreApi<AppState> | null>(null)

export function ManagementStateProvider({ initial, companyId, children }: { initial: Snapshot; companyId: string; children: ReactNode }) {
  const [store] = useState(() => createAppStore(initial))
  const firstDatabase = useRef(initial.db)
  useEffect(() => {
    usePricingDraft.setState({ sheet: blankSheet(firstDatabase.current), productDraft: { name: '', sku: '', category: '' }, editingProduct: '' })
  }, [companyId])
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
}

export function useAppStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('Estado da gestão não disponível.')
  return useStore(store)
}
