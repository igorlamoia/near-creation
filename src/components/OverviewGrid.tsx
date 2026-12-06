import type { ReactNode } from 'react'

export default function OverviewGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[1.15fr_1fr] gap-[18px] max-[620px]:grid-cols-1">{children}</div>
  )
}
