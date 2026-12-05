import { Clock3, Weight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { money, number } from '@/lib/domain'
import type { ScaleSimulationResult } from '@/lib/scaleSimulation'

type SimulationResultsProps = {
  result: ScaleSimulationResult
  showTime: boolean
  showFilament: boolean
  formatTime: (hours: number) => string
}

export default function SimulationResults({
  result,
  showTime,
  showFilament,
  formatTime,
}: SimulationResultsProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(220px,0.8fr)_minmax(0,1.2fr)] gap-[14px] max-[620px]:grid-cols-1',
        !showTime && !showFilament && 'grid-cols-1',
      )}
    >
      <div className="flex flex-col rounded-xl border border-brand-purple/40 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-brand-blue)_24%,var(--color-elevated)),color-mix(in_srgb,var(--color-brand-purple)_23%,var(--color-elevated)))] p-5 [&_small]:text-xs [&_small]:text-text-secondary [&_strong]:my-2 [&_strong]:font-['Space_Grotesk'] [&_strong]:text-3xl [&_strong]:text-text-primary [&_span]:text-xs [&_span]:text-text-secondary">
        <small>VALOR SIMULADO</small>
        <strong>{money(result.unitPrice)}</strong>
        <span>
          {number(result.sizeCm)} cm · {number(result.percent)}% da referência
        </span>
      </div>
      {(showTime || showFilament) && (
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-elevated p-4 max-[620px]:grid-cols-1 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-brand-purple [&_small]:text-xs [&_small]:text-text-secondary [&_strong]:text-sm [&_strong]:text-text-primary">
          {showTime && (
            <div className="flex items-center gap-3">
              <Clock3 aria-hidden="true" />
              <span className="flex flex-col gap-1">
                <small>Tempo estimado</small>
                <strong>Até {formatTime(result.timeHours)}</strong>
              </span>
            </div>
          )}
          {showFilament && (
            <div className="flex items-center gap-3">
              <Weight aria-hidden="true" />
              <span className="flex flex-col gap-1">
                <small>Filamento estimado</small>
                <strong>{number(result.totalFilamentGrams)} g</strong>
              </span>
            </div>
          )}
          {showFilament && (
            <div className="col-span-2 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-text-secondary max-[620px]:col-span-1">
              {result.filaments.map((filament, index) => (
                <span key={`${filament.name}-${index}`}>
                  {filament.name}: <strong>{number(filament.grams)} g</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
