import { useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { type Product, id, priceQuote } from '../lib/domain'
import PageHeader from '../components/PageHeader'
import PricingResult from '../components/pricing/PricingResult'
import PricingInputs from '../components/pricing/PricingInputs'
import PricingSaveDialog from '../components/pricing/PricingSaveDialog'
import { Button } from '../components/ui/button'
import { blankSheet } from '../lib/blankSheet'
import { useAppStore } from '../store/useAppStore'
import { useNavigate } from '@tanstack/react-router'
import { usePricingDraft } from '../store/usePricingDraft'
import ScaleSimulator from '../components/ScaleSimulator'
import { getDominantObjectColor } from '../lib/scaleVisualization'

export default function Pricing() {
  const { db, commit, setNotice: flash } = useAppStore()
  const navigate = useNavigate()
  const go = (target: 'dashboard' | 'materials' | 'pricing' | 'products' | 'settings') => {
    void navigate({ to: target === 'dashboard' ? '/' : `/${target}` })
    window.scrollTo(0, 0)
  }
  const { sheet, setSheet, productDraft, setProductDraft, editingProduct, setEditingProduct } =
    usePricingDraft()
  const [pricingSaveOpen, setPricingSaveOpen] = useState(false)
  let calculated: ReturnType<typeof priceQuote> | null = null
  let calcError = ''
  try {
    calculated = priceQuote(sheet, db)
  } catch (error) {
    calcError = (error as Error).message
  }
  const channel = db.settings.channels.find((item) => item.id === sheet.channelId)
  const marginMax =
    sheet.mode === 'cost'
      ? 500
      : Math.max(0, Math.floor((100 - (channel?.percentFee ?? 0) - 0.01) * 100) / 100)
  const displayedMargin = calculated ? calculated.effectiveMargin : sheet.margin
  const changeMargin = (margin: number | null) => setSheet({ ...sheet, margin, salePrice: null })
  const changeMode = (mode: 'sale' | 'cost') => {
    setSheet({
      ...sheet,
      mode,
      salePrice: sheet.salePrice ?? null,
      margin:
        sheet.salePrice != null
          ? sheet.margin
          : Math.min(
              sheet.margin ?? 30,
              mode === 'sale' ? Math.max(0, 99.99 - (channel?.percentFee ?? 0)) : 500,
            ),
    })
  }
  function openPricingSave(event: FormEvent) {
    event.preventDefault()
    if (!calculated) return flash(calcError)
    setPricingSaveOpen(true)
  }
  async function saveProduct(event: FormEvent) {
    event.preventDefault()
    event.stopPropagation()
    if (!calculated) return flash(calcError)
    const name = productDraft.name.trim(),
      sku = productDraft.sku.trim()
    if (!name || !sku) return flash('Informe nome e SKU do produto.')
    if (
      db.products.some((p) => p.sku.toLowerCase() === sku.toLowerCase() && p.id !== editingProduct)
    )
      return flash('Já existe um produto com este SKU.')
    const quote = {
      id: id(),
      createdAt: new Date().toISOString(),
      sheet: { ...structuredClone(sheet), margin: calculated.effectiveMargin },
      ...calculated,
    }
    let products: Product[]
    if (editingProduct)
      products = db.products.map((p) =>
        p.id === editingProduct
          ? {
              ...p,
              name,
              sku,
              category: productDraft.category.trim(),
              quotes: [...p.quotes, quote],
            }
          : p,
      )
    else
      products = [
        ...db.products,
        {
          id: id(),
          name,
          sku,
          category: productDraft.category.trim(),
          createdAt: new Date().toISOString(),
          quotes: [quote],
        },
      ]
    if (
      await commit(
        { ...db, products },
        editingProduct ? 'Nova versão da ficha salva.' : 'Produto e ficha técnica salvos.',
      )
    ) {
      setPricingSaveOpen(false)
      setEditingProduct('')
      setProductDraft({ name: '', sku: '', category: '' })
      setSheet(blankSheet(db))
      go('products')
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="CUSTO & VALOR"
        title={editingProduct ? 'Recalcular produto' : 'Precificação'}
        description="Monte a ficha técnica e encontre um preço que respeita seus custos."
        action={
          editingProduct && (
            <Button
              variant="appOutline"
              size="app"
              onClick={() => {
                setEditingProduct('')
                setProductDraft({ name: '', sku: '', category: '' })
                setSheet(blankSheet(db))
              }}
            >
              <X aria-hidden="true" /> Cancelar edição
            </Button>
          )
        }
      />
      <form
        onSubmit={openPricingSave}
        className="grid grid-cols-[minmax(0,1.5fr)_minmax(300px,0.85fr)] items-start gap-[18px] max-[900px]:grid-cols-1"
      >
        <PricingInputs
          db={db}
          sheet={sheet}
          setSheet={setSheet}
          calculated={calculated}
          displayedMargin={displayedMargin}
          marginMax={marginMax}
          changeMargin={changeMargin}
          changeMode={changeMode}
        />
        <PricingResult
          sheet={sheet}
          calculated={calculated}
          calcError={calcError}
          editingProduct={editingProduct}
        />
      </form>
      {calculated && calculated.effectiveMargin != null && sheet.batch != null && (
        <ScaleSimulator
          base={{
            unitPrice: calculated.unitPrice,
            filaments: sheet.filaments.map((filament) => ({
              name:
                db.materials.find((material) => material.id === filament.materialId)?.name ??
                'Filamento',
              grams: filament.weightGrams,
            })),
            timeHours: sheet.printHours,
            fixedUnitCost: calculated.costs.supplies + calculated.costs.labor,
            scalableUnitCost:
              calculated.costs.filament + calculated.costs.energy + calculated.costs.printer,
            batch: sheet.batch,
            fixedFee: calculated.assumptions.fixedFee,
            percentFee: calculated.assumptions.percentFee,
            pricingMode: sheet.mode,
            margin: calculated.effectiveMargin,
          }}
          editableReferenceSize
          allowVisibilitySelection
          objectColor={getDominantObjectColor(
            sheet.filaments.map((filament) => ({
              grams: filament.weightGrams,
              color: db.materials.find((material) => material.id === filament.materialId)?.color,
            })),
          )}
        />
      )}
      {pricingSaveOpen && calculated && (
        <PricingSaveDialog
          db={db}
          sheet={sheet}
          calculated={calculated}
          editingProduct={editingProduct}
          productDraft={productDraft}
          setProductDraft={setProductDraft}
          onClose={() => setPricingSaveOpen(false)}
          onSave={saveProduct}
        />
      )}
    </>
  )
}
