import { Input } from '@/components/ui/input'
import { useState } from 'react'
import { useForm, useStore } from '@tanstack/react-form'
import { z } from 'zod'
import { Pencil, Plus, Save } from 'lucide-react'
import { type Database, type Printer, id, money } from '../lib/domain'
import IconAction from './IconAction'
import Modal from './Modal'
import SectionHeading from './SectionHeading'
import QuietMessage from './QuietMessage'
import { Panel } from './ui/panel'
import { Button } from './ui/button'
import { fieldStyles } from './Field'

type Draft = {
  id: string
  name: string
  purchasePrice: string
  lifeHours: string
  usedHours: string
  maintenanceLifetime: string
  powerKw: string
}
const blank = (): Draft => ({
  id: '',
  name: '',
  purchasePrice: '',
  lifeHours: '',
  usedHours: '',
  maintenanceLifetime: '',
  powerKw: '',
})
const show = (value: number) => (value === 0 ? '' : String(value))
const parseDecimal = (value: string) => Number(value.replace(',', '.') || 0)
const fromPrinter = (printer: Printer): Draft => ({
  id: printer.id,
  name: printer.name,
  purchasePrice: show(printer.purchasePrice),
  lifeHours: show(printer.lifeHours),
  usedHours: show(printer.usedHours),
  maintenanceLifetime: show(printer.maintenanceLifetime),
  powerKw: show(printer.powerKw),
})
const decimalString = (label: string, minimum = 0) =>
  z.string().refine((value) => {
    const parsed = parseDecimal(value)
    return Number.isFinite(parsed) && parsed >= minimum
  }, `${label} inválido.`)
const printerSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1, 'Informe o nome da impressora.'),
  purchasePrice: decimalString('Valor de aquisição'),
  lifeHours: decimalString('Vida útil', 0.000001),
  usedHours: decimalString('Horas utilizadas'),
  maintenanceLifetime: decimalString('Manutenção'),
  powerKw: decimalString('Consumo'),
})
const energySchema = z.object({ energy: decimalString('Tarifa') })

function NumberField({
  label,
  value,
  placeholder,
  onChange,
  error,
}: {
  label: string
  value: string
  placeholder: string
  onChange: (value: string) => void
  error?: string
}) {
  return (
    <label className={fieldStyles}>
      <span>{label}</span>
      <Input
        type="text"
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        onChange={(event) => {
          if (/^\d*(?:[.,]\d*)?$/.test(event.target.value)) onChange(event.target.value)
        }}
      />
      {error && <small className="text-brand-pink">{error}</small>}
    </label>
  )
}

