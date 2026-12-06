import DecimalInput from '@/components/DecimalInput'
import Field from '@/components/Field'
import { Slider } from '@/components/ui/slider'
import type { ScaleSimulationResult } from '@/lib/scaleSimulation'

type SimulationControlsProps = {
  percent: number
  result: ScaleSimulationResult | null
  sliderMax: number
  onPercentChange: (value: number | null) => void
  onSizeChange: (value: number | null) => void
  onPriceChange: (value: number | null) => void
}

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

export default function SimulationControls({
  percent,
  result,
  sliderMax,
  onPercentChange,
  onSizeChange,
  onPriceChange,
}: SimulationControlsProps) {
  return (
    <>
      <div className="mt-[22px] grid grid-cols-3 gap-[14px] max-[620px]:grid-cols-1">
        <Field label="Escala (%)">
          <DecimalInput
            min="0.01"
            step="0.01"
            precision={2}
            value={round2(percent)}
            emptyValue={null}
            onValueChange={onPercentChange}
          />
        </Field>
        <Field label="Tamanho simulado (cm)">
          <DecimalInput
            min="0.01"
            step="0.01"
            precision={2}
            value={result ? round2(result.sizeCm) : null}
            emptyValue={null}
            onValueChange={onSizeChange}
          />
        </Field>
        <Field label="Valor desejado (R$)">
          <DecimalInput
            min="0.01"
            step="0.01"
            precision={2}
            value={result ? round2(result.unitPrice) : null}
            emptyValue={null}
            onValueChange={onPriceChange}
          />
        </Field>
      </div>
      <Slider
        className="mb-[22px] mt-[19px]"
        aria-label="Ajustar percentual do tamanho"
        min={1}
        max={sliderMax}
        step={1}
        value={[Math.max(1, Math.min(sliderMax, percent))]}
        onValueChange={([value]) => onPercentChange(value)}
      />
    </>
  )
}
