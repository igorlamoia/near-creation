import type { ReactNode } from 'react'

export default function QuietMessage({
  as: Component = 'div',
  children,
}: {
  as?: 'div' | 'p'
  children: ReactNode
}) {
  return <Component className="py-5 text-xs text-text-secondary">{children}</Component>
}
