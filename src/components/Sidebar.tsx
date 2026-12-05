import type { LucideIcon } from 'lucide-react'
import {
  Boxes,
  Calculator,
  ChartNoAxesCombined,
  Factory,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings2,
  ShoppingBag,
  Wallet,
} from 'lucide-react'
import logo from '../public/img/near_creation_3d.svg'
import { cn } from '@/lib/utils'

export type SidebarPage =
  'dashboard' | 'finance' | 'purchases' | 'materials' | 'pricing' | 'products' | 'settings'
type Item = { id: SidebarPage; label: string; icon: LucideIcon; enabled: boolean }

const items: Item[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, enabled: true },
  { id: 'finance', label: 'Financeiro', icon: Wallet, enabled: true },
  { id: 'purchases', label: 'Despesas e compras', icon: ReceiptText, enabled: true },
  { id: 'materials', label: 'Materiais e insumos', icon: Boxes, enabled: true },
  { id: 'pricing', label: 'Precificação', icon: Calculator, enabled: true },
  { id: 'dashboard', label: 'Produção', icon: Factory, enabled: false },
  { id: 'products', label: 'Produtos e estoque', icon: Package, enabled: true },
  { id: 'dashboard', label: 'Vendas e pedidos', icon: ShoppingBag, enabled: false },
  { id: 'dashboard', label: 'Relatórios', icon: ChartNoAxesCombined, enabled: false },
  { id: 'settings', label: 'Configurações', icon: Settings2, enabled: true },
]

export default function Sidebar({
  page,
  open,
  onNavigate,
  onClose,
}: {
  page: SidebarPage
  open: boolean
  onNavigate: (page: SidebarPage) => void
  onClose: () => void
}) {
  return (
    <>
      <aside
        className={cn(
          'sticky top-0 z-10 flex h-screen min-h-screen w-[250px] shrink-0 flex-col border-r border-border bg-surface px-[15px] pt-[31px] pb-[25px] text-text-primary max-[1200px]:w-[220px] max-[900px]:fixed max-[900px]:left-0 max-[900px]:w-[250px] max-[900px]:-translate-x-full max-[900px]:transition-transform max-[900px]:duration-[250ms]',
          open && 'max-[900px]:translate-x-0',
        )}
      >
        <div className="flex items-center gap-[10px] px-[10px] pb-[42px]">
          <img
            className="size-[42px] shrink-0 rounded-[10px] border border-border object-cover"
            src={logo}
            alt="Logo NEAR Creation 3D"
          />
          <div>
            <strong className="block font-['Space_Grotesk'] text-[13px] font-bold tracking-[0.02em] whitespace-nowrap">
              NEAR CREATION
            </strong>
            <small className="mt-[3px] block text-[9px] tracking-[0.18em] text-text-secondary">
              3D · GESTÃO CRIATIVA
            </small>
          </div>
        </div>
        <div className="px-[14px] pb-[13px] text-[10px] font-bold tracking-[0.17em] text-text-secondary">
          ESPAÇO DE TRABALHO
        </div>
        <nav className="grid gap-[3px]" aria-label="Navegação principal">
          {items.map((item, index) => (
            <button
              key={`${item.label}-${index}`}
              type="button"
              disabled={!item.enabled}
              onClick={
                item.enabled
                  ? () => {
                      onNavigate(item.id)
                      onClose()
                    }
                  : undefined
              }
              aria-current={page === item.id && item.enabled ? 'page' : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-[10px] border-0 bg-transparent px-3 py-[11px] text-left text-xs font-semibold text-text-secondary transition-colors duration-200 hover:bg-elevated hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-text-secondary',
                page === item.id &&
                  item.enabled &&
                  'bg-[color-mix(in_srgb,var(--color-brand-purple)_23%,var(--color-elevated))] text-text-primary shadow-[inset_3px_0_0_var(--color-brand-purple)]',
              )}
            >
              <span
                className={cn(
                  'w-[18px] text-center text-[17px] font-normal',
                  page === item.id && item.enabled && 'text-brand-purple',
                )}
              >
                <item.icon size={18} aria-hidden="true" />
              </span>
              <span>{item.label}</span>
              {!item.enabled && (
                <span
                  className="ml-auto size-[5px] rounded-full bg-text-secondary/50"
                  title="Em breve"
                />
              )}
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-border px-3 pt-5 text-text-secondary">
          <div className="text-[11px] text-text-secondary">
            <span className="mr-[5px] text-[10px] text-brand-blue" aria-hidden="true">
              ●
            </span>
            Salvo neste navegador
          </div>
          <p className="mt-3 mb-0 text-[10px] text-text-secondary">MVP · versão 0.1</p>
        </div>
      </aside>
      {open && (
        <button
          type="button"
          className="fixed inset-0 z-[9] hidden border-0 bg-background/75 max-[900px]:block"
          aria-label="Fechar menu"
          onClick={onClose}
        />
      )}
    </>
  )
}
