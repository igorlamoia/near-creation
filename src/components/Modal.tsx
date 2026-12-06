import { useState, type ReactNode } from 'react'
import { Dialog, DialogContent, DialogClose, DialogTitle } from './ui/dialog'
import { X } from 'lucide-react'
import BorderGlow from './BorderGlow'

export default function Modal({
  title,
  eyebrow,
  onClose,
  children,
}: {
  title: string
  eyebrow?: string
  onClose: () => void
  children: ReactNode
}) {
  const [returnFocus] = useState(() =>
    typeof document === 'undefined' ? null : document.activeElement,
  )
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-28px)] w-[min(560px,calc(100vw-28px))] max-w-none gap-0 rounded-2xl bg-transparent p-0 text-text-primary ring-0 max-[620px]:p-5 sm:max-w-none"
        showCloseButton={false}
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          if (returnFocus instanceof HTMLElement && returnFocus.isConnected) {
            event.preventDefault()
            returnFocus.focus()
          }
        }}
      >
        <BorderGlow
          className="border-brand-purple/35 shadow-[0_24px_80px_rgb(0_0_0_/_55%),0_0_24px_rgb(136_96_216_/_10%)] [&>[data-slot=border-glow-inner]]:max-h-[calc(100dvh-28px)] [&>[data-slot=border-glow-inner]]:overflow-y-auto [&>[data-slot=border-glow-inner]]:p-6"
          edgeSensitivity={30}
          glowColor="263 62 72"
          backgroundColor="var(--color-surface)"
          borderRadius={16}
          glowRadius={24}
          glowIntensity={0.65}
          coneSpread={25}
          animated={false}
          fillOpacity={0.18}
          colors={[
            'var(--color-brand-purple)',
            'var(--color-brand-blue)',
            'var(--color-brand-pink)',
          ]}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              {eyebrow && (
                <span className="text-[10px] font-bold tracking-[0.16em] text-brand-blue">
                  {eyebrow}
                </span>
              )}
              <DialogTitle className="mt-2 mb-0 text-text-primary">{title}</DialogTitle>
            </div>
            <DialogClose
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-brand-purple/20 text-brand-purple transition-colors hover:bg-brand-purple/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
              aria-label="Fechar"
            >
              <X size={18} aria-hidden="true" />
            </DialogClose>
          </div>
          {children}
        </BorderGlow>
      </DialogContent>
    </Dialog>
  )
}
