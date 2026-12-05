import { Input } from '@/components/ui/input'
import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Save, Tags, Trash2 } from 'lucide-react'
import { type Channel, id, money, number } from '../lib/domain'
import PrinterSettings from '../components/PrinterSettings'
import Modal from '../components/Modal'
import IconAction from '../components/IconAction'
import DecimalInput from '../components/DecimalInput'
import Field from '../components/Field'
import SectionHeading from '../components/SectionHeading'
import PageHeader from '../components/PageHeader'
import QuietMessage from '../components/QuietMessage'
import { Panel } from '../components/ui/panel'
import { Button } from '../components/ui/button'
import { useAppStore } from '../store/useAppStore'

export default function Settings() {
  const { db, commit, setNotice: flash } = useAppStore()
  const [channelDraft, setChannelDraft] = useState({
    name: '',
    fixedFee: 0,
    percentFee: 0,
  })
  const [channelModalOpen, setChannelModalOpen] = useState(false)
  const [editingChannelId, setEditingChannelId] = useState('')
  const [categoryModal, setCategoryModal] = useState<'product' | 'expense' | null>(null)
  const [categoryName, setCategoryName] = useState('')
  function openAddChannel() {
    setEditingChannelId('')
    setChannelDraft({ name: '', fixedFee: 0, percentFee: 0 })
    setChannelModalOpen(true)
  }
  function openEditChannel(channel: Channel) {
    setEditingChannelId(channel.id)
    setChannelDraft({
      name: channel.name,
      fixedFee: channel.fixedFee,
      percentFee: channel.percentFee,
    })
    setChannelModalOpen(true)
  }
  async function saveChannel(event: FormEvent) {
    event.preventDefault()
    const name = channelDraft.name.trim()
    if (
      !name ||
      !Number.isFinite(channelDraft.fixedFee) ||
      !Number.isFinite(channelDraft.percentFee) ||
      channelDraft.fixedFee < 0 ||
      channelDraft.percentFee < 0 ||
      channelDraft.percentFee >= 100
    )
      return flash('Informe um canal e taxas válidas.')
    const channel: Channel = {
      id: editingChannelId || id(),
      name,
      fixedFee: channelDraft.fixedFee,
      percentFee: channelDraft.percentFee,
    }
    const channels = editingChannelId
      ? db.settings.channels.map((item) => (item.id === editingChannelId ? channel : item))
      : [...db.settings.channels, channel]
    if (
      await commit(
        { ...db, settings: { ...db.settings, channels } },
        editingChannelId ? 'Canal atualizado.' : 'Canal cadastrado.',
      )
    )
      setChannelModalOpen(false)
  }
  async function saveCategory(event: FormEvent) {
    event.preventDefault()
    if (!categoryModal) return
    const name = categoryName.trim()
    if (!name) return flash('Informe o nome da categoria.')
    if (name.toLocaleLowerCase('pt-BR') === 'sem categoria')
      return flash('Use outro nome; "Sem categoria" é uma opção reservada.')
    const key = categoryModal === 'product' ? 'productCategories' : 'expenseCategories'
    if (
      db.settings[key].some(
        (category) => category.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'),
      )
    )
      return flash('Essa categoria já está cadastrada.')
    const settings = {
      ...db.settings,
      [key]: [...db.settings[key], name].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    }
    if (await commit({ ...db, settings }, 'Categoria cadastrada.')) setCategoryModal(null)
  }
  async function removeCategory(kind: 'product' | 'expense', category: string) {
    const inUse =
      kind === 'product'
        ? db.products.some(
            (product) =>
              product.category.toLocaleLowerCase('pt-BR') === category.toLocaleLowerCase('pt-BR'),
          )
        : db.purchases.some(
            (purchase) =>
              purchase.category.toLocaleLowerCase('pt-BR') === category.toLocaleLowerCase('pt-BR'),
          )
    if (inUse) return flash('A categoria está em uso e não pode ser removida.')
    const key = kind === 'product' ? 'productCategories' : 'expenseCategories'
    const settings = {
      ...db.settings,
      [key]: db.settings[key].filter((item) => item !== category),
    }
    await commit({ ...db, settings }, 'Categoria removida.')
  }
  return (
    <>
      <PageHeader
        eyebrow="PREFERÊNCIAS"
        title="Configurações"
        description="Defina os custos que alimentam todas as suas precificações."
      />
      <PrinterSettings db={db} commit={commit} flash={flash} />
      <Panel className="mt-5">
        <SectionHeading
          eyebrow="ORGANIZAÇÃO"
          title="Categorias"
          text="Mantenha produtos e lançamentos financeiros em catálogos separados."
        />
        <div className="grid grid-cols-2 gap-4 max-[620px]:grid-cols-1">
          {(
            [
              {
                kind: 'product' as const,
                title: 'Categorias de produtos',
                items: db.settings.productCategories,
              },
              {
                kind: 'expense' as const,
                title: 'Categorias financeiras',
                items: db.settings.expenseCategories,
              },
            ] as const
          ).map((group) => (
            <div className="rounded-xl border border-border bg-elevated p-4" key={group.kind}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-text-primary">
                  <Tags size={18} className="text-brand-purple" aria-hidden="true" />
                  <strong>{group.title}</strong>
                </div>
                <Button
                  type="button"
                  variant="appOutline"
                  size="app"
                  onClick={() => {
                    setCategoryName('')
                    setCategoryModal(group.kind)
                  }}
                >
                  <Plus aria-hidden="true" /> Adicionar
                </Button>
              </div>
              {group.items.length ? (
                <div className="grid gap-2">
                  {group.items.map((category) => (
                    <div
                      className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2"
                      key={category}
                    >
                      <span className="truncate text-sm text-text-primary">{category}</span>
                      <IconAction
                        icon={Trash2}
                        tone="pink"
                        label={`Remover categoria ${category}`}
                        onClick={() => void removeCategory(group.kind, category)}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <QuietMessage as="p">Nenhuma categoria cadastrada.</QuietMessage>
              )}
            </div>
          ))}
        </div>
      </Panel>
      <Panel className="mt-[26px] [&_[data-slot=section-heading]]:flex-wrap max-[620px]:[&_[data-slot=section-heading]]:flex-col max-[620px]:[&_[data-slot=section-heading]]:items-start">
        <SectionHeading
          eyebrow="VENDAS"
          title="Canais e taxas"
          text="A taxa fixa é aplicada por lote vendido; a percentual incide sobre o preço final."
          action={
            <Button type="button" variant="gradient" size="app" onClick={openAddChannel}>
              <Plus aria-hidden="true" /> Adicionar canal
            </Button>
          }
        />
        <div className="grid gap-0">
          {db.settings.channels.map((channel) => (
            <div
              className="flex items-center justify-between border-t border-border py-[15px]"
              key={channel.id}
            >
              <div>
                <strong className="block text-xs text-text-primary">{channel.name}</strong>
                <small className="mt-1 block text-[10px] text-text-secondary">
                  Taxa fixa: {money(channel.fixedFee)} · Taxa percentual:{' '}
                  {number(channel.percentFee)}%
                </small>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <IconAction
                  icon={Pencil}
                  label={`Editar canal ${channel.name}`}
                  onClick={() => openEditChannel(channel)}
                />
                {channel.id !== 'direct' && (
                  <IconAction
                    icon={Trash2}
                    tone="pink"
                    label={`Remover canal ${channel.name}`}
                    onClick={() => {
                      const settings = {
                        ...db.settings,
                        channels: db.settings.channels.filter((c) => c.id !== channel.id),
                      }
                      commit({ ...db, settings }, 'Canal removido.')
                    }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
        {channelModalOpen && (
          <Modal
            title={editingChannelId ? 'Editar canal' : 'Adicionar canal'}
            eyebrow="CANAIS DE VENDA"
            onClose={() => setChannelModalOpen(false)}
          >
            <form className="grid gap-4" onSubmit={saveChannel}>
              <Field label="Nome do canal">
                <Input
                  value={channelDraft.name}
                  onChange={(e) =>
                    setChannelDraft({
                      ...channelDraft,
                      name: e.target.value,
                    })
                  }
                  placeholder="Ex.: Marketplace"
                  required
                />
              </Field>
              <Field label="Taxa fixa (R$)">
                <DecimalInput
                  min="0"
                  step="any"
                  value={channelDraft.fixedFee}
                  placeholder="Ex.: 5"
                  onValueChange={(value) =>
                    setChannelDraft({
                      ...channelDraft,
                      fixedFee: value ?? 0,
                    })
                  }
                />
              </Field>
              <Field label="Taxa percentual (%)">
                <DecimalInput
                  min="0"
                  max="99.99"
                  step="any"
                  value={channelDraft.percentFee}
                  placeholder="Ex.: 10"
                  onValueChange={(value) =>
                    setChannelDraft({
                      ...channelDraft,
                      percentFee: value ?? 0,
                    })
                  }
                />
              </Field>
              <div className="mt-6 flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="appOutline"
                  size="app"
                  onClick={() => setChannelModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button variant="gradient" size="app" type="submit">
                  <Save aria-hidden="true" />{' '}
                  {editingChannelId ? 'Salvar alterações' : 'Cadastrar canal'}
                </Button>
              </div>
            </form>
          </Modal>
        )}
      </Panel>
      {categoryModal && (
        <Modal
          title={
            categoryModal === 'product'
              ? 'Adicionar categoria de produto'
              : 'Adicionar categoria financeira'
          }
          eyebrow="CATEGORIAS"
          onClose={() => setCategoryModal(null)}
        >
          <form className="grid gap-4" onSubmit={saveCategory}>
            <Field label="Nome da categoria">
              <Input
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder={categoryModal === 'product' ? 'Ex.: Chaveiros' : 'Ex.: Internet'}
                required
                autoFocus
              />
            </Field>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="appOutline"
                size="app"
                onClick={() => setCategoryModal(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" variant="gradient" size="app">
                <Save aria-hidden="true" /> Cadastrar categoria
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
