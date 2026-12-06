import { Select } from '@/components/ui/select'
import type { Dispatch, SetStateAction } from 'react'
import { Plus, X } from 'lucide-react'
import { type Database, type Sheet, materialBalance, money } from '../lib/domain'
import IconAction from './IconAction'
import DecimalInput from './DecimalInput'
import { fieldStyles } from './Field'

export default function FilamentFields({
  db,
  sheet,
  setSheet,
}: {
  db: Database
  sheet: Sheet
  setSheet: Dispatch<SetStateAction<Sheet>>
}) {
  const available = db.materials.filter(
    (material) => material.kind === 'Filamento' && material.unit === 'kg',
  )
  const update = (index: number, changes: Partial<Sheet['filaments'][number]>) => {
    setSheet((previous) => ({
      ...previous,
      filaments: previous.filaments.map((line, position) =>
        position === index ? { ...line, ...changes } : line,
      ),
    }))
  }
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between border-t border-border pt-[17px] text-[11px] [&_strong]:text-text-primary">
        <strong>Filamentos por unidade</strong>
        <button
          type="button"
          className="inline-flex items-center gap-1 border-0 bg-transparent p-[5px] text-[11px] font-bold text-brand-purple hover:text-brand-pink hover:underline"
          onClick={() =>
            setSheet((previous) => ({
              ...previous,
              filaments: [...previous.filaments, { materialId: '', weightGrams: 0 }],
            }))
          }
        >
          <Plus size={16} aria-hidden="true" /> Adicionar filamento
        </button>
      </div>
      {sheet.filaments.map((line, index) => (
        <div
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.25rem] items-end gap-2 max-[620px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem]"
          key={index}
        >
          <label className={fieldStyles}>
            <span>Filamento {index + 1}</span>
            <Select
              value={line.materialId}
              onChange={(event) => update(index, { materialId: event.target.value })}
              required
            >
              <option value="">Selecione</option>
              {available.map((material) => (
                <option key={material.id} value={material.id}>
                  {material.name} · {money(materialBalance(material.id, db.movements).average)}
                  /kg
                </option>
              ))}
            </Select>
          </label>
          <label className={fieldStyles}>
            <span>Peso por unidade (g)</span>
            <DecimalInput
              min="0.000001"
              step="any"
              value={line.weightGrams}
              placeholder="Ex.: 25"
              onValueChange={(value) => update(index, { weightGrams: value ?? 0 })}
              required
            />
          </label>
          <IconAction
            icon={X}
            tone="pink"
            label={`Remover filamento ${index + 1}`}
            onClick={() =>
              setSheet((previous) => ({
                ...previous,
                filaments: previous.filaments.filter((_, position) => position !== index),
              }))
            }
          />
        </div>
      ))}
      {!sheet.filaments.length && (
        <p className="m-0 text-[10px] text-text-secondary">
          Adicione ao menos um filamento para calcular o custo.
        </p>
      )}
    </div>
  )
}
