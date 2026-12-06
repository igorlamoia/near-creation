import { Select } from '@/components/ui/select'
import type { SetStateAction } from 'react'
import { Plus, X } from 'lucide-react'
import type { Database, Sheet } from '@/lib/domain'
import DecimalInput from '@/components/DecimalInput'
import IconAction from '@/components/IconAction'

type SupplyLinesProps = {
  db: Database
  sheet: Sheet
  setSheet: (sheet: SetStateAction<Sheet>) => void
}

export default function SupplyLines({ db, sheet, setSheet }: SupplyLinesProps) {
  return (
    <>
      <div className="flex items-center justify-between border-t border-border pt-[17px] text-[11px] [&_strong]:text-text-primary">
        <strong>Acessórios e embalagem</strong>
        <button
          type="button"
          className="inline-flex items-center gap-1 border-0 bg-transparent p-[5px] text-[11px] font-bold text-brand-purple hover:text-brand-pink hover:underline"
          onClick={() =>
            setSheet({
              ...sheet,
              lines: [...sheet.lines, { materialId: '', quantity: 0 }],
            })
          }
        >
          <Plus size={16} aria-hidden="true" /> Adicionar insumo
        </button>
      </div>
      {sheet.lines.map((line, index) => (
        <div
          className="grid grid-cols-[1fr_110px_36px] gap-2 max-[620px]:grid-cols-[1fr_85px_36px]"
          key={index}
        >
          <Select
            value={line.materialId}
            onChange={(e) =>
              setSheet({
                ...sheet,
                lines: sheet.lines.map((item, i) =>
                  i === index ? { ...item, materialId: e.target.value } : item,
                ),
              })
            }
            required
          >
            <option value="">Selecione um insumo</option>
            {db.materials
              .filter((m) => m.kind !== 'Filamento')
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.unit})
                </option>
              ))}
          </Select>
          <DecimalInput
            aria-label="Quantidade por unidade"
            min="0"
            step="any"
            value={line.quantity}
            onValueChange={(value) =>
              setSheet({
                ...sheet,
                lines: sheet.lines.map((item, i) =>
                  i === index
                    ? {
                        ...item,
                        quantity: value ?? 0,
                      }
                    : item,
                ),
              })
            }
            placeholder="Qtd./un."
            required
          />
          <IconAction
            icon={X}
            tone="pink"
            label="Remover insumo"
            onClick={() =>
              setSheet({
                ...sheet,
                lines: sheet.lines.filter((_, i) => i !== index),
              })
            }
          />
        </div>
      ))}
      {!sheet.lines.length && (
        <p className="m-0 text-[10px] text-text-secondary">
          Adicione elos, embalagens ou outros insumos se necessário.
        </p>
      )}
    </>
  )
}
