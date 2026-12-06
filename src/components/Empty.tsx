import type { ReactNode } from 'react'

export default function Empty({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="px-5 py-10 text-center">
      <div
        className="mx-auto mb-[17px] grid size-[50px] place-items-center rounded-[13px] bg-brand-purple/15 text-[28px] text-brand-purple"
        aria-hidden="true"
      >
        ✦
      </div>
      <h3 className="mb-2 text-[1.05rem] text-text-primary">{title}</h3>
      <p className="mx-auto mb-[19px] max-w-[330px] text-xs leading-[1.6] text-text-secondary">
        {description}
      </p>
      {action}
    </div>
  )
}
