import type { ReactNode } from 'react'

interface PageHeaderProps {
  eyebrow: string
  title: ReactNode
  description: string
  action?: ReactNode
}

export default function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <header className="mb-[30px] flex items-center justify-between gap-5 max-[620px]:flex-col max-[620px]:items-start">
      <div>
        <span className="text-[10px] font-bold tracking-[0.16em] text-brand-blue">{eyebrow}</span>
        <h1 className="my-2 text-[clamp(2rem,3vw,3rem)] leading-[1.12] text-text-primary max-[620px]:text-[2rem]">
          {title}
        </h1>
        <p className="m-0 text-[13px] text-text-secondary">{description}</p>
      </div>
      {action}
    </header>
  )
}
