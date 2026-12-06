import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import type { FormEvent } from 'react'
import { Save } from 'lucide-react'
import { money, number, priceQuote, type Database, type Sheet } from '@/lib/domain'
import Modal from '@/components/Modal'
import Field from '@/components/Field'
import { Button } from '@/components/ui/button'

type ProductDraft = { name: string; sku: string; category: string }
type PricingSaveDialogProps = {
  db: Database
  sheet: Sheet
  calculated: ReturnType<typeof priceQuote>
  editingProduct: string
  productDraft: ProductDraft
  setProductDraft: (draft: ProductDraft) => void
  onClose: () => void
  onSave: (event: FormEvent<HTMLFormElement>) => void
}

export default function PricingSaveDialog({
  db,
  sheet,
  calculated,
  editingProduct,
  productDraft,
  setProductDraft,
  onClose,
  onSave,
}: PricingSaveDialogProps) {
  return (
    <Modal
      title={editingProduct ? 'Salvar nova versão' : 'Salvar produto e ficha'}
      eyebrow="REVISÃO DA PRECIFICAÇÃO"
      onClose={() => onClose()}
    >
      <div className="mb-5 grid grid-cols-2 gap-3 rounded-xl border border-border bg-elevated p-4 [&>div]:flex [&>div]:flex-col [&>div]:gap-1 [&>div:first-child]:col-span-2 [&>div:first-child]:border-b [&>div:first-child]:border-border [&>div:first-child]:pb-3 [&_span]:text-xs [&_span]:text-text-secondary [&_strong]:text-base [&_strong]:text-text-primary [&>div:first-child_strong]:text-2xl [&_p]:col-span-2 [&_p]:mb-0 [&_p]:border-t [&_p]:border-border [&_p]:pt-3 [&_p]:text-xs [&_p]:leading-5 [&_p]:text-text-secondary">
        <div>
          <span>Preço por unidade</span>
          <strong>{money(calculated.unitPrice)}</strong>
        </div>
        <div>
          <span>Custo por unidade</span>
          <strong>{money(calculated.unitCost)}</strong>
        </div>
        <div>
          <span>Lote de {sheet.batch} unidades</span>
          <strong>{money(calculated.batchPrice)}</strong>
        </div>
        <p>
          {calculated.assumptions.printerName} · {calculated.assumptions.channelName} ·{' '}
          {sheet.mode === 'cost' ? 'Acréscimo' : 'Margem'} de{' '}
          {calculated.effectiveMargin == null ? '—' : `${number(calculated.effectiveMargin)}%`}
        </p>
      </div>
      <form className="grid gap-4" onSubmit={onSave}>
        <div className="grid grid-cols-2 gap-[13px] max-[620px]:grid-cols-1">
          <Field label="Nome do produto">
            <Input
              value={productDraft.name}
              onChange={(event) =>
                setProductDraft({
                  ...productDraft,
                  name: event.target.value,
                })
              }
              placeholder="Ex.: Chaveiro personalizado"
              required
            />
          </Field>
          <Field label="SKU">
            <Input
              value={productDraft.sku}
              onChange={(event) =>
                setProductDraft({
                  ...productDraft,
                  sku: event.target.value,
                })
              }
              placeholder="Ex.: CHV-001"
              required
            />
          </Field>
        </div>
        <Field label="Categoria (opcional)">
          <Select
            value={productDraft.category}
            onChange={(event) =>
              setProductDraft({
                ...productDraft,
                category: event.target.value,
              })
            }
          >
            <option value="">Sem categoria</option>
            {db.settings.productCategories.map((category) => (
              <option value={category} key={category}>
                {category}
              </option>
            ))}
          </Select>
        </Field>
        <div className="mt-1 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="appOutline" size="app" onClick={() => onClose()}>
            Voltar
          </Button>
          <Button type="submit" variant="gradient" size="app">
            <Save aria-hidden="true" /> Confirmar salvamento
          </Button>
        </div>
      </form>
    </Modal>
  )
}
