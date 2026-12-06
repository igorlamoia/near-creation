import { Suspense } from 'react'
import dynamic from 'next/dynamic'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { simulationShapeOptions, type SimulationShape } from '@/lib/scaleVisualization'
import type { ScaleSimulationResult } from '@/lib/scaleSimulation'

const ScaleVisualizer = dynamic(() => import('./ScaleVisualizer'), {
  ssr: false,
  loading: () => <div className="flex size-full items-center justify-center p-6 text-center text-sm text-text-secondary" role="status">Carregando comparação 3D…</div>,
})

type SimulationViewerShellProps = {
  result: ScaleSimulationResult
  shape: SimulationShape
  objectColor: string
  showLabels: boolean
  onShapeChange: (shape: SimulationShape) => void
  onToggleLabels: () => void
}

export default function SimulationViewerShell({
  result,
  shape,
  objectColor,
  showLabels,
  onShapeChange,
  onToggleLabels,
}: SimulationViewerShellProps) {
  return (
    <div className="mt-[22px]">
      <div className="mb-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Formato do objeto">
        {simulationShapeOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={shape === option.value}
            className={cn(
              'rounded-full border border-border bg-elevated px-3 py-1.5 text-xs text-text-secondary transition-colors hover:border-brand-purple/70 hover:bg-brand-purple/15 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
              shape === option.value &&
                'border-brand-purple/70 bg-brand-purple/15 text-text-primary',
            )}
            onClick={() => onShapeChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="relative h-[clamp(360px,48vw,540px)] overflow-hidden rounded-2xl border border-border bg-[#111522] max-[880px]:h-[clamp(320px,72vw,460px)]">
        <button
          type="button"
          className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 text-xs text-white backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          aria-pressed={showLabels}
          onClick={onToggleLabels}
        >
          {showLabels ? (
            <Eye size={16} aria-hidden="true" />
          ) : (
            <EyeOff size={16} aria-hidden="true" />
          )}
          {showLabels ? 'Ocultar medidas' : 'Mostrar medidas'}
        </button>
        <Suspense
          fallback={
            <div
              className="flex size-full items-center justify-center p-6 text-center text-sm text-text-secondary"
              role="status"
            >
              Carregando comparação 3D…
            </div>
          }
        >
          <ScaleVisualizer
            shape={shape}
            sizeCm={result.sizeCm}
            color={objectColor}
            showLabels={showLabels}
          />
        </Suspense>
      </div>
      <p className="mb-0 mt-2 text-center text-xs text-text-secondary">
        Arraste para girar e use o gesto de pinça para aproximar.
      </p>
    </div>
  )
}
