import { Clock3, Cuboid, Percent, Ruler, Weight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { money, number } from '@/lib/domain'
import type { ScaleSimulationBase, SimulationVisibility } from '@/lib/scaleSimulation'
import DecimalInput from '@/components/DecimalInput'
import Field from '@/components/Field'

type SimulationReferenceProps = {
  base: Omit<ScaleSimulationBase, 'sizeCm' | 'basePercent'>
  sizeCm: number | null
  basePercent: number
  editableReferenceSize: boolean
  allowVisibilitySelection: boolean
  visibility: SimulationVisibility
  formatTime: (hours: number) => string
  onSizeChange: (value: number | null) => void
  onBasePercentChange: (value: number | null) => void
  onToggleVisibility: (kind: keyof SimulationVisibility) => void
}

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

export default function SimulationReference({
  base,
  sizeCm,
  basePercent,
  editableReferenceSize,
  allowVisibilitySelection,
  visibility,
  formatTime,
  onSizeChange,
  onBasePercentChange,
  onToggleVisibility,
}: SimulationReferenceProps) {
  return (
    <div className="mb-[22px] grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-[10px] max-[620px]:grid-cols-1 [&>*]:flex [&>*]:min-w-0 [&>*]:items-center [&>*]:gap-3 [&>*]:rounded-xl [&>*]:border [&>*]:border-border [&>*]:bg-elevated [&>*]:p-3 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-brand-purple [&_span]:flex [&_span]:min-w-0 [&_span]:flex-col [&_span]:gap-1 [&_small]:text-xs [&_small]:text-text-secondary [&_strong]:truncate [&_strong]:text-sm [&_strong]:text-text-primary [&>button]:w-full [&>button]:text-left">
      <div>
        <Ruler aria-hidden="true" />
        {editableReferenceSize ? (
          <Field
            label="Tamanho original (cm)"
            className="w-full gap-[5px] [&>span]:text-xs [&>span]:text-text-secondary [&_input]:h-9"
          >
            <DecimalInput
              min="0.01"
              step="0.01"
              precision={2}
              value={sizeCm == null ? null : round2(sizeCm)}
              emptyValue={null}
              placeholder="Ex.: 10"
              onValueChange={onSizeChange}
            />
          </Field>
        ) : (
          <span>
            <small>Tamanho original</small>
            <strong>{sizeCm == null ? '—' : `${number(sizeCm)} cm`}</strong>
          </span>
        )}
      </div>
      <div>
        <Percent aria-hidden="true" />
        {editableReferenceSize ? (
          <Field
            label="Escala original (%)"
            className="w-full gap-[5px] [&>span]:text-xs [&>span]:text-text-secondary [&_input]:h-9"
          >
            <DecimalInput
              min="0.01"
              step="0.01"
              precision={2}
              value={round2(basePercent)}
              emptyValue={null}
              onValueChange={onBasePercentChange}
            />
          </Field>
        ) : (
          <span>
            <small>Escala original</small>
            <strong>{number(basePercent)}%</strong>
          </span>
        )}
      </div>
      <div>
        <Cuboid aria-hidden="true" />
        <span>
          <small>Preço original</small>
          <strong>{money(base.unitPrice)}</strong>
        </span>
      </div>
      {allowVisibilitySelection ? (
        <button
          type="button"
          className={cn(
            'text-inherit transition-[opacity,border-color] duration-150 hover:border-brand-purple/65 focus-visible:outline-2 focus-visible:outline-brand-purple',
            !visibility.filament && 'opacity-60',
          )}
          aria-pressed={visibility.filament}
          title="Alternar exibição do filamento no link"
          onClick={() => onToggleVisibility('filament')}
        >
          <Weight aria-hidden="true" />
          <span>
            <small>Filamento original</small>
            <strong>{number(base.filaments.reduce((sum, item) => sum + item.grams, 0))} g</strong>
          </span>
        </button>
      ) : visibility.filament ? (
        <div>
          <Weight aria-hidden="true" />
          <span>
            <small>Filamento original</small>
            <strong>{number(base.filaments.reduce((sum, item) => sum + item.grams, 0))} g</strong>
          </span>
        </div>
      ) : null}
      {allowVisibilitySelection ? (
        <button
          type="button"
          className={cn(
            'text-inherit transition-[opacity,border-color] duration-150 hover:border-brand-purple/65 focus-visible:outline-2 focus-visible:outline-brand-purple',
            !visibility.time && 'opacity-60',
          )}
          aria-pressed={visibility.time}
          title="Alternar exibição do tempo no link"
          onClick={() => onToggleVisibility('time')}
        >
          <Clock3 aria-hidden="true" />
          <span>
            <small>Tempo original</small>
            <strong>{formatTime(base.timeHours)}</strong>
          </span>
        </button>
      ) : visibility.time ? (
        <div>
          <Clock3 aria-hidden="true" />
          <span>
            <small>Tempo original</small>
            <strong>{formatTime(base.timeHours)}</strong>
          </span>
        </div>
      ) : null}
    </div>
  )
}
