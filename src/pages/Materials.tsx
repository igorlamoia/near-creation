import { useState, type FormEvent } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  History,
  Pencil,
  Plus,
  RotateCcw,
  Save,
} from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import {
  type Material,
  type MaterialKind,
  type MaterialMovement,
  id,
  materialBalance,
  money,
  number,
  postMaterialAdjustment,
  reverseMaterialAdjustment,
  today,
} from '../lib/domain'
import DecimalInput from '../components/DecimalInput'
import Empty from '../components/Empty'
import Field from '../components/Field'
import IconAction from '../components/IconAction'
import MaterialColorInput, { MaterialColor } from '../components/MaterialColorInput'
import Modal from '../components/Modal'
import SectionHeading from '../components/SectionHeading'
import { normalizeMaterialColor } from '../lib/materialColor'
import { useAppStore } from '../store/useAppStore'
import { SegmentedControl } from '../components/ui/segmented-control'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table'

const categories: { kind: MaterialKind; title: string; unit: Material['unit'] }[] = [
  { kind: 'Filamento', title: 'Filamentos', unit: 'kg' },
  { kind: 'Embalagem', title: 'Embalagens', unit: 'un' },
  { kind: 'Acessório', title: 'Acessórios', unit: 'un' },
  { kind: 'Outro', title: 'Outros', unit: 'un' },
]

const movementLabel: Record<MaterialMovement['type'], string> = {
  purchase: 'Compra',
  adjustment_in: 'Ajuste de entrada',
  adjustment_out: 'Ajuste de saída',
  opening_balance: 'Saldo inicial',
  reversal: 'Estorno',
  legacy: 'Histórico legado',
}

