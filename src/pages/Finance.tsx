import { useState } from 'react'
import { Boxes, CalendarDays, CircleDollarSign, Clock3, TrendingDown } from 'lucide-react'
import {
  cashPaidInPeriod,
  expensesInPeriod,
  materialBalance,
  money,
  paidAmount,
  purchaseTotal,
} from '../lib/domain'
import Field from '../components/Field'
import SectionHeading from '../components/SectionHeading'
import { useAppStore } from '../store/useAppStore'

const monthRange = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const last = new Date(year, now.getMonth() + 1, 0).getDate()
  return { from: `${year}-${month}-01`, to: `${year}-${month}-${last}` }
}

export default function Finance() {
  const { db } = useAppStore()
  const [period, setPeriod] = useState(monthRange)
  const payments = cashPaidInPeriod(db, period.from, period.to)
  const expenses = expensesInPeriod(db, period.from, period.to)
  const investments = db.purchases
    .filter(
      (purchase) =>
        purchase.classification === 'investment' &&
        purchase.purchaseDate >= period.from &&
        purchase.purchaseDate <= period.to,
    )
    .reduce((sum, purchase) => sum + purchaseTotal(purchase) * (purchase.reversalOfId ? -1 : 1), 0)
  const pending = db.purchases
    .filter(
      (purchase) =>
        !purchase.reversalOfId && !db.purchases.some((item) => item.reversalOfId === purchase.id),
    )
    .reduce(
      (sum, purchase) => sum + Math.max(0, purchaseTotal(purchase) - paidAmount(db, purchase.id)),
      0,
    )
  const inventory = db.materials.reduce(
    (sum, material) => sum + materialBalance(material.id, db.movements).value,
    0,
  )

  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">CAIXA, RESULTADO & PATRIMÔNIO</span>
          <h1>Financeiro</h1>
          <p>Acompanhe obrigações e despesas sem confundir compras com consumo.</p>
        </div>
        <div className="period-picker">
          <CalendarDays size={18} aria-hidden="true" />
          <Field label="De">
            <input
              type="date"
              value={period.from}
              onChange={(event) => setPeriod({ ...period, from: event.target.value })}
            />
          </Field>
          <Field label="Até">
            <input
              type="date"
              value={period.to}
              onChange={(event) => setPeriod({ ...period, to: event.target.value })}
            />
          </Field>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-icon pink">
            <TrendingDown />
          </span>
          <small>Pagamentos no período</small>
          <strong>{money(payments)}</strong>
          <span>Saída líquida de caixa</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon yellow">
            <Clock3 />
          </span>
          <small>Obrigações pendentes</small>
          <strong>{money(pending)}</strong>
          <span>Independentemente do período</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon orange">
            <CircleDollarSign />
          </span>
          <small>Despesas operacionais</small>
          <strong>{money(expenses)}</strong>
          <span>Por competência no período</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon teal">
            <Boxes />
          </span>
          <small>Estoque de materiais</small>
          <strong>{money(inventory)}</strong>
          <span>Patrimônio atual pelo custo</span>
        </div>
      </div>
      <div className="dashboard-bottom">
        <section className="panel">
          <SectionHeading eyebrow="RESULTADO" title="O que já pode ser apurado" />
          <div className="result-line">
            <span>Despesas operacionais</span>
            <strong>{money(expenses)}</strong>
          </div>
          <div className="result-line">
            <span>Investimentos separados</span>
            <strong>{money(investments)}</strong>
          </div>
          <p className="modal-explanation">
            Compras de materiais permanecem no estoque. Elas chegarão ao resultado somente pelo
            consumo na produção e pela venda dos produtos acabados.
          </p>
        </section>
        <section className="panel attention">
          <SectionHeading eyebrow="PRÓXIMA INTEGRAÇÃO" title="Receita e lucro" />
          <div className="quiet-message">
            Receitas, custo dos produtos vendidos e lucro operacional serão habilitados com Vendas.
            Até lá, o sistema evita mostrar um lucro incompleto como se fosse definitivo.
          </div>
        </section>
      </div>
    </>
  )
}
