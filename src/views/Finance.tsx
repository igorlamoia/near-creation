'use client'

import { Input } from '@/components/ui/input'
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
import PageHeader from '../components/PageHeader'
import StatCard, { StatGrid } from '../components/StatCard'
import OverviewGrid from '../components/OverviewGrid'
import QuietMessage from '../components/QuietMessage'
import { Panel } from '../components/ui/panel'
import SectionHeading from '../components/SectionHeading'
import ResultLine from '../components/ResultLine'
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
      <PageHeader
        eyebrow="CAIXA, RESULTADO & PATRIMÔNIO"
        title="Financeiro"
        description="Acompanhe obrigações e despesas sem confundir compras com consumo."
        action={
          <div className="flex items-end gap-3 rounded-xl border border-border bg-surface p-3 max-[620px]:w-full max-[620px]:flex-wrap">
            <CalendarDays
              size={18}
              className="mb-3 shrink-0 text-brand-purple"
              aria-hidden="true"
            />
            <Field label="De" className="min-w-36">
              <Input
                type="date"
                value={period.from}
                onChange={(event) => setPeriod({ ...period, from: event.target.value })}
              />
            </Field>
            <Field label="Até" className="min-w-36">
              <Input
                type="date"
                value={period.to}
                onChange={(event) => setPeriod({ ...period, to: event.target.value })}
              />
            </Field>
          </div>
        }
      />
      <StatGrid>
        <StatCard
          icon={TrendingDown}
          tone="pink"
          label="Pagamentos no período"
          value={money(payments)}
          detail="Saída líquida de caixa"
        />
        <StatCard
          icon={Clock3}
          tone="purple"
          label="Obrigações pendentes"
          value={money(pending)}
          detail="Independentemente do período"
        />
        <StatCard
          icon={CircleDollarSign}
          tone="blue"
          label="Despesas operacionais"
          value={money(expenses)}
          detail="Por competência no período"
        />
        <StatCard
          icon={Boxes}
          tone="blue"
          label="Estoque de materiais"
          value={money(inventory)}
          detail="Patrimônio atual pelo custo"
        />
      </StatGrid>
      <OverviewGrid>
        <Panel>
          <SectionHeading eyebrow="RESULTADO" title="O que já pode ser apurado" />
          <ResultLine>
            <span>Despesas operacionais</span>
            <strong>{money(expenses)}</strong>
          </ResultLine>
          <ResultLine>
            <span>Investimentos separados</span>
            <strong>{money(investments)}</strong>
          </ResultLine>
          <p className="text-sm leading-6 text-text-secondary">
            Compras de materiais permanecem no estoque. Elas chegarão ao resultado somente pelo
            consumo na produção e pela venda dos produtos acabados.
          </p>
        </Panel>
        <Panel>
          <SectionHeading eyebrow="PRÓXIMA INTEGRAÇÃO" title="Receita e lucro" />
          <QuietMessage>
            Receitas, custo dos produtos vendidos e lucro operacional serão habilitados com Vendas.
            Até lá, o sistema evita mostrar um lucro incompleto como se fosse definitivo.
          </QuietMessage>
        </Panel>
      </OverviewGrid>
    </>
  )
}
