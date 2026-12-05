import { type Database, type FilamentLine, number } from '../lib/domain'
import { MaterialColor } from './MaterialColorInput'

export default function ProductFilaments({
  db,
  filaments,
}: {
  db: Database
  filaments: FilamentLine[]
}) {
  return (
    <div className="mb-1 py-0 [&>div]:flex [&>div]:justify-between [&>div]:gap-1 [&>div]:py-1 [&>div]:text-[10px] [&>div]:text-text-secondary [&>div>span:first-child]:min-w-0 [&>div>span:first-child]:truncate [&>div>span:last-child]:shrink-0">
      <strong className="sr-only">Filamentos da ficha</strong>
      {filaments.map((line, index) => {
        const material = db.materials.find((item) => item.id === line.materialId)
        return (
          <div key={`${line.materialId}-${index}`}>
            <span>
              {material?.name || 'Material não encontrado'}
              {material?.color && (
                <span className="ml-2 text-text-secondary">
                  <MaterialColor color={material.color} />
                </span>
              )}
            </span>
            <span>{number(line.weightGrams, 3)} g/un.</span>
          </div>
        )
      })}
    </div>
  )
}
