import { Calculator, Save } from 'lucide-react'
import { money, number, priceQuote, type Sheet } from '@/lib/domain'
import ResultLine from '@/components/ResultLine'
import { Button } from '@/components/ui/button'

type PricingResultProps = {
  sheet: Sheet
  calculated: ReturnType<typeof priceQuote> | null
  calcError: string
  editingProduct: string
}

export default function PricingResult({
  sheet,
  calculated,
  calcError,
  editingProduct,
}: PricingResultProps) {
  return (
    <aside className="sticky top-5 rounded-[15px] border border-border bg-elevated p-7 text-text-primary max-[900px]:static">
      <span className="text-[10px] font-bold tracking-[0.16em] text-brand-blue">
        RESULTADO EM TEMPO REAL
      </span>
      <h2 className="mb-[22px] mt-2 text-[1.42rem]">
        {sheet.salePrice != null ? 'Seu preço de venda' : 'Seu preço sugerido'}
      </h2>
      {calculated ? (
        <>
          <div className="flex flex-col rounded-xl bg-linear-to-r from-brand-blue via-brand-purple to-brand-pink p-[21px] text-text-primary">
            <small className="text-[10px] font-bold tracking-[0.14em]">POR UNIDADE</small>
            <strong className="my-[7px] font-['Space_Grotesk'] text-[clamp(2rem,3vw,3rem)] font-bold">
              {money(calculated.unitPrice)}
            </strong>
            <span className="text-[11px] text-text-primary/80">
              Lote de {sheet.batch} unidades: {money(calculated.batchPrice)}
            </span>
          </div>
          <p className="mb-0 mt-3 text-xs text-text-secondary">
            Impressora: {calculated.assumptions.printerName}
          </p>
          <div className="border-b border-border py-[19px] [&_h3]:mb-[14px] [&_h3]:text-xs [&_h3]:text-text-primary [&_h3_span]:ml-[5px] [&_h3_span]:font-sans [&_h3_span]:text-[10px] [&_h3_span]:font-normal [&_h3_span]:text-text-secondary">
            <h3>
              Composição do custo <span>por unidade</span>
            </h3>
            {[
              ['Filamentos', calculated.costs.filament],
              ['Insumos', calculated.costs.supplies],
              ['Energia', calculated.costs.energy],
              ['Impressora e manutenção', calculated.costs.printer],
              ['Mão de obra', calculated.costs.labor],
            ].map(([label, value]) => (
              <ResultLine key={label}>
                <span>{label}</span>
                <strong>{money(value as number)}</strong>
              </ResultLine>
            ))}
            <ResultLine total>
              <span>Custo unitário</span>
              <strong>{money(calculated.unitCost)}</strong>
            </ResultLine>
          </div>
          <div className="border-b border-border py-[19px] [&_h3]:mb-[14px] [&_h3]:text-xs [&_h3]:text-text-primary [&_h3_span]:ml-[5px] [&_h3_span]:font-sans [&_h3_span]:text-[10px] [&_h3_span]:font-normal [&_h3_span]:text-text-secondary">
            <h3>
              Taxas da plataforma <span>{calculated.assumptions.channelName}</span>
            </h3>
            <ResultLine>
              <span>Taxa percentual ({number(calculated.assumptions.percentFee)}%) no lote</span>
              <strong>{money(calculated.percentageFee)}</strong>
            </ResultLine>
            <ResultLine>
              <span>Taxa fixa por lote</span>
              <strong>{money(calculated.assumptions.fixedFee)}</strong>
            </ResultLine>
            <ResultLine total>
              <span>Total de taxas no lote</span>
              <strong>{money(calculated.totalFees)}</strong>
            </ResultLine>
            <ResultLine>
              <span>Taxas por unidade</span>
              <strong>{money(calculated.totalFees / sheet.batch!)}</strong>
            </ResultLine>
          </div>
          <div className="border-b border-border py-[19px] [&_h3]:mb-[14px] [&_h3]:text-xs [&_h3]:text-text-primary [&_h3_span]:ml-[5px] [&_h3_span]:font-sans [&_h3_span]:text-[10px] [&_h3_span]:font-normal [&_h3_span]:text-text-secondary">
            <h3>Resultado do lote</h3>
            <ResultLine>
              <span>Custo de fabricação</span>
              <strong>{money(calculated.batchCost)}</strong>
            </ResultLine>
            <ResultLine>
              <span>Lucro estimado após taxas</span>
              <strong>{money(calculated.profit)}</strong>
            </ResultLine>
          </div>
          {calculated.profit < 0 && (
            <p className="mt-4 text-xs text-brand-pink" role="status">
              Este preço gera prejuízo de {money(-calculated.profit)} por lote após custos e taxas.
            </p>
          )}
        </>
      ) : (
        <div className="grid min-h-[280px] place-content-center text-center text-text-secondary [&_p]:max-w-[220px] [&_p]:text-xs [&_p]:leading-[1.6]">
          <Calculator size={24} className="mx-auto mb-3 text-brand-purple" aria-hidden="true" />
          <p>{calcError}</p>
        </div>
      )}
      <Button
        variant="gradient"
        size="app"
        className="mt-[22px] w-full"
        type="submit"
        disabled={!calculated}
      >
        {editingProduct ? 'Salvar nova versão' : 'Salvar produto e ficha'}{' '}
        <Save aria-hidden="true" />
      </Button>
      <p className="mx-2 mb-0 mt-[13px] text-center text-[10px] leading-[1.6] text-text-secondary">
        O custo desta ficha será preservado. Para atualizar preços, recalcule o produto depois.
      </p>
    </aside>
  )
}
