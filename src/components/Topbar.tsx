import { useState } from 'react'
import { LogOut, Menu } from 'lucide-react'

export default function Topbar({ label, onMenu, onLogout }: { label: string; onMenu: () => void; onLogout: () => void }) {
  const [date] = useState(() => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date()))
  return (
    <header className="flex h-[76px] items-center justify-between border-b border-border bg-surface px-11 max-[1200px]:px-[30px] max-[900px]:justify-start max-[620px]:h-[60px] max-[620px]:px-4">
      <button
        type="button"
        className="mr-[15px] hidden rounded-lg border-0 bg-brand-purple/20 p-2 text-brand-purple transition-colors hover:bg-brand-purple/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple max-[900px]:block"
        aria-label="Abrir menu"
        onClick={onMenu}
      >
        <Menu size={20} aria-hidden="true" />
      </button>
      <div className="text-xs text-text-secondary max-[620px]:text-[11px]">
        Visão geral <span className="mx-[10px] text-text-secondary/50">/</span>{' '}
        <strong className="text-text-primary">{label}</strong>
      </div>
      <div className="flex items-center gap-[25px] max-[900px]:ml-auto">
        <span suppressHydrationWarning className="text-[11px] text-text-secondary max-[620px]:hidden">
          {date}
        </span>
        <div className="grid size-[34px] place-items-center rounded-full bg-elevated text-[11px] font-bold text-brand-purple ring-1 ring-border">
          NC
        </div>
        <button type="button" onClick={onLogout} aria-label="Sair" className="grid size-8 place-items-center rounded-lg text-text-secondary hover:bg-elevated hover:text-text-primary focus-visible:outline-2 focus-visible:outline-brand-purple"><LogOut size={17} aria-hidden="true" /></button>
      </div>
    </header>
  )
}
