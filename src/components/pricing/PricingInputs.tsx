import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import type { SetStateAction } from 'react'
import { money, number, priceQuote, type Database, type Sheet } from '@/lib/domain'
import DecimalInput from '@/components/DecimalInput'
import Field from '@/components/Field'
import FilamentFields from '@/components/FilamentFields'
import SectionHeading from '@/components/SectionHeading'
import SupplyLines from './SupplyLines'
import { Panel } from '@/components/ui/panel'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Slider } from '@/components/ui/slider'

type PricingInputsProps = {
  db: Database
  sheet: Sheet
  setSheet: (sheet: SetStateAction<Sheet>) => void
  calculated: ReturnType<typeof priceQuote> | null
  displayedMargin: number | null
  marginMax: number
  changeMargin: (margin: number | null) => void
  changeMode: (mode: Sheet['mode']) => void
}

export default function PricingInputs({
  db,
  sheet,
  setSheet,
  calculated,
  displayedMargin,
  marginMax,
  changeMargin,
  changeMode,
}: PricingInputsProps) {
  return (
    <div className="grid gap-[18px] [&_[data-slot=section-heading]]:mb-[22px]">
      <Panel>
        <SectionHeading eyebrow="01 / FABRICAÇÃO" title="Ficha técnica" />
        <div className="grid gap-4">
          <Field label="Impressora">
            <Select
              value={sheet.printerId}
              onChange={(e) => setSheet({ ...sheet, printerId: e.target.value })}
              required
            >
              <option value="">Selecione uma impressora</option>
              {db.settings.printers.map((printer) => (
                <option key={printer.id} value={printer.id}>
                  {printer.name} ·{' '}
                  {money((printer.purchasePrice + printer.maintenanceLifetime) / printer.lifeHours)}
                  /h
                </option>
              ))}
            </Select>
          </Field>
          <FilamentFields db={db} sheet={sheet} setSheet={setSheet} />
          <div className="grid grid-cols-2 gap-[13px] max-[620px]:grid-cols-1">
            <Field label="Tempo por unidade (horas)">
              <DecimalInput
                min="0"
                step="any"
                value={sheet.printHours}
                placeholder="Ex.: 2"
                onValueChange={(value) =>
                  setSheet({
                    ...sheet,
                    printHours: value ?? 0,
                  })
                }
                required
              />
            </Field>
            <Field label="Mão de obra por unidade (R$)">
              <DecimalInput
                min="0"
                step="any"
                value={sheet.labor}
                placeholder="Opcional"
                onValueChange={(value) =>
                  setSheet({
                    ...sheet,
                    labor: value ?? 0,
                  })
                }
              />
            </Field>
          </div>
          <SupplyLines db={db} sheet={sheet} setSheet={setSheet} />
        </div>
      </Panel>
      <Panel>
        <SectionHeading eyebrow="02 / PREÇO" title="Margem e canal" />
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-[13px] max-[620px]:grid-cols-1">
            <Field label="Quantidade no lote">
              <DecimalInput
                min="1"
                step="1"
                value={sheet.batch}
                placeholder="Ex.: 10"
                emptyValue={null}
                onValueChange={(value) =>
                  setSheet({
                    ...sheet,
                    batch: value,
                  })
                }
                required
              />
            </Field>
            <Field label="Canal de venda">
              <Select
                value={sheet.channelId}
                onChange={(e) => setSheet({ ...sheet, channelId: e.target.value })}
                required
              >
                {db.settings.channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <SegmentedControl
            label="Modo de precificação"
            value={sheet.mode}
            onValueChange={changeMode}
            options={[
              { value: 'cost', label: 'Acréscimo sobre custo' },
              { value: 'sale', label: 'Margem sobre venda' },
            ]}
          />
          <Field label={sheet.mode === 'cost' ? 'Acréscimo desejado (%)' : 'Margem desejada (%)'}>
            <Input
              type="number"
              step="any"
              value={displayedMargin == null ? '' : Number(displayedMargin.toFixed(2))}
              onChange={(event) =>
                changeMargin(event.target.value === '' ? null : Number(event.target.value))
              }
            />
          </Field>
          <Slider
            className="min-h-6 cursor-pointer"
            aria-label={
              sheet.mode === 'cost' ? 'Ajustar acréscimo sobre custo' : 'Ajustar margem sobre venda'
            }
            min={0}
            max={marginMax}
            step={0.01}
            value={[Math.max(0, Math.min(marginMax, displayedMargin ?? 0))]}
            onValueChange={([value]) => changeMargin(value)}
          />
          <p className="m-0 text-[10px] text-text-secondary">
            {sheet.mode === 'cost'
              ? 'Controle de 0% a 500%. O acréscimo sobre custo pode ultrapassar 100%.'
              : `Controle de 0% a ${number(marginMax)}%. Margem e taxa percentual juntas devem ficar abaixo de 100%.`}
            {sheet.salePrice != null && ' Percentual calculado a partir do preço informado.'}
            {sheet.salePrice != null &&
              sheet.mode === 'cost' &&
              calculated?.effectiveMargin === null &&
              ' Acréscimo indefinido: custo de fabricação igual a zero.'}
          </p>
          <Field
            label="Preço de venda por unidade (R$)"
            hint="Digite o preço final para recalcular a margem após taxas. Ao ajustar a margem, o preço volta a ser calculado."
          >
            <DecimalInput
              value={
                sheet.salePrice ?? (calculated ? Number(calculated.unitPrice.toFixed(2)) : null)
              }
              emptyValue={null}
              placeholder="Ex.: 49,90"
              onValueChange={(value) => setSheet({ ...sheet, salePrice: value ?? 0 })}
            />
          </Field>
          {sheet.salePrice != null && (
            <button
              type="button"
              className="inline-flex items-center gap-1 border-0 bg-transparent p-[5px] text-[11px] font-bold text-brand-purple hover:text-brand-pink hover:underline"
              onClick={() => changeMargin(Math.max(0, Math.min(marginMax, displayedMargin ?? 30)))}
            >
              Voltar ao preço calculado pela margem
            </button>
          )}
        </div>
      </Panel>
    </div>
  )
}
