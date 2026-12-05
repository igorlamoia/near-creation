import { useMemo, useState } from 'react'
import { Copy, Info, Ruler } from 'lucide-react'
import { Panel } from './ui/panel'
import SectionHeading from './SectionHeading'
import SimulationResults from './simulator/SimulationResults'
import SimulationControls from './simulator/SimulationControls'
import SimulationReference from './simulator/SimulationReference'
import SimulationViewerShell from './simulator/SimulationViewerShell'
import { SegmentedControl } from './ui/segmented-control'
import { Button } from './ui/button'
import { money, number } from '../lib/domain'
import {
  encodeSimulationPayload,
  minimumDetailedPrice,
  percentFromPrice,
  simulateScale,
  type ScaleSimulationBase,
  type SimulationMethod,
  type SimulationVisibility,
} from '../lib/scaleSimulation'
import { DEFAULT_VISUAL_CONFIG, type SimulationShape } from '../lib/scaleVisualization'

type ScaleSimulatorProps = {
  base: Omit<ScaleSimulationBase, 'sizeCm' | 'basePercent'>
  initialSizeCm?: number | null
  initialBasePercent?: number
  initialPercent?: number
  initialMethod?: SimulationMethod
  initialVisibility?: SimulationVisibility
  initialShape?: SimulationShape
  initialShowLabels?: boolean
  objectColor?: string
  editableReferenceSize?: boolean
  allowVisibilitySelection?: boolean
  showMethodSelector?: boolean
}

const methodOptions = [
  { value: 'detailed', label: 'Precificação detalhada' },
  { value: 'cubic', label: 'Proporção 3D direta' },
] as const

const formatTime = (hours: number) =>
  hours < 1 ? `${number(hours * 60)} min` : `${number(hours)} h`

