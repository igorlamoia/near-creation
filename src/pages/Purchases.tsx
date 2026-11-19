import { useMemo, useState, type FormEvent } from 'react'
import { CreditCard, Eye, Plus, RotateCcw, Save, X } from 'lucide-react'
import {
  type ExpenseClassification,
  type PurchaseKind,
  id,
  money,
  paidAmount,
  postPurchase,
  postedReversal,
  purchasePaymentStatus,
  purchaseTotal,
  recordPayment,
  reversePayment,
  reversePurchase,
  today,
} from '../lib/domain'
import DecimalInput from '../components/DecimalInput'
import Empty from '../components/Empty'
import Field from '../components/Field'
import IconAction from '../components/IconAction'
import Modal from '../components/Modal'
import SectionHeading from '../components/SectionHeading'
import { SegmentedControl } from '../components/ui/segmented-control'
import { useAppStore } from '../store/useAppStore'

type LineDraft = { id: string; materialId: string; quantity: number; unitCost: number }
const blankLine = (): LineDraft => ({ id: id(), materialId: '', quantity: 0, unitCost: 0 })
const classificationLabels: Record<ExpenseClassification, string> = {
  variable: 'Custo variável',
  fixed: 'Custo fixo',
  investment: 'Investimento',
}

export default function Purchases() {
  const { db, commit, setNotice: flash } = useAppStore()
  const [createOpen, setCreateOpen] = useState(false)
  const [draft, setDraft] = useState({
    kind: 'materials' as PurchaseKind,
    classification: 'variable' as ExpenseClassification,
    category: '',
    description: '',
    purchaseDate: today(),
    dueDate: today(),
    notes: '',
    amount: 0,
    lines: [blankLine()],
    payNow: false,
    paymentDate: today(),
    paymentMethod: '',
  })
  const [paymentPurchaseId, setPaymentPurchaseId] = useState('')
  const [paymentDraft, setPaymentDraft] = useState({
    amount: 0,
    date: today(),
    method: '',
    note: '',
  })
  const [detailId, setDetailId] = useState('')
  const [reversalPurchaseId, setReversalPurchaseId] = useState('')
  const [reversalDraft, setReversalDraft] = useState({ date: today(), note: '' })
  const [paymentReversalId, setPaymentReversalId] = useState('')
  const [paymentReversalDraft, setPaymentReversalDraft] = useState({
    date: today(),
    method: '',
    note: '',
  })
  const [filters, setFilters] = useState({
    search: '',
    kind: 'all',
    status: 'all',
    from: '',
    to: '',
  })

  const activePurchases = db.purchases.filter((purchase) => !purchase.reversalOfId)
  const filtered = useMemo(
    () =>
      activePurchases.filter((purchase) => {
        const status = purchasePaymentStatus(db, purchase)
        return (
          (!filters.search ||
            purchase.description.toLowerCase().includes(filters.search.toLowerCase())) &&
          (filters.kind === 'all' || purchase.kind === filters.kind) &&
          (filters.status === 'all' || status === filters.status) &&
          (!filters.from || purchase.purchaseDate >= filters.from) &&
          (!filters.to || purchase.purchaseDate <= filters.to)
        )
      }),
    [activePurchases, db, filters],
  )
  const pending = activePurchases
    .filter((purchase) => !postedReversal(db, purchase.id))
    .reduce(
      (sum, purchase) => sum + Math.max(0, purchaseTotal(purchase) - paidAmount(db, purchase.id)),
      0,
    )
  const paid = db.payments.reduce((sum, payment) => sum + payment.amount, 0)
  const inventoryPurchases = activePurchases
    .filter((purchase) => purchase.kind === 'materials')
    .reduce(
      (sum, purchase) => sum + purchaseTotal(purchase) * (postedReversal(db, purchase.id) ? 0 : 1),
      0,
    )

  function openCreate() {
    setDraft({
      kind: 'materials',
      classification: 'variable',
      category: '',
      description: '',
      purchaseDate: today(),
      dueDate: today(),
      notes: '',
      amount: 0,
      lines: [blankLine()],
      payNow: false,
      paymentDate: today(),
      paymentMethod: '',
    })
    setCreateOpen(true)
  }

  async function savePurchase(event: FormEvent) {
    event.preventDefault()
    try {
      let next = postPurchase(db, {
        kind: draft.kind,
        classification: draft.classification,
        category: draft.category,
        description: draft.description,
        purchaseDate: draft.purchaseDate,
        dueDate: draft.dueDate,
        notes: draft.notes,
        amount: draft.amount,
        lines: draft.lines.map(({ materialId, quantity, unitCost }) => ({
          materialId,
          quantity,
          unitCost,
        })),
      })
      const purchase = next.purchases.at(-1)!
      if (draft.payNow)
        next = recordPayment(next, purchase.id, {
          amount: purchaseTotal(purchase),
          date: draft.paymentDate,
          method: draft.paymentMethod,
        })
      if (
        await commit(
          next,
          draft.kind === 'materials' ? 'Compra e estoque registrados.' : 'Despesa registrada.',
        )
      )
        setCreateOpen(false)
    } catch (error) {
      flash(error instanceof Error ? error.message : 'Não foi possível registrar o lançamento.')
    }
  }

  function openPayment(purchaseId: string) {
    const purchase = db.purchases.find((item) => item.id === purchaseId)!
    setPaymentPurchaseId(purchaseId)
    setPaymentDraft({
      amount: purchaseTotal(purchase) - paidAmount(db, purchaseId),
      date: today(),
      method: '',
      note: '',
    })
  }

  async function savePayment(event: FormEvent) {
    event.preventDefault()
    try {
      const next = recordPayment(db, paymentPurchaseId, paymentDraft)
      if (await commit(next, 'Pagamento registrado.')) setPaymentPurchaseId('')
    } catch (error) {
      flash(error instanceof Error ? error.message : 'Não foi possível registrar o pagamento.')
    }
  }

  async function undoPayment(event: FormEvent) {
    event.preventDefault()
    try {
      const next = reversePayment(db, paymentReversalId, paymentReversalDraft)
      if (await commit(next, 'Pagamento estornado no caixa.')) setPaymentReversalId('')
    } catch (error) {
      flash(error instanceof Error ? error.message : 'Não foi possível estornar o pagamento.')
    }
  }

  async function savePurchaseReversal(event: FormEvent) {
    event.preventDefault()
    try {
      const next = reversePurchase(db, reversalPurchaseId, reversalDraft.date, reversalDraft.note)
      if (await commit(next, 'Lançamento estornado.')) {
        setReversalPurchaseId('')
        setDetailId('')
      }
    } catch (error) {
      flash(error instanceof Error ? error.message : 'Não foi possível estornar o lançamento.')
    }
  }

  const detail = db.purchases.find((purchase) => purchase.id === detailId)
  const paymentPurchase = db.purchases.find((purchase) => purchase.id === paymentPurchaseId)
  const reversedPaymentIds = new Set(
    db.payments
      .filter((payment) => payment.reversesPaymentId)
      .map((payment) => payment.reversesPaymentId),
  )

  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">OBRIGAÇÕES & AQUISIÇÕES</span>
          <h1>Despesas e compras</h1>
          <p>Registre estoque, competência e pagamentos sem dupla contagem.</p>
        </div>
        <button className="button button-primary" onClick={openCreate}>
          <Plus aria-hidden="true" /> Novo lançamento
        </button>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <small>Obrigações pendentes</small>
          <strong>{money(pending)}</strong>
          <span>Saldo ainda não pago</span>
        </div>
        <div className="stat-card">
          <small>Pagamentos líquidos</small>
          <strong>{money(paid)}</strong>
          <span>Saída acumulada de caixa</span>
        </div>
        <div className="stat-card">
          <small>Compras de materiais</small>
          <strong>{money(inventoryPurchases)}</strong>
          <span>Valor adquirido para estoque</span>
        </div>
      </div>
      <section className="panel table-panel">
        <SectionHeading eyebrow="CONSULTA" title="Lançamentos" />
        <div className="filters-grid">
          <Field label="Buscar">
            <input
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              placeholder="Descrição"
            />
          </Field>
          <Field label="Tipo">
            <select
              value={filters.kind}
              onChange={(event) => setFilters({ ...filters, kind: event.target.value })}
            >
              <option value="all">Todos</option>
              <option value="materials">Compras</option>
              <option value="expense">Despesas</option>
            </select>
          </Field>
          <Field label="Situação">
            <select
              value={filters.status}
              onChange={(event) => setFilters({ ...filters, status: event.target.value })}
            >
              <option value="all">Todas</option>
              <option value="pending">Pendente</option>
              <option value="partial">Parcial</option>
              <option value="paid">Paga</option>
            </select>
          </Field>
          <Field label="De">
            <input
              type="date"
              value={filters.from}
              onChange={(event) => setFilters({ ...filters, from: event.target.value })}
            />
          </Field>
          <Field label="Até">
            <input
              type="date"
              value={filters.to}
              onChange={(event) => setFilters({ ...filters, to: event.target.value })}
            />
          </Field>
        </div>
        {filtered.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Compra</th>
                  <th>Descrição</th>
                  <th>Tipo</th>
                  <th>Classificação</th>
                  <th>Total</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {[...filtered].reverse().map((purchase) => {
                  const status = purchasePaymentStatus(db, purchase)
                  const reversed = !!postedReversal(db, purchase.id)
                  return (
                    <tr key={purchase.id}>
                      <td>
                        {new Date(`${purchase.purchaseDate}T12:00:00`).toLocaleDateString('pt-BR')}
                      </td>
                      <td>
                        <strong>{purchase.description}</strong>
                        {reversed && <small className="table-subtitle">Estornado</small>}
                      </td>
                      <td>{purchase.kind === 'materials' ? 'Compra de materiais' : 'Despesa'}</td>
                      <td>
                        {classificationLabels[purchase.classification]}
                        <small className="table-subtitle neutral">{purchase.category}</small>
                      </td>
                      <td>{money(purchaseTotal(purchase))}</td>
                      <td>
                        <span
                          className={`status ${status === 'paid' && !reversed ? 'good' : 'warning'}`}
                        >
                          {reversed
                            ? 'Estornada'
                            : status === 'paid'
                              ? 'Paga'
                              : status === 'partial'
                                ? 'Parcial'
                                : 'Pendente'}
                        </span>
                      </td>
                      <td className="inventory-row-actions">
                        <IconAction
                          icon={Eye}
                          tone="blue"
                          label="Ver detalhes"
                          onClick={() => setDetailId(purchase.id)}
                        />
                        {!reversed && status !== 'paid' && (
                          <IconAction
                            icon={CreditCard}
                            label="Registrar pagamento"
                            onClick={() => openPayment(purchase.id)}
                          />
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="Nenhum lançamento encontrado"
            description="Registre uma compra ou despesa para iniciar o controle financeiro."
          />
        )}
      </section>

      {createOpen && (
        <Modal
          title="Novo lançamento"
          eyebrow="DESPESA OU COMPRA"
          onClose={() => setCreateOpen(false)}
        >
          <form className="form-grid" onSubmit={savePurchase}>
            <SegmentedControl
              label="Tipo"
              value={draft.kind}
              onValueChange={(kind) => setDraft({ ...draft, kind })}
              options={[
                { value: 'materials', label: 'Compra de materiais' },
                { value: 'expense', label: 'Despesa' },
              ]}
            />
            <Field label="Descrição">
              <input
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                required
              />
            </Field>
            <Field label="Classificação">
              <select
                value={draft.classification}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    classification: event.target.value as ExpenseClassification,
                  })
                }
              >
                <option value="variable">Custo variável</option>
                <option value="fixed">Custo fixo</option>
                <option value="investment">Investimento</option>
              </select>
            </Field>
            <Field label="Categoria">
              <select
                value={draft.category}
                onChange={(event) => setDraft({ ...draft, category: event.target.value })}
                required
              >
                <option value="">Selecione uma categoria</option>
                {db.settings.expenseCategories.map((category) => (
                  <option value={category} key={category}>
                    {category}
                  </option>
                ))}
              </select>
              {!db.settings.expenseCategories.length && (
                <small>Cadastre uma categoria financeira em Configurações.</small>
              )}
            </Field>
            <div className="form-row">
              <Field label="Data da compra">
                <input
                  type="date"
                  value={draft.purchaseDate}
                  onChange={(event) => setDraft({ ...draft, purchaseDate: event.target.value })}
                  required
                />
              </Field>
              <Field label="Vencimento">
                <input
                  type="date"
                  value={draft.dueDate}
                  onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })}
                  required
                />
              </Field>
            </div>
            {draft.kind === 'materials' ? (
              <>
                <div className="subsection-title">
                  <strong>Materiais</strong>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setDraft({ ...draft, lines: [...draft.lines, blankLine()] })}
                  >
                    <Plus size={16} /> Adicionar linha
                  </button>
                </div>
                {draft.lines.map((line) => (
                  <div className="purchase-line" key={line.id}>
                    <select
                      aria-label="Material"
                      value={line.materialId}
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          lines: draft.lines.map((item) =>
                            item.id === line.id
                              ? { ...item, materialId: event.target.value }
                              : item,
                          ),
                        })
                      }
                    >
                      <option value="">Selecione</option>
                      {db.materials.map((material) => (
                        <option value={material.id} key={material.id}>
                          {material.name} ({material.unit})
                        </option>
                      ))}
                    </select>
                    <DecimalInput
                      aria-label="Quantidade"
                      min="0"
                      step="any"
                      value={line.quantity}
                      onValueChange={(value) =>
                        setDraft({
                          ...draft,
                          lines: draft.lines.map((item) =>
                            item.id === line.id ? { ...item, quantity: value ?? 0 } : item,
                          ),
                        })
                      }
                      placeholder="Qtd."
                    />
                    <DecimalInput
                      aria-label="Custo unitário"
                      min="0"
                      step="any"
                      value={line.unitCost}
                      onValueChange={(value) =>
                        setDraft({
                          ...draft,
                          lines: draft.lines.map((item) =>
                            item.id === line.id ? { ...item, unitCost: value ?? 0 } : item,
                          ),
                        })
                      }
                      placeholder="R$/un."
                    />
                    <IconAction
                      icon={X}
                      tone="pink"
                      label="Remover linha"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          lines: draft.lines.filter((item) => item.id !== line.id),
                        })
                      }
                    />
                  </div>
                ))}
              </>
            ) : (
              <Field label="Valor da despesa">
                <DecimalInput
                  min="0"
                  step="any"
                  value={draft.amount}
                  onValueChange={(value) => setDraft({ ...draft, amount: value ?? 0 })}
                  required
                />
              </Field>
            )}
            <Field label="Observações">
              <textarea
                value={draft.notes}
                onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
              />
            </Field>
            <label className="check-row">
              <input
                type="checkbox"
                checked={draft.payNow}
                onChange={(event) => setDraft({ ...draft, payNow: event.target.checked })}
              />{' '}
              Registrar pagamento integral agora
            </label>
            {draft.payNow && (
              <div className="form-row">
                <Field label="Data do pagamento">
                  <input
                    type="date"
                    value={draft.paymentDate}
                    onChange={(event) => setDraft({ ...draft, paymentDate: event.target.value })}
                    required
                  />
                </Field>
                <Field label="Forma de pagamento">
                  <input
                    value={draft.paymentMethod}
                    onChange={(event) => setDraft({ ...draft, paymentMethod: event.target.value })}
                    required
                  />
                </Field>
              </div>
            )}
            <button className="button button-primary" type="submit">
              <Save aria-hidden="true" /> Confirmar lançamento
            </button>
          </form>
        </Modal>
      )}

      {paymentPurchase && (
        <Modal title="Registrar pagamento" eyebrow="CAIXA" onClose={() => setPaymentPurchaseId('')}>
          <form className="form-grid" onSubmit={savePayment}>
            <p className="modal-explanation">
              Saldo de {money(purchaseTotal(paymentPurchase) - paidAmount(db, paymentPurchase.id))}{' '}
              em {paymentPurchase.description}.
            </p>
            <Field label="Valor">
              <DecimalInput
                min="0"
                step="any"
                value={paymentDraft.amount}
                onValueChange={(value) => setPaymentDraft({ ...paymentDraft, amount: value ?? 0 })}
                required
              />
            </Field>
            <div className="form-row">
              <Field label="Data">
                <input
                  type="date"
                  value={paymentDraft.date}
                  onChange={(event) =>
                    setPaymentDraft({ ...paymentDraft, date: event.target.value })
                  }
                  required
                />
              </Field>
              <Field label="Forma">
                <input
                  value={paymentDraft.method}
                  onChange={(event) =>
                    setPaymentDraft({ ...paymentDraft, method: event.target.value })
                  }
                  required
                />
              </Field>
            </div>
            <Field label="Observação">
              <input
                value={paymentDraft.note}
                onChange={(event) => setPaymentDraft({ ...paymentDraft, note: event.target.value })}
              />
            </Field>
            <button className="button button-primary" type="submit">
              <CreditCard aria-hidden="true" /> Registrar pagamento
            </button>
          </form>
        </Modal>
      )}

      {detail && (
        <Modal
          title={detail.description}
          eyebrow="DETALHE AUDITÁVEL"
          onClose={() => setDetailId('')}
        >
          <div className="document-detail">
            <p>
              <strong>Total:</strong> {money(purchaseTotal(detail))}
            </p>
            <p>
              <strong>Vencimento:</strong>{' '}
              {new Date(`${detail.dueDate}T12:00:00`).toLocaleDateString('pt-BR')}
            </p>
            {detail.lines.map((line) => (
              <div className="detail-row" key={line.id}>
                <span>
                  {db.materials.find((material) => material.id === line.materialId)?.name}
                </span>
                <strong>
                  {line.quantity} × {money(line.unitCost)}
                </strong>
              </div>
            ))}
            <SectionHeading eyebrow="CAIXA" title="Pagamentos" />
            {db.payments
              .filter((payment) => payment.purchaseId === detail.id && !payment.reversesPaymentId)
              .map((payment) => (
                <div className="detail-row" key={payment.id}>
                  <span>
                    {new Date(`${payment.date}T12:00:00`).toLocaleDateString('pt-BR')} ·{' '}
                    {payment.method}
                  </span>
                  <strong>{money(payment.amount)}</strong>
                  {!reversedPaymentIds.has(payment.id) && (
                    <IconAction
                      icon={RotateCcw}
                      tone="pink"
                      label="Estornar pagamento"
                      onClick={() => {
                        setPaymentReversalId(payment.id)
                        setPaymentReversalDraft({
                          date: today(),
                          method: payment.method,
                          note: '',
                        })
                      }}
                    />
                  )}
                </div>
              ))}
            {!postedReversal(db, detail.id) && (
              <button
                className="button button-danger"
                onClick={() => {
                  setReversalPurchaseId(detail.id)
                  setReversalDraft({ date: today(), note: '' })
                }}
              >
                <RotateCcw aria-hidden="true" /> Estornar lançamento
              </button>
            )}
          </div>
        </Modal>
      )}

      {reversalPurchaseId && (
        <Modal
          title="Estornar lançamento"
          eyebrow="CORREÇÃO AUDITÁVEL"
          onClose={() => setReversalPurchaseId('')}
        >
          <form className="form-grid" onSubmit={savePurchaseReversal}>
            <p className="modal-explanation">
              Pagamentos precisam estar estornados e o estoque deve comportar a saída.
            </p>
            <Field label="Data do estorno">
              <input
                type="date"
                value={reversalDraft.date}
                onChange={(event) =>
                  setReversalDraft({ ...reversalDraft, date: event.target.value })
                }
                required
              />
            </Field>
            <Field label="Motivo">
              <input
                value={reversalDraft.note}
                onChange={(event) =>
                  setReversalDraft({ ...reversalDraft, note: event.target.value })
                }
                required
              />
            </Field>
            <button className="button button-danger" type="submit">
              <RotateCcw aria-hidden="true" /> Confirmar estorno
            </button>
          </form>
        </Modal>
      )}
      {paymentReversalId && (
        <Modal
          title="Estornar pagamento"
          eyebrow="CORREÇÃO DE CAIXA"
          onClose={() => setPaymentReversalId('')}
        >
          <form className="form-grid" onSubmit={undoPayment}>
            <p className="modal-explanation">
              O pagamento original será preservado e uma movimentação inversa será registrada no
              caixa.
            </p>
            <div className="form-row">
              <Field label="Data do estorno">
                <input
                  type="date"
                  value={paymentReversalDraft.date}
                  onChange={(event) =>
                    setPaymentReversalDraft({
                      ...paymentReversalDraft,
                      date: event.target.value,
                    })
                  }
                  required
                />
              </Field>
              <Field label="Forma">
                <input
                  value={paymentReversalDraft.method}
                  onChange={(event) =>
                    setPaymentReversalDraft({
                      ...paymentReversalDraft,
                      method: event.target.value,
                    })
                  }
                  required
                />
              </Field>
            </div>
            <Field label="Motivo">
              <input
                value={paymentReversalDraft.note}
                onChange={(event) =>
                  setPaymentReversalDraft({
                    ...paymentReversalDraft,
                    note: event.target.value,
                  })
                }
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