export default function PrinterSettings({
  db,
  commit,
}: {
  db: Database
  commit: (next: Database, message: string) => Promise<boolean>
  flash: (message: string) => void
}) {
  const [activeModal, setActiveModal] = useState<'printer' | 'energy' | null>(null)
  const printerForm = useForm({
    defaultValues: blank(),
    validators: { onSubmit: printerSchema },
    onSubmit: async ({ value }) => {
      const printer: Printer = {
        id: value.id || id(),
        name: value.name.trim(),
        purchasePrice: parseDecimal(value.purchasePrice),
        lifeHours: parseDecimal(value.lifeHours),
        usedHours: parseDecimal(value.usedHours),
        maintenanceLifetime: parseDecimal(value.maintenanceLifetime),
        powerKw: parseDecimal(value.powerKw),
      }
      const printers = value.id
        ? db.settings.printers.map((item) => (item.id === value.id ? printer : item))
        : [...db.settings.printers, printer]
      if (
        await commit(
          { ...db, settings: { ...db.settings, printers } },
          value.id ? 'Impressora atualizada.' : 'Impressora cadastrada.',
        )
      )
        setActiveModal(null)
    },
  })
  const energyForm = useForm({
    defaultValues: { energy: '' },
    validators: { onSubmit: energySchema },
    onSubmit: async ({ value }) => {
      if (
        await commit(
          { ...db, settings: { ...db.settings, energyTariff: parseDecimal(value.energy) } },
          'Tarifa de energia salva.',
        )
      )
        setActiveModal(null)
    },
  })
  const openAddPrinter = () => {
    printerForm.reset(blank())
    setActiveModal('printer')
  }
  const openEditPrinter = (printer: Printer) => {
    printerForm.reset(fromPrinter(printer))
    setActiveModal('printer')
  }
  const openEnergy = () => {
    energyForm.reset({ energy: show(db.settings.energyTariff) })
    setActiveModal('energy')
  }
  const values = useStore(printerForm.store, (state) => state.values)
  const hourlyCost =
    parseDecimal(values.lifeHours) > 0
      ? (parseDecimal(values.purchasePrice) + parseDecimal(values.maintenanceLifetime)) /
        parseDecimal(values.lifeHours)
      : 0

  return (
    <>
      <div className="mb-[18px] grid grid-cols-2 gap-[18px] max-[900px]:grid-cols-1 [&>[data-slot=panel]]:min-h-full [&_[data-slot=section-heading]]:flex-wrap max-[620px]:[&_[data-slot=section-heading]]:flex-col max-[620px]:[&_[data-slot=section-heading]]:items-start">
        <Panel>
          <SectionHeading
            eyebrow="EQUIPAMENTOS"
            title="Impressoras 3D"
            text="Cadastre quantas impressoras precisar. Cada uma terá seus próprios custos."
            action={
              <Button type="button" variant="gradient" size="app" onClick={openAddPrinter}>
                <Plus aria-hidden="true" /> Adicionar
              </Button>
            }
          />
          {db.settings.printers.length ? (
            <div className="border-t border-border">
              {db.settings.printers.map((printer) => (
                <div
                  className="flex items-center justify-between gap-3 border-b border-border py-3"
                  key={printer.id}
                >
                  <div>
                    <strong className="block text-xs text-text-primary">{printer.name}</strong>
                    <small className="mt-1 block text-[10px] text-text-secondary">
                      {money(
                        (printer.purchasePrice + printer.maintenanceLifetime) / printer.lifeHours,
                      )}
                      /h · {printer.powerKw} kWh/h
                    </small>
                  </div>
                  <IconAction
                    icon={Pencil}
                    label={`Editar impressora ${printer.name}`}
                    onClick={() => openEditPrinter(printer)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <QuietMessage as="p">
              Nenhuma impressora cadastrada. Adicione uma para começar a precificar.
            </QuietMessage>
          )}
        </Panel>
        <Panel>
          <SectionHeading
            eyebrow="CONSUMO"
            title="Energia elétrica"
            text="A tarifa é geral. O consumo por hora fica no cadastro de cada impressora."
            action={
              <IconAction icon={Pencil} label="Editar tarifa de energia" onClick={openEnergy} />
            }
          />
          <div className="mt-4 flex flex-col gap-2 rounded-xl border border-border bg-elevated p-5">
            <span className="text-xs text-text-secondary">Tarifa atual</span>
            <strong className="text-2xl text-text-primary">
              {money(db.settings.energyTariff)}
              <small className="text-xs font-normal text-text-secondary"> / kWh</small>
            </strong>
          </div>
        </Panel>
      </div>
      {activeModal === 'printer' && (
        <Modal
          title={values.id ? 'Editar impressora' : 'Adicionar impressora'}
          eyebrow="EQUIPAMENTOS"
          onClose={() => setActiveModal(null)}
        >
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              void printerForm.handleSubmit()
            }}
          >
            <printerForm.Field name="name">
              {(field) => (
                <label className={fieldStyles}>
                  <span>Nome da impressora</span>
                  <Input
                    value={field.state.value}
                    placeholder="Ex.: Bambu Lab A1"
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                  {field.state.meta.errors[0] && (
                    <small className="text-brand-pink">{String(field.state.meta.errors[0])}</small>
                  )}
                </label>
              )}
            </printerForm.Field>
            <div className="grid grid-cols-2 gap-[13px] max-[620px]:grid-cols-1">
              <printerForm.Field name="purchasePrice">
                {(field) => (
                  <NumberField
                    label="Valor de aquisição (R$)"
                    value={field.state.value}
                    placeholder="Ex.: 3000"
                    onChange={field.handleChange}
                    error={
                      field.state.meta.errors[0] ? String(field.state.meta.errors[0]) : undefined
                    }
                  />
                )}
              </printerForm.Field>
              <printerForm.Field name="lifeHours">
                {(field) => (
                  <NumberField
                    label="Vida útil estimada (h)"
                    value={field.state.value}
                    placeholder="Ex.: 3000"
                    onChange={field.handleChange}
                    error={
                      field.state.meta.errors[0] ? String(field.state.meta.errors[0]) : undefined
                    }
                  />
                )}
              </printerForm.Field>
            </div>
            <div className="grid grid-cols-2 gap-[13px] max-[620px]:grid-cols-1">
              <printerForm.Field name="usedHours">
                {(field) => (
                  <NumberField
                    label="Horas já utilizadas"
                    value={field.state.value}
                    placeholder="Ex.: 100"
                    onChange={field.handleChange}
                    error={
                      field.state.meta.errors[0] ? String(field.state.meta.errors[0]) : undefined
                    }
                  />
                )}
              </printerForm.Field>
              <printerForm.Field name="maintenanceLifetime">
                {(field) => (
                  <NumberField
                    label="Manutenção estimada na vida útil (R$)"
                    value={field.state.value}
                    placeholder="Ex.: 300"
                    onChange={field.handleChange}
                    error={
                      field.state.meta.errors[0] ? String(field.state.meta.errors[0]) : undefined
                    }
                  />
                )}
              </printerForm.Field>
            </div>
            <printerForm.Field name="powerKw">
              {(field) => (
                <NumberField
                  label="Consumo médio (kWh por hora)"
                  value={field.state.value}
                  placeholder="Ex.: 0,12"
                  onChange={field.handleChange}
                  error={
                    field.state.meta.errors[0] ? String(field.state.meta.errors[0]) : undefined
                  }
                />
              )}
            </printerForm.Field>
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-elevated px-[13px] py-[11px] text-[10px] text-text-secondary">
              <span>Custo estimado da impressora por hora</span>
              <strong className="mr-auto text-[13px] text-text-primary">{money(hourlyCost)}</strong>
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="appOutline"
                size="app"
                onClick={() => setActiveModal(null)}
              >
                Cancelar
              </Button>
              <Button variant="gradient" size="app" type="submit">
                <Save aria-hidden="true" /> Salvar impressora
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {activeModal === 'energy' && (
        <Modal
          title="Editar tarifa de energia"
          eyebrow="CONSUMO"
          onClose={() => setActiveModal(null)}
        >
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              void energyForm.handleSubmit()
            }}
          >
            <energyForm.Field name="energy">
              {(field) => (
                <NumberField
                  label="Tarifa de energia (R$/kWh)"
                  value={field.state.value}
                  placeholder="Ex.: 0,85"
                  onChange={field.handleChange}
                  error={
                    field.state.meta.errors[0] ? String(field.state.meta.errors[0]) : undefined
                  }
                />
              )}
            </energyForm.Field>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="appOutline"
                size="app"
                onClick={() => setActiveModal(null)}
              >
                Cancelar
              </Button>
              <Button variant="gradient" size="app" type="submit">
                <Save aria-hidden="true" /> Salvar tarifa
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
