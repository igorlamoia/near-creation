import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useState, type FormEvent } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  History,
  Pencil,
  Plus,
  ReceiptText,
  RotateCcw,
  Save,
  ShoppingCart,
} from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import PageHeader from '../components/PageHeader'
import QuietMessage from '../components/QuietMessage'
import { Panel } from '../components/ui/panel'
import { StatusBadge } from '../components/ui/status-badge'
import { cn } from '@/lib/utils'
import { Button } from '../components/ui/button'
import {
  type Material,
  type MaterialKind,
  type MaterialMovement,
  type ExpenseClassification,
  id,
  materialBalance,
  money,
  number,
  postMaterialAdjustment,
  upsertMaterialWithPurchase,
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

const emptyPurchaseDraft = () => ({
  quantity: 0,
  unitCost: 0,
  classification: 'variable' as ExpenseClassification,
  category: '',
  purchaseDate: today(),
  dueDate: today(),
  notes: '',
  payNow: false,
  paymentDate: today(),
  paymentMethod: '',
})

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
  const [registerPurchase, setRegisterPurchase] = useState(false)
  const [purchaseDraft, setPurchaseDraft] = useState(emptyPurchaseDraft)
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
    setRegisterPurchase(false)
    setPurchaseDraft(emptyPurchaseDraft())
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
    setRegisterPurchase(false)
    setPurchaseDraft(emptyPurchaseDraft())
    setMaterialModal(true)
  }

  function openPurchase(material: Material) {
    openEdit(material)
    setRegisterPurchase(true)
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
    try {
      const next = upsertMaterialWithPurchase(
        db,
        material,
        registerPurchase
          ? {
              classification: purchaseDraft.classification,
              category: purchaseDraft.category,
              purchaseDate: purchaseDraft.purchaseDate,
              dueDate: purchaseDraft.dueDate,
              notes: purchaseDraft.notes,
              quantity: purchaseDraft.quantity,
              unitCost: purchaseDraft.unitCost,
              payment: purchaseDraft.payNow
                ? {
                    date: purchaseDraft.paymentDate,
                    method: purchaseDraft.paymentMethod,
                  }
                : undefined,
            }
          : undefined,
      )
      const message = registerPurchase
        ? existing
          ? 'Compra e estoque registrados.'
          : 'Material, compra e estoque registrados.'
        : existing
          ? 'Material atualizado.'
          : 'Material cadastrado.'
      if (await commit(next, message)) setMaterialModal(false)
    } catch (error) {
      flash(
        error instanceof Error ? error.message : 'Não foi possível salvar o material e a compra.',
      )
    }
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
      <PageHeader
        eyebrow="ESTOQUE DE INSUMOS"
        title="Materiais e insumos"
        description="Compras, ajustes e custos preservados em um histórico auditável."
        action={
          <Button variant="gradient" size="app" onClick={() => void navigate({ to: '/purchases' })}>
            <ReceiptText aria-hidden="true" /> Ver despesas e compras
          </Button>
        }
      />

      <SectionHeading eyebrow="INVENTÁRIO POR CATEGORIA" title="Seu inventário" />
      {categories.map((category) => {
        const items = summaries.filter(({ material }) => material.kind === category.kind)
        return (
          <Panel
            variant="table"
            className="mt-[18px]"
            key={category.kind}
            aria-label={category.title}
          >
            <div className="flex items-center justify-between">
              <SectionHeading eyebrow="SALDOS ATUAIS" title={category.title} />
              <Button variant="gradient" size="app" onClick={() => openNew(category.kind)}>
                <Plus aria-hidden="true" /> Adicionar
              </Button>
            </div>
            {items.length ? (
              <div className="overflow-auto">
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
                        <TableCell accentColor={material.color} className="px-2">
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
                          <StatusBadge
                            tone={
                              material.minimum > 0 && balance.quantity < material.minimum
                                ? 'warning'
                                : 'good'
                            }
                          >
                            {material.minimum > 0 && balance.quantity < material.minimum
                              ? 'Abaixo do mínimo'
                              : 'Em dia'}
                          </StatusBadge>
                        </TableCell>

                        <TableCell className="whitespace-nowrap [&_[data-slot=button]+[data-slot=button]]:ml-2">
                          <IconAction
                            icon={ShoppingCart}
                            tone="blue"
                            label={`Registrar compra de ${material.name}`}
                            onClick={() => openPurchase(material)}
                          />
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
          </Panel>
        )
      })}

      <Panel variant="table" className="mt-[18px]">
        <SectionHeading eyebrow="HISTÓRICO IMUTÁVEL" title="Movimentações" />
        {db.movements.length ? (
          <div className="overflow-auto">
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
                        <span className="inline-flex items-center gap-2">
                          {movement.quantityDelta < 0 ? (
                            <ArrowDown size={16} className="text-brand-pink" />
                          ) : (
                            <ArrowUp size={16} className="text-brand-blue" />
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
                      <TableCell
                        className={cn(
                          movement.quantityDelta < 0 ? 'text-brand-pink' : 'text-brand-blue',
                        )}
                      >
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
          <QuietMessage>
            <History size={18} /> As movimentações aparecerão aqui.
          </QuietMessage>
        )}
      </Panel>

      {materialModal && (
        <Modal
          title={editingId ? 'Editar material' : 'Adicionar material'}
          eyebrow="CADASTRO"
          onClose={() => setMaterialModal(false)}
        >
          <form className="grid gap-4" onSubmit={saveMaterial}>
            <Field label="Nome">
              <Input
                value={materialDraft.name}
                onChange={(event) =>
                  setMaterialDraft({ ...materialDraft, name: event.target.value })
                }
                required
              />
            </Field>
            <div className="grid grid-cols-2 gap-[13px] max-[620px]:grid-cols-1">
              <Field label="Tipo">
                <Select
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
                </Select>
              </Field>
              <Field label="Unidade">
                <Select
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
                </Select>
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
            <label className="flex items-center gap-3 rounded-xl border border-border bg-elevated p-3 text-sm text-text-primary [&_input]:size-4 [&_input]:accent-brand-purple">
              <input
                type="checkbox"
                checked={registerPurchase}
                onChange={(event) => setRegisterPurchase(event.target.checked)}
              />
              Registrar compra agora
            </label>
            {registerPurchase && (
              <div className="grid gap-4 rounded-xl border border-border p-4">
                <p className="text-sm text-text-secondary">
                  A compra registra a entrada no estoque e cria a obrigação financeira.
                </p>
                <div className="grid grid-cols-2 gap-3 max-[620px]:grid-cols-1">
                  <Field label={`Quantidade (${materialDraft.unit})`}>
                    <DecimalInput
                      min="0.000001"
                      step="any"
                      value={purchaseDraft.quantity}
                      onValueChange={(value) =>
                        setPurchaseDraft({ ...purchaseDraft, quantity: value ?? 0 })
                      }
                      required
                    />
                  </Field>
                  <Field label={`Custo por ${materialDraft.unit}`}>
                    <DecimalInput
                      min="0.000001"
                      step="any"
                      value={purchaseDraft.unitCost}
                      onValueChange={(value) =>
                        setPurchaseDraft({ ...purchaseDraft, unitCost: value ?? 0 })
                      }
                      required
                    />
                  </Field>
                </div>
                <p className="text-sm font-medium text-text-primary">
                  Total: {money(purchaseDraft.quantity * purchaseDraft.unitCost)}
                </p>
                <Field label="Classificação">
                  <Select
                    value={purchaseDraft.classification}
                    onChange={(event) =>
                      setPurchaseDraft({
                        ...purchaseDraft,
                        classification: event.target.value as ExpenseClassification,
                      })
                    }
                  >
                    <option value="variable">Custo variável</option>
                    <option value="fixed">Custo fixo</option>
                    <option value="investment">Investimento</option>
                  </Select>
                </Field>
                <Field label="Categoria financeira">
                  <Select
                    value={purchaseDraft.category}
                    onChange={(event) =>
                      setPurchaseDraft({ ...purchaseDraft, category: event.target.value })
                    }
                    required
                  >
                    <option value="">Selecione uma categoria</option>
                    {db.settings.expenseCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </Select>
                  {!db.settings.expenseCategories.length && (
                    <small>Cadastre uma categoria financeira em Configurações.</small>
                  )}
                </Field>
                <div className="grid grid-cols-2 gap-3 max-[620px]:grid-cols-1">
                  <Field label="Data da compra">
                    <Input
                      type="date"
                      value={purchaseDraft.purchaseDate}
                      onChange={(event) =>
                        setPurchaseDraft({ ...purchaseDraft, purchaseDate: event.target.value })
                      }
                      required
                    />
                  </Field>
                  <Field label="Vencimento">
                    <Input
                      type="date"
                      value={purchaseDraft.dueDate}
                      onChange={(event) =>
                        setPurchaseDraft({ ...purchaseDraft, dueDate: event.target.value })
                      }
                      required
                    />
                  </Field>
                </div>
                <Field label="Observações">
                  <Textarea
                    value={purchaseDraft.notes}
                    onChange={(event) =>
                      setPurchaseDraft({ ...purchaseDraft, notes: event.target.value })
                    }
                  />
                </Field>
                <label className="flex items-center gap-3 text-sm text-text-primary [&_input]:size-4 [&_input]:accent-brand-purple">
                  <input
                    type="checkbox"
                    checked={purchaseDraft.payNow}
                    onChange={(event) =>
                      setPurchaseDraft({ ...purchaseDraft, payNow: event.target.checked })
                    }
                  />
                  Registrar pagamento integral agora
                </label>
                {purchaseDraft.payNow && (
                  <div className="grid grid-cols-2 gap-3 max-[620px]:grid-cols-1">
                    <Field label="Data do pagamento">
                      <Input
                        type="date"
                        value={purchaseDraft.paymentDate}
                        onChange={(event) =>
                          setPurchaseDraft({ ...purchaseDraft, paymentDate: event.target.value })
                        }
                        required
                      />
                    </Field>
                    <Field label="Forma de pagamento">
                      <Input
                        value={purchaseDraft.paymentMethod}
                        onChange={(event) =>
                          setPurchaseDraft({ ...purchaseDraft, paymentMethod: event.target.value })
                        }
                        required
                      />
                    </Field>
                  </div>
                )}
              </div>
            )}
            <Button variant="gradient" size="app" type="submit">
              <Save aria-hidden="true" />{' '}
              {registerPurchase ? 'Salvar material e compra' : 'Salvar material'}
            </Button>
          </form>
        </Modal>
      )}

      {selected && (
        <Modal
          title={`Ajustar ${selected.name}`}
          eyebrow="MOVIMENTAÇÃO"
          onClose={() => setAdjustmentMaterialId('')}
        >
          <form className="grid gap-4" onSubmit={saveAdjustment}>
            <SegmentedControl
              label="Tipo de ajuste"
              value={adjustment.direction}
              onValueChange={(direction) => setAdjustment({ ...adjustment, direction })}
              options={[
                { value: 'out', label: 'Saída' },
                { value: 'in', label: 'Entrada' },
              ]}
            />
            <div className="grid grid-cols-2 gap-[13px] max-[620px]:grid-cols-1">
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
                <Input
                  type="date"
                  value={adjustment.date}
                  onChange={(event) => setAdjustment({ ...adjustment, date: event.target.value })}
                  required
                />
              </Field>
            </div>
            <Field label="Justificativa">
              <Input
                value={adjustment.note}
                onChange={(event) => setAdjustment({ ...adjustment, note: event.target.value })}
                required
              />
            </Field>
            <Button variant="gradient" size="app" type="submit">
              <Save aria-hidden="true" /> Registrar ajuste
            </Button>
          </form>
        </Modal>
      )}

      {reversalId && (
        <Modal
          title="Estornar ajuste"
          eyebrow="CORREÇÃO AUDITÁVEL"
          onClose={() => setReversalId('')}
        >
          <form className="grid gap-4" onSubmit={saveReversal}>
            <p className="text-sm leading-6 text-text-secondary">
              O evento original será preservado e uma movimentação inversa será registrada.
            </p>
            <Field label="Data do estorno">
              <Input
                type="date"
                value={reversal.date}
                onChange={(event) => setReversal({ ...reversal, date: event.target.value })}
                required
              />
            </Field>
            <Field label="Motivo">
              <Input
                value={reversal.note}
                onChange={(event) => setReversal({ ...reversal, note: event.target.value })}
                required
              />
            </Field>
            <Button variant="danger" size="app" type="submit">
              <RotateCcw aria-hidden="true" /> Confirmar estorno
            </Button>
          </form>
        </Modal>
      )}
    </>
  )
}
