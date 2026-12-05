import { AlertTriangle } from 'lucide-react'
import { Panel } from '../components/ui/panel'
import ScaleSimulator from '../components/ScaleSimulator'
import { decodeSimulationPayload } from '../lib/scaleSimulation'

export default function Simulator() {
  const encoded = new URLSearchParams(window.location.search).get('n')
  let decoded: ReturnType<typeof decodeSimulationPayload> | null = null
  let error = ''
  try {
    if (!encoded) throw new Error('Este link de simulação está incompleto.')
    decoded = decodeSimulationPayload(encoded)
  } catch (cause) {
    error = (cause as Error).message
  }

  return (
    <div className="mx-auto min-h-dvh w-[min(1080px,calc(100%_-_32px))] py-[54px] max-[620px]:w-[min(1080px,calc(100%_-_24px))] max-[620px]:py-[30px] [&>[data-slot=panel]]:mt-0">
      <header className="mb-7 max-w-[700px]">
        <span className="text-[10px] font-bold tracking-[0.16em] text-brand-blue">
          NEAR CREATION 3D
        </span>
        <h1 className="mb-[10px] mt-[9px] text-[clamp(2rem,3vw,3rem)] leading-[1.12]">
          Simule sua peça
        </h1>
        <p className="text-text-secondary">
          Ajuste o tamanho ou o valor para comparar as possibilidades de produção.
        </p>
      </header>
      {decoded ? (
        <ScaleSimulator
          base={{
            unitPrice: decoded.base.unitPrice,
            filaments: decoded.base.filaments,
            timeHours: decoded.base.timeHours,
            fixedUnitCost: decoded.base.fixedUnitCost,
            scalableUnitCost: decoded.base.scalableUnitCost,
            batch: decoded.base.batch,
            fixedFee: decoded.base.fixedFee,
            percentFee: decoded.base.percentFee,
            pricingMode: decoded.base.pricingMode,
            margin: decoded.base.margin,
          }}
          initialSizeCm={decoded.base.sizeCm}
          initialBasePercent={decoded.base.basePercent}
          initialPercent={decoded.percent}
          initialMethod={decoded.method}
          initialVisibility={decoded.visibility}
          initialShape={decoded.visual.shape}
          initialShowLabels={decoded.visual.showLabels}
          objectColor={decoded.visual.objectColor}
          showMethodSelector={false}
        />
      ) : (
        <Panel className="max-w-[600px] p-[42px] text-center" role="alert">
          <AlertTriangle className="mx-auto mb-4 size-9 text-brand-pink" aria-hidden="true" />
          <h2 className="text-[1.42rem]">Não foi possível abrir a simulação</h2>
          <p className="text-text-secondary">{error}</p>
          <p className="text-text-secondary">
            Solicite um novo link para quem preparou a precificação.
          </p>
        </Panel>
      )}
    </div>
  )
}
