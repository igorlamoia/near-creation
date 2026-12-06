'use client'

import type { ReactNode } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import GlowCursor from '@/components/GlowCursor'

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider delayDuration={350}>
      {children}
      <GlowCursor
        className="pointer-events-none fixed inset-0 z-[60] h-dvh w-full"
        color="#3868D9"
        secondaryColor="#8860D8"
        intensity={0.35}
        trailWidth={3.5}
        linger={0.3}
        glow={0.3}
        clickBurst
        theme="dark"
        aria-hidden="true"
      />
    </TooltipProvider>
  )
}