export default function ScaleSimulator({
  base,
  initialSizeCm = null,
  initialBasePercent = 100,
  initialPercent,
  initialMethod = 'detailed',
  initialVisibility = { filament: true, time: true },
  initialShape = DEFAULT_VISUAL_CONFIG.shape,
  initialShowLabels = DEFAULT_VISUAL_CONFIG.showLabels,
  objectColor = DEFAULT_VISUAL_CONFIG.objectColor,
  editableReferenceSize = false,
  allowVisibilitySelection = false,
  showMethodSelector = true,
}: ScaleSimulatorProps) {
  const [sizeCm, setSizeCm] = useState<number | null>(initialSizeCm)
  const [basePercent, setBasePercent] = useState(initialBasePercent)
  const [percent, setPercent] = useState(initialPercent ?? initialBasePercent)
  const [method, setMethod] = useState<SimulationMethod>(initialMethod)
  const [visibility, setVisibility] = useState(initialVisibility)
  const [shape, setShape] = useState<SimulationShape>(initialShape)
  const [showLabels, setShowLabels] = useState(initialShowLabels)
  const [inputError, setInputError] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const simulationBase = useMemo<ScaleSimulationBase | null>(
    () =>
      sizeCm != null && sizeCm > 0 && basePercent > 0 ? { ...base, sizeCm, basePercent } : null,
    [base, basePercent, sizeCm],
  )

  let result: ReturnType<typeof simulateScale> | null = null
  let calculationError = ''
  if (simulationBase) {
    try {
      result = simulateScale(simulationBase, percent, method)
    } catch (error) {
      calculationError = (error as Error).message
    }
  }

  const changePercent = (value: number | null) => {
    setInputError('')
    if (value != null && value > 0) setPercent(value)
  }

  const changeCurrentSize = (value: number | null) => {
    setInputError('')
    if (value != null && value > 0 && simulationBase)
      setPercent((value / simulationBase.sizeCm) * simulationBase.basePercent)
  }

  const changePrice = (value: number | null) => {
    if (value == null || !simulationBase) return
    try {
      setPercent(percentFromPrice(simulationBase, value, method))
      setInputError('')
    } catch (error) {
      const minimum =
        method === 'detailed' ? ` Mínimo: ${money(minimumDetailedPrice(simulationBase))}.` : ''
      setInputError(`${(error as Error).message}${minimum}`)
    }
  }

  const copyLink = async () => {
    if (!simulationBase || !result) return
    const encoded = encodeSimulationPayload({
      base: simulationBase,
      method,
      percent,
      visibility,
      visual: { shape, objectColor, showLabels },
    })
    const path = `${import.meta.env.BASE_URL}simulator?n=${encodeURIComponent(encoded)}`
    const link = new URL(path, window.location.origin).toString()
    try {
      await navigator.clipboard.writeText(link)
      setCopyStatus('Link copiado.')
    } catch {
      setCopyStatus('Não foi possível copiar o link automaticamente.')
    }
  }

  const sliderMax = Math.max(300, Math.ceil(percent / 25) * 25)
  const showTime = allowVisibilitySelection || visibility.time
  const showFilament = allowVisibilitySelection || visibility.filament

  return (
    <Panel className="mt-[18px] overflow-hidden [&>[data-slot=section-heading]]:items-center [&>[data-slot=section-heading]]:gap-5 max-[620px]:[&>[data-slot=section-heading]]:flex-col max-[620px]:[&>[data-slot=section-heading]]:items-stretch max-[620px]:[&>[data-slot=section-heading]_button]:w-full">
      <SectionHeading
        eyebrow="SIMULAÇÃO 3D"
        title="Tamanho, consumo e valor"
        text="Compare outros tamanhos mantendo as proporções tridimensionais da peça."
        action={
          result ? (
            <Button variant="appOutline" size="app" type="button" onClick={copyLink}>
              <Copy size={16} aria-hidden="true" /> Compartilhar simulação
            </Button>
          ) : null
        }
      />

      <SimulationReference
        base={base}
        sizeCm={sizeCm}
        basePercent={basePercent}
        editableReferenceSize={editableReferenceSize}
        allowVisibilitySelection={allowVisibilitySelection}
        visibility={visibility}
        formatTime={formatTime}
        onSizeChange={(value) => {
          setSizeCm(value)
          setInputError('')
        }}
        onBasePercentChange={(value) => {
          if (value != null && value > 0) {
            setBasePercent(value)
            setPercent(value)
            setInputError('')
          }
        }}
        onToggleVisibility={(kind) =>
          setVisibility((current) => ({ ...current, [kind]: !current[kind] }))
        }
      />

      {allowVisibilitySelection && (
        <p className="-mt-3 mb-5 text-xs text-text-secondary">
          Clique em filamento ou tempo para escolher o que o cliente verá no link. Itens com
          transparência serão omitidos.
        </p>
      )}

      {!simulationBase ? (
        <div className="flex items-center justify-center gap-3 rounded-xl border border-dashed border-brand-purple/50 bg-brand-purple/5 px-5 py-8 text-text-secondary [&_p]:m-0">
          <Ruler className="text-brand-purple" aria-hidden="true" />
          <p>Informe o tamanho original da peça para iniciar a simulação.</p>
        </div>
      ) : (
        <>
          {showMethodSelector && (
            <>
              <SegmentedControl
                label="Método de cálculo da simulação"
                value={method}
                onValueChange={(value) => {
                  setMethod(value)
                  setInputError('')
                }}
                options={methodOptions}
              />
              <p className="mb-0 mt-[9px] text-[10px] text-text-secondary">
                {method === 'detailed'
                  ? 'Escala filamento, energia e impressora; mantém mão de obra, acessórios e embalagem fixos.'
                  : 'Aplica o fator cúbico diretamente ao preço original.'}
              </p>
            </>
          )}

          <SimulationControls
            percent={percent}
            result={result}
            sliderMax={sliderMax}
            onPercentChange={changePercent}
            onSizeChange={changeCurrentSize}
            onPriceChange={changePrice}
          />

          {(inputError || calculationError) && (
            <p
              className="mb-4 rounded-lg border border-brand-pink/40 bg-brand-pink/10 p-3 text-xs text-brand-pink"
              role="status"
            >
              {inputError || calculationError}
            </p>
          )}

          {result && (
            <SimulationResults
              result={result}
              showTime={showTime}
              showFilament={showFilament}
              formatTime={formatTime}
            />
          )}

          <p className="mt-4 flex items-start gap-2 rounded-lg bg-brand-blue/8 p-3 text-xs leading-5 text-text-secondary">
            <Info size={16} className="mt-0.5 shrink-0 text-brand-blue" aria-hidden="true" />
            Estimativa tridimensional. Geometria, preenchimento, paredes, altura de camada e
            configurações do fatiador podem reduzir ou aumentar o consumo e o tempo reais.
          </p>
          {copyStatus && (
            <p className="mb-0 mt-3 text-right text-xs text-text-secondary" role="status">
              {copyStatus}
            </p>
          )}

          {result && (
            <SimulationViewerShell
              result={result}
              shape={shape}
              objectColor={objectColor}
              showLabels={showLabels}
              onShapeChange={setShape}
              onToggleLabels={() => setShowLabels((current) => !current)}
            />
          )}
        </>
      )}
    </Panel>
  )
}
