'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useNavigate } from '@/lib/navigation'
import { X } from 'lucide-react'
import Sidebar, { type SidebarPage } from './Sidebar'
import Topbar from './Topbar'
import { useAppStore } from '../store/useAppStore'
import { logoutAction } from '@/server/auth/actions'
import { usePricingDraft } from '@/store/usePricingDraft'
import { blankSheet } from '@/lib/blankSheet'
import { emptyDatabase } from '@/lib/domain'

const labels: Record<SidebarPage, string> = {
  dashboard: 'Dashboard',
  finance: 'Financeiro',
  purchases: 'Despesas e compras',
  materials: 'Materiais e insumos',
  pricing: 'Precificação',
  products: 'Produtos e estoque',
  settings: 'Configurações',
}

export default function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const pathname = usePathname()
  const { notice, setNotice } = useAppStore()
  const router = useRouter()
  const segment = pathname.replace(/^\//, '').split('/')[0]
  const page = (
    ['finance', 'purchases', 'materials', 'pricing', 'products', 'settings'].includes(segment)
      ? segment
      : 'dashboard'
  ) as SidebarPage

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 5000)
    return () => window.clearTimeout(timer)
  }, [notice, setNotice])

  return (
    <div className="flex min-h-screen">
      <Sidebar
        page={page}
        open={menuOpen}
        onNavigate={(target) => {
          void navigate({ to: target === 'dashboard' ? '/' : `/${target}` })
          window.scrollTo(0, 0)
        }}
        onClose={() => setMenuOpen(false)}
      />
      <div className="min-w-0 flex-1">
        <Topbar label={labels[page]} onMenu={() => setMenuOpen(true)} onLogout={async () => {
          await logoutAction()
          usePricingDraft.setState({ sheet: blankSheet(emptyDatabase()), productDraft: { name: '', sku: '', category: '' }, editingProduct: '' })
          router.replace('/login')
          router.refresh()
        }} />
        <main className="mx-auto max-w-[1550px] px-11 pt-[37px] pb-[70px] max-[1200px]:p-[30px] max-[620px]:px-4 max-[620px]:pt-[23px] max-[620px]:pb-[55px]">
          {children}
        </main>
      </div>
      <div aria-live="polite">
        {notice && (
          <div
            className="fixed right-[22px] bottom-[22px] z-[60] flex max-w-[350px] items-center gap-[15px] rounded-[9px] border border-brand-purple/40 bg-elevated px-[18px] py-[13px] text-xs text-text-primary shadow-[0_12px_30px_rgb(0_0_0_/_35%)]"
            role="status"
          >
            {notice}
            <button
              type="button"
              className="grid size-7 place-items-center rounded-lg border-0 bg-brand-purple/20 text-brand-purple transition-colors hover:bg-brand-purple/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
              onClick={() => setNotice('')}
              aria-label="Fechar aviso"
            >
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