export default function Materials() {
  const { db, commit, setNotice: flash } = useAppStore()
  const navigate = useNavigate()
  const [materialModal, setMaterialModal] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [materialDraft, setMaterialDraft] = useState({
    name: '',
    kind: 'Filamento' as MaterialKind,
    unit: 'kg' as Material['unit'],
    minimum: 0,
    color: '',
  })
  const [adjustmentMaterialId, setAdjustmentMaterialId] = useState('')
  const [adjustment, setAdjustment] = useState({
    direction: 'out' as 'in' | 'out',
    quantity: 0,
    unitCost: 0,
    date: today(),
    note: '',
  })
  const [reversalId, setReversalId] = useState('')
  const [reversal, setReversal] = useState({ date: today(), note: '' })
  const summaries = db.materials.map((material) => ({
    material,
    balance: materialBalance(material.id, db.movements),
  }))

  function openNew(kind: MaterialKind) {
    const category = categories.find((item) => item.kind === kind)!
    setEditingId('')
    setMaterialDraft({ name: '', kind, unit: category.unit, minimum: 0, color: '' })
    setMaterialModal(true)
  }

  function openEdit(material: Material) {
    setEditingId(material.id)
    setMaterialDraft({
      name: material.name,
      kind: material.kind,
      unit: material.unit,
      minimum: material.minimum,
      color: material.color ?? '',
    })
    setMaterialModal(true)
  }

  async function saveMaterial(event: FormEvent) {
    event.preventDefault()
    const name = materialDraft.name.trim()
    if (!name) return flash('Informe o nome do material.')
    if (!Number.isFinite(materialDraft.minimum) || materialDraft.minimum < 0)
      return flash('Informe um estoque mínimo válido.')
    if (materialDraft.kind === 'Filamento' && materialDraft.unit !== 'kg')
      return flash('Filamentos devem ser cadastrados em kg.')
    const color = normalizeMaterialColor(materialDraft.color)
    if (materialDraft.color.trim() && !color) return flash('Informe uma cor HEX ou RGB válida.')
    const existing = db.materials.find((material) => material.id === editingId)
    if (
      existing &&
      db.movements.some((movement) => movement.materialId === existing.id) &&
      (existing.kind !== materialDraft.kind || existing.unit !== materialDraft.unit)
    )
      return flash('Tipo e unidade não podem mudar depois da primeira movimentação.')
    const material: Material = {
      id: existing?.id ?? id(),
      name,
      kind: materialDraft.kind,
      unit: materialDraft.unit,
      minimum: materialDraft.minimum,
      color,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    }
    const materials = existing
      ? db.materials.map((item) => (item.id === existing.id ? material : item))
      : [...db.materials, material]
    if (
      await commit({ ...db, materials }, existing ? 'Material atualizado.' : 'Material cadastrado.')
    )
      setMaterialModal(false)
  }

  function openAdjustment(materialId: string) {
    setAdjustmentMaterialId(materialId)
    setAdjustment({ direction: 'out', quantity: 0, unitCost: 0, date: today(), note: '' })
  }

  async function saveAdjustment(event: FormEvent) {
    event.preventDefault()
    try {
      const next = postMaterialAdjustment(db, {
        materialId: adjustmentMaterialId,
        ...adjustment,
      })
      if (await commit(next, 'Ajuste de estoque registrado.')) setAdjustmentMaterialId('')
    } catch (error) {
      flash(error instanceof Error ? error.message : 'Não foi possível registrar o ajuste.')
    }
  }

  async function saveReversal(event: FormEvent) {
    event.preventDefault()
    try {
      const next = reverseMaterialAdjustment(db, reversalId, reversal.date, reversal.note)
      if (await commit(next, 'Ajuste estornado.')) setReversalId('')
    } catch (error) {
      flash(error instanceof Error ? error.message : 'Não foi possível estornar o ajuste.')
    }
  }

  const selected = db.materials.find((material) => material.id === adjustmentMaterialId)
  const adjustmentMovements = new Set(
    db.movements
      .filter((movement) => movement.reversesMovementId)
      .map((movement) => movement.reversesMovementId),
  )

  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">ESTOQUE DE INSUMOS</span>
          <h1>Materiais e insumos</h1>
          <p>Compras, ajustes e custos preservados em um histórico auditável.</p>
        </div>
        <button
          className="button button-primary"
          onClick={() => void navigate({ to: '/purchases' })}
        >
          <Plus aria-hidden="true" /> Registrar compra
        </button>
      </div>

      <SectionHeading eyebrow="INVENTÁRIO POR CATEGORIA" title="Seu inventário" />
      {categories.map((category) => {
        const items = summaries.filter(({ material }) => material.kind === category.kind)
        return (
          <section className="panel table-panel" key={category.kind} aria-label={category.title}>
            <div className="flex items-center justify-between">
              <SectionHeading eyebrow="SALDOS ATUAIS" title={category.title} />
              <button className="button button-primary" onClick={() => openNew(category.kind)}>
                <Plus aria-hidden="true" /> Adicionar
              </button>
            </div>
            {items.length ? (
              <div className="table-wrap">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Material</TableHead>
                      <TableHead>Cor</TableHead>
                      <TableHead>Saldo</TableHead>
                      <TableHead>Custo médio</TableHead>
                      <TableHead>Valor em estoque</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {items.map(({ material, balance }) => (
                      <TableRow key={material.id}>
                        <TableCell accentColor={material.color} className="px-2!">
                          <strong>{material.name}</strong>
                        </TableCell>

                        <TableCell>
                          <MaterialColor color={material.color} />
                        </TableCell>

                        <TableCell>
                          {number(balance.quantity, 3)} {material.unit}
                        </TableCell>

                        <TableCell>
                          {money(balance.average)}/{material.unit}
                        </TableCell>

                        <TableCell>{money(balance.value)}</TableCell>

                        <TableCell>
                          <span
                            className={`status ${
                              material.minimum > 0 && balance.quantity < material.minimum
                                ? 'warning'
                                : 'good'
                            }`}
                          >
                            {material.minimum > 0 && balance.quantity < material.minimum
                              ? 'Abaixo do mínimo'
                              : 'Em dia'}
                          </span>
                        </TableCell>

                        <TableCell className="inventory-row-actions">
                          <IconAction
                            icon={ArrowUpDown}
                            tone="blue"
                            label={`Ajustar ${material.name}`}
                            onClick={() => openAdjustment(material.id)}
                          />

                          <IconAction
                            icon={Pencil}
                            label={`Editar ${material.name}`}
                            onClick={() => openEdit(material)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <Empty
                title={`Nenhum item em ${category.title.toLowerCase()}`}
                description="Cadastre o primeiro material desta categoria."
              />
            )}
          </section>
        )
      })}

      <section className="panel table-panel">
        <SectionHeading eyebrow="HISTÓRICO IMUTÁVEL" title="Movimentações" />
        {db.movements.length ? (
          <div className="table-wrap">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Material</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Quantidade</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Observação</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...db.movements].reverse().map((movement) => {
                  const material = db.materials.find((item) => item.id === movement.materialId)
                  const canReverse =
                    movement.sourceType === 'adjustment' &&
                    !movement.reversesMovementId &&
                    !adjustmentMovements.has(movement.id)
                  return (
                    <TableRow key={movement.id}>
                      <TableCell>
                        <span className="movement-date">
                          {movement.quantityDelta < 0 ? (
                            <ArrowDown size={16} className="negative" />
                          ) : (
                            <ArrowUp size={16} className="positive" />
                          )}
                          {new Date(`${movement.occurredAt}T12:00:00`).toLocaleDateString('pt-BR')}
                        </span>
                      </TableCell>
                      <TableCell>
                        <strong>{material?.name ?? 'Material removido'}</strong>
                      </TableCell>
                      <TableCell>
                        {movementLabel[movement.type]}
                        {!movement.affectsBalance ? ' (sem efeito)' : ''}
                      </TableCell>
                      <TableCell className={movement.quantityDelta < 0 ? 'negative' : 'positive'}>
                        {movement.quantityDelta > 0 ? '+' : ''}
                        {number(movement.quantityDelta, 3)}
                      </TableCell>
                      <TableCell>{money(movement.valueDelta)}</TableCell>
                      <TableCell>{movement.note || '—'}</TableCell>
                      <TableCell>
                        {canReverse && (
                          <IconAction
                            icon={RotateCcw}
                            tone="pink"
                            label="Estornar ajuste"
                            onClick={() => {
                              setReversalId(movement.id)
                              setReversal({ date: today(), note: '' })
                            }}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="quiet-message">
            <History size={18} /> As movimentações aparecerão aqui.
          </div>
        )}
      </section>

      {materialModal && (
        <Modal
          title={editingId ? 'Editar material' : 'Adicionar material'}
          eyebrow="CADASTRO"
          onClose={() => setMaterialModal(false)}
        >
          <form className="form-grid" onSubmit={saveMaterial}>
            <Field label="Nome">
              <input
                value={materialDraft.name}
                onChange={(event) =>
                  setMaterialDraft({ ...materialDraft, name: event.target.value })
                }
                required
              />
            </Field>
            <div className="form-row">
              <Field label="Tipo">
                <select
                  value={materialDraft.kind}
                  onChange={(event) => {
                    const kind = event.target.value as MaterialKind
                    setMaterialDraft({
                      ...materialDraft,
                      kind,
                      unit: categories.find((item) => item.kind === kind)!.unit,
                    })
                  }}
                >
                  {categories.map((item) => (
                    <option key={item.kind}>{item.kind}</option>
                  ))}
                </select>
              </Field>
              <Field label="Unidade">
                <select
                  value={materialDraft.unit}
                  onChange={(event) =>
                    setMaterialDraft({
                      ...materialDraft,
                      unit: event.target.value as Material['unit'],
                    })
                  }
                  disabled={materialDraft.kind === 'Filamento'}
                >
                  <option value="kg">kg</option>
                  <option value="un">un</option>
                  <option value="ml">ml</option>
                </select>
              </Field>
            </div>
            <Field label="Estoque mínimo">
              <DecimalInput
                min="0"
                step="any"
                value={materialDraft.minimum}
                onValueChange={(value) =>
                  setMaterialDraft({ ...materialDraft, minimum: value ?? 0 })
                }
              />
            </Field>
            <MaterialColorInput
              id="material-color"
              value={materialDraft.color}
              onChange={(color) => setMaterialDraft({ ...materialDraft, color })}
            />
            <button className="button button-primary" type="submit">
              <Save aria-hidden="true" /> Salvar material
            </button>
          </form>
        </Modal>
      )}

      {selected && (
        <Modal
          title={`Ajustar ${selected.name}`}
          eyebrow="MOVIMENTAÇÃO"
          onClose={() => setAdjustmentMaterialId('')}
        >
          <form className="form-grid" onSubmit={saveAdjustment}>
            <SegmentedControl
              label="Tipo de ajuste"
              value={adjustment.direction}
              onValueChange={(direction) => setAdjustment({ ...adjustment, direction })}
              options={[
                { value: 'out', label: 'Saída' },
                { value: 'in', label: 'Entrada' },
              ]}
            />
            <div className="form-row">
              <Field label={`Quantidade (${selected.unit})`}>
                <DecimalInput
                  min="0.000001"
                  step="any"
                  value={adjustment.quantity}
                  onValueChange={(value) => setAdjustment({ ...adjustment, quantity: value ?? 0 })}
                  required
                />
              </Field>
              {adjustment.direction === 'in' && (
                <Field label={`Custo por ${selected.unit}`}>
                  <DecimalInput
                    min="0"
                    step="any"
                    value={adjustment.unitCost}
                    onValueChange={(value) =>
                      setAdjustment({ ...adjustment, unitCost: value ?? 0 })
                    }
                    required
                  />
                </Field>
              )}
              <Field label="Data">
                <input
                  type="date"
                  value={adjustment.date}
                  onChange={(event) => setAdjustment({ ...adjustment, date: event.target.value })}
                  required
                />
              </Field>
            </div>
            <Field label="Justificativa">
              <input
                value={adjustment.note}
                onChange={(event) => setAdjustment({ ...adjustment, note: event.target.value })}
                required
              />
            </Field>
            <button className="button button-primary" type="submit">
              <Save aria-hidden="true" /> Registrar ajuste
            </button>
          </form>
        </Modal>
      )}

      {reversalId && (
        <Modal
          title="Estornar ajuste"
          eyebrow="CORREÇÃO AUDITÁVEL"
          onClose={() => setReversalId('')}
        >
          <form className="form-grid" onSubmit={saveReversal}>
            <p className="modal-explanation">
              O evento original será preservado e uma movimentação inversa será registrada.
            </p>
            <Field label="Data do estorno">
              <input
                type="date"
                value={reversal.date}
                onChange={(event) => setReversal({ ...reversal, date: event.target.value })}
                required
              />
            </Field>
            <Field label="Motivo">
              <input
                value={reversal.note}
                onChange={(event) => setReversal({ ...reversal, note: event.target.value })}
                required
              />
            </Field>
            <button className="button button-danger" type="submit">
              <RotateCcw aria-hidden="true" /> Confirmar estorno
            </button>
          </form>
        </Modal>
      )}
    </>
  )
}
