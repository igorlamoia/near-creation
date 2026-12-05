import { ArrowUpRight, Boxes, CircleDollarSign, PackageCheck, TriangleAlert } from 'lucide-react'
import { materialBalance, money, number } from '../lib/domain'
import logo from '../public/img/near_creation_3d.svg'
import ElectricBorder from '../components/ElectricBorder'
import SectionHeading from '../components/SectionHeading'
import { useAppStore } from '../store/useAppStore'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '../components/ui/button'
import StatCard, { StatGrid } from '../components/StatCard'
import OverviewGrid from '../components/OverviewGrid'
import QuietMessage from '../components/QuietMessage'
import { Panel } from '../components/ui/panel'

function DashboardStep({
  number,
  title,
  description,
  onClick,
}: {
  number: string
  title: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className="flex w-full items-center gap-[15px] border-0 border-t border-solid border-border bg-transparent py-[14px] text-left transition-colors hover:bg-elevated/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
      onClick={onClick}
    >
      <span className="grid size-8 place-items-center rounded-[9px] bg-brand-purple/15 font-['Space_Grotesk'] text-[11px] font-bold text-brand-purple">
        {number}
      </span>
      <span className="flex-1">
        <strong className="block text-xs text-text-primary">{title}</strong>
        <small className="mt-[3px] block text-[10px] text-text-secondary">{description}</small>
      </span>
      <ArrowUpRight size={17} aria-hidden="true" />
    </button>
  )
}

export default function Dashboard() {
  const { db } = useAppStore()
  const navigate = useNavigate()
  const go = (target: 'dashboard' | 'materials' | 'pricing' | 'products' | 'settings') => {
    void navigate({ to: target === 'dashboard' ? '/' : `/${target}` })
    window.scrollTo(0, 0)
  }
  const materialSummary = db.materials.map((material) => ({
    material,
    balance: materialBalance(material.id, db.movements),
  }))
  const stockValue = materialSummary.reduce((sum, item) => sum + item.balance.value, 0)
  const lowMaterials = materialSummary.filter(
    (item) => item.material.minimum > 0 && item.balance.quantity < item.material.minimum,
  )
  return (
    <>
      <ElectricBorder
        color="#8860D8"
        speed={1}
        chaos={0.5}
        spread={0.6}
        strands={3}
        thickness={1.5}
        borderRadius={24}
      >
        <div className="relative mb-11 flex min-h-[316px] justify-between overflow-hidden rounded-[19px] border border-border bg-elevated bg-[radial-gradient(circle_at_80%_40%,color-mix(in_srgb,var(--color-brand-purple)_25%,transparent),transparent_35%),radial-gradient(circle_at_96%_95%,color-mix(in_srgb,var(--color-brand-blue)_24%,transparent),transparent_40%)] px-[58px] py-[52px] text-text-primary max-[620px]:min-h-[280px] max-[620px]:px-[26px] max-[620px]:py-[34px]">
          <div className="relative z-[1] min-w-0 max-[620px]:w-full">
            <span className="text-[10px] font-bold tracking-[0.18em] text-brand-blue">
              SEU ATELIÊ EM ORDEM
            </span>
            <h1 className="mt-[14px] mb-[13px] text-[clamp(2.4rem,3.9vw,4.2rem)] max-[620px]:text-[2.25rem]">
              Bem-vindo à sua
              <br />
              <em className="not-italic text-brand-pink">central de criação.</em>
            </h1>
            <p className="mb-6 max-w-[420px] text-[13px] leading-[1.6] break-words text-text-secondary max-[620px]:max-w-full">
              Organize seus insumos, conheça seus custos e precifique com confiança.
            </p>
            <Button variant="gradient" size="app" onClick={() => go('pricing')}>
              Nova precificação <ArrowUpRight aria-hidden="true" />
            </Button>
          </div>
          <div className="relative grid w-[34%] place-items-center max-[900px]:opacity-[.65] max-[620px]:absolute max-[620px]:-right-[60px] max-[620px]:-bottom-[60px] max-[620px]:opacity-25">
            <span
              className="absolute size-[220px] rotate-[35deg] rounded-[22%] border border-[color-mix(in_srgb,var(--color-brand-purple)_30%,transparent)]"
              aria-hidden="true"
            />
            <span
              className="absolute size-[310px] rotate-[35deg] rounded-[22%] border border-[color-mix(in_srgb,var(--color-brand-purple)_30%,transparent)]"
              aria-hidden="true"
            />
            <img
              className="relative z-[1] aspect-square w-[min(245px,85%)] rounded-[18px] object-contain shadow-[0_20px_70px_color-mix(in_srgb,var(--color-brand-purple)_28%,transparent)] backdrop-blur-xs"
              src={logo}
              alt=""
              aria-hidden="true"
            />
          </div>
        </div>
      </ElectricBorder>
      <SectionHeading
        eyebrow="VISÃO GERAL"
        title="O que está acontecendo"
        text="Acompanhe os dados disponíveis nesta primeira versão."
      />
      <StatGrid>
        <StatCard
          icon={CircleDollarSign}
          tone="blue"
          label="Valor dos materiais em estoque"
          value={money(stockValue)}
          detail="Custo de aquisição atual"
        />
        <StatCard
          icon={PackageCheck}
          tone="blue"
          label="Produtos precificados"
          value={db.products.length}
          detail="Com ficha técnica salva"
        />
        <StatCard
          icon={Boxes}
          tone="pink"
          label="Materiais cadastrados"
          value={db.materials.length}
          detail={`${db.movements.filter((m) => m.type === 'purchase').length} entradas registradas`}
        />
        <StatCard
          icon={TriangleAlert}
          tone="purple"
          label="Abaixo do mínimo"
          value={lowMaterials.length}
          detail="Materiais que pedem atenção"
        />
      </StatGrid>
      <OverviewGrid>
        <Panel as="div">
          <SectionHeading eyebrow="PRÓXIMOS PASSOS" title="Comece por aqui" />
          <div className="grid">
            <DashboardStep
              number="01"
              title="Cadastre seus materiais"
              description="Filamentos, acessórios e embalagens"
              onClick={() => go('materials')}
            />
            <DashboardStep
              number="02"
              title="Configure seus custos"
              description="Impressora, energia e canais de venda"
              onClick={() => go('settings')}
            />
            <DashboardStep
              number="03"
              title="Precifique um produto"
              description="Veja custo e preço por unidade e lote"
              onClick={() => go('pricing')}
            />
          </div>
        </Panel>
        <Panel as="div">
          <SectionHeading eyebrow="ESTOQUE" title="Pontos de atenção" />
          {lowMaterials.length ? (
            lowMaterials.map(({ material, balance }) => (
              <div
                className="flex items-center gap-3 border-t border-border py-[15px]"
                key={material.id}
              >
                <span className="size-2 rounded-full bg-brand-pink" aria-hidden="true" />
                <div>
                  <strong className="block text-xs text-text-primary">{material.name}</strong>
                  <small className="mt-[3px] block text-[10px] text-text-secondary">
                    {number(balance.quantity, 3)} {material.unit} disponíveis · mínimo{' '}
                    {number(material.minimum, 3)} {material.unit}
                  </small>
                </div>
              </div>
            ))
          ) : (
            <QuietMessage>Nenhum material abaixo do estoque mínimo.</QuietMessage>
          )}
        </Panel>
      </OverviewGrid>
    </>
  )
}
