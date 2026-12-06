import { Input } from '@/components/ui/input'
import { normalizeMaterialColor } from '../lib/materialColor'

export default function MaterialColorInput({
  value,
  onChange,
  id,
}: {
  value: string
  onChange: (value: string) => void
  id: string
}) {
  const color = normalizeMaterialColor(value)
  return (
    <div className="flex items-center gap-2">
      <input
        className="h-10 w-11 shrink-0 cursor-pointer rounded-md border border-border bg-elevated p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
        aria-label="Selecionar cor"
        type="color"
        value={color || '#FFFFFF'}
        onChange={(event) => onChange(event.target.value.toUpperCase())}
      />
      <Input
        className="min-w-0 flex-1"
        id={id}
        aria-label="Cor em HEX ou RGB"
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="#AABBCC ou rgb(170, 187, 204)"
        spellCheck={false}
      />
    </div>
  )
}

export function MaterialColor({ color }: { color: string | null }) {
  return color ? (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span
        className="inline-block size-4 shrink-0 rounded-sm border border-white/20"
        style={{ backgroundColor: color }}
      />
      {color}
    </span>
  ) : (
    <span className="text-text-secondary">Sem cor</span>
  )
}
