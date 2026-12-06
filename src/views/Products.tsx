'use client'

import { useState } from 'react'
import { Package, Plus } from 'lucide-react'
import type { Product } from '../lib/domain'
import ProductCard from '../components/ProductCard'
import Empty from '../components/Empty'
import PageHeader from '../components/PageHeader'
import { Button } from '../components/ui/button'
import { Panel } from '../components/ui/panel'
import { blankSheet } from '../lib/blankSheet'
import { useAppStore } from '../store/useAppStore'
import { useNavigate } from '@/lib/navigation'
import { usePricingDraft } from '../store/usePricingDraft'

export default function Products() {
  const { db } = useAppStore()
  const navigate = useNavigate()
  const go = (target: 'dashboard' | 'materials' | 'pricing' | 'products' | 'settings') => {
    void navigate({ to: target === 'dashboard' ? '/' : `/${target}` })
    window.scrollTo(0, 0)
  }
  const { setSheet, setProductDraft, setEditingProduct } = usePricingDraft()
  const [productDetail, setProductDetail] = useState('')
  function recalculate(product: Product) {
    setEditingProduct(product.id)
    setProductDraft({
      name: product.name,
      sku: product.sku,
      category: product.category,
    })
    setSheet(structuredClone(product.quotes.at(-1)!.sheet))
    go('pricing')
  }
  return (
    <>
      <PageHeader
        eyebrow="CATÁLOGO"
        title="Produtos e fichas"
        description="Consulte custos salvos e recalcule quando os materiais mudarem."
        action={
          <Button
            variant="gradient"
            size="app"
            onClick={() => {
              setEditingProduct('')
              setProductDraft({ name: '', sku: '', category: '' })
              setSheet(blankSheet(db))
              go('pricing')
            }}
          >
            <Plus aria-hidden="true" /> Novo produto
          </Button>
        }
      />
      {db.products.length ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,250px))] items-start gap-4 max-[1200px]:grid-cols-2 max-[620px]:grid-cols-1">
          {db.products.map((product) => (
            <ProductCard
              key={product.id}
              db={db}
              product={product}
              expanded={productDetail === product.id}
              onRecalculate={recalculate}
              onToggleHistory={(productId) =>
                setProductDetail(productDetail === productId ? '' : productId)
              }
            />
          ))}
        </div>
      ) : (
        <Panel as="div">
          <Empty
            title="Seu catálogo começa aqui"
            description="Precifique um produto e salve sua ficha técnica para acompanhar futuras versões."
            action={
              <Button variant="gradient" size="app" onClick={() => go('pricing')}>
                <Plus aria-hidden="true" /> Criar primeira ficha
              </Button>
            }
          />
        </Panel>
      )}
      <div className="mt-[22px] flex gap-[14px] rounded-[10px] border border-border bg-elevated p-5 text-text-primary">
        <span className="text-[25px] text-brand-blue">
          <Package size={20} aria-hidden="true" />
        </span>
        <div>
          <strong className="text-xs">
            Controle de estoque de produtos chega na próxima etapa.
          </strong>
          <p className="mb-0 mt-1 text-[11px] text-text-secondary">
            Por enquanto, esta área guarda fichas técnicas e preços. Nenhuma produção ou venda é
            registrada.
          </p>
        </div>
      </div>
    </>
  )
}
