import { Eye, EyeOff, RotateCcw } from 'lucide-react'
import type { Database, Product } from '@/lib/domain'
import { money } from '@/lib/domain'
import logo from '@/public/img/near_creation_3d.svg'
import IconAction from './IconAction'
import ProductFilaments from './ProductFilaments'
import SpotlightCard from './SpotlightCard'

type ProductCardProps = {
  db: Database
  product: Product
  expanded: boolean
  onRecalculate: (product: Product) => void
  onToggleHistory: (productId: string) => void
}

export default function ProductCard({
  db,
  product,
  expanded,
  onRecalculate,
  onToggleHistory,
}: ProductCardProps) {
  const latest = product.quotes.at(-1)!

  return (
    <SpotlightCard
      className="w-full overflow-hidden rounded-2xl border border-border bg-surface p-0 [&_.spotlight-card__border]:bg-border"
      theme="dark"
      spotlightColor="var(--color-brand-purple)"
      intensity={0.15}
      spotlightSize={240}
      softness={0.7}
      shape="circle"
      borderGlow={0.6}
      proximity={80}
      smoothing={0.3}
      grain={0}
      ambient={false}
      flare
    >
      <div className="relative h-[270px] overflow-hidden bg-[radial-gradient(circle_at_60%_24%,color-mix(in_srgb,var(--color-brand-purple)_45%,transparent),transparent_53%),linear-gradient(145deg,var(--color-elevated),var(--color-background))] after:absolute after:inset-0 after:bg-[linear-gradient(180deg,rgb(9_11_18_/_72%)_0%,transparent_42%,rgb(9_11_18_/_25%)_58%,rgb(9_11_18_/_92%)_100%)] after:content-['']">
        <img
          className="absolute inset-0 size-full object-contain px-[38px] pb-[60px] pt-[34px] opacity-45"
          src={logo}
          alt=""
        />
        <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3">
          <div className="min-w-0 flex-1">
            <span className="block truncate text-[10px] font-semibold tracking-widest text-brand-blue">
              {product.sku}
            </span>
            <h3 className="mb-0 mt-1 line-clamp-2 text-base leading-5 text-text-primary">
              {product.name}
            </h3>
          </div>
          <span className="max-w-[40%] shrink-0 truncate rounded-md border border-white/10 bg-background/70 px-2 py-1 text-right text-[10px] font-semibold text-text-primary backdrop-blur-[7px]">
            {product.category || 'Sem categoria'}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 z-10 p-4 text-text-primary">
          <div className="flex items-end justify-between gap-2 border-t border-white/20 pt-2">
            <span className="max-w-20 text-[10px] leading-3 text-text-secondary">Preço / un.</span>
            <strong className="text-xl leading-none text-text-primary">
              {money(latest.unitPrice)}
            </strong>
          </div>
          <span className="mt-1 block text-right text-[10px] text-text-secondary">
            Custo {money(latest.unitCost)} / un.
          </span>
        </div>
      </div>
      <div className="p-3">
        <ProductFilaments db={db} filaments={latest.sheet.filaments} />
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-3 text-[10px] text-text-secondary">
          <span>
            {product.quotes.length} {product.quotes.length === 1 ? 'versão' : 'versões'}
          </span>
          <div className="flex gap-2">
            <IconAction
              icon={RotateCcw}
              label={`Recalcular ${product.name}`}
              onClick={() => onRecalculate(product)}
            />
            <IconAction
              icon={expanded ? EyeOff : Eye}
              label={
                expanded
                  ? `Ocultar histórico de ${product.name}`
                  : `Ver histórico de ${product.name}`
              }
              tone="blue"
              onClick={() => onToggleHistory(product.id)}
            />
          </div>
        </div>
        {expanded && (
          <div className="mt-4 border-t border-border pt-[9px] [&>div]:py-2 [&_strong]:block [&_strong]:text-[10px] [&_strong]:text-text-primary [&_small]:mt-1 [&_small]:block [&_small]:text-[10px] [&_small]:text-text-secondary">
            {[...product.quotes].reverse().map((quote, index) => (
              <div key={quote.id}>
                <strong>Versão {product.quotes.length - index}</strong>
                <small>
                  {new Date(quote.createdAt).toLocaleDateString('pt-BR')} · Custo{' '}
                  {money(quote.unitCost)} · Preço {money(quote.unitPrice)}
                </small>
              </div>
            ))}
          </div>
        )}
      </div>
    </SpotlightCard>
  )
}
