import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FilterValuesPicker } from './FilterValuesPicker'
import type {
  AnalyticsDataset,
  AnalyticsFilter,
} from '../types/analytics.types'

interface FilterEditorProps {
  dataset: AnalyticsDataset
  filters: AnalyticsFilter[]
  onChange: (filters: AnalyticsFilter[]) => void
}

const sameValues = (a: string[], b: string[]) =>
  a.length === b.length && a.every((value) => b.includes(value))

/**
 * FilterEditor
 * Filtros por dimensiones de categoría (las de tiempo se filtran con el rango
 * de fechas). Los filtros predeterminados del conjunto, como el de tipo de
 * línea en ventas por línea, aparecen como un filtro más que se puede quitar.
 */
export const FilterEditor = ({
  dataset,
  filters,
  onChange,
}: FilterEditorProps) => {
  const filtered = new Set(filters.map((f) => f.dimension))
  const addable = dataset.dimensions.filter(
    (d) => d.kind === 'category' && !filtered.has(d.key)
  )

  const defaultsApplied = dataset.default_filters.every((defaultFilter) =>
    filters.some(
      (f) =>
        f.dimension === defaultFilter.dimension &&
        sameValues(f.values, defaultFilter.values)
    )
  )

  const restoreDefaults = () => {
    const defaultKeys = new Set(
      dataset.default_filters.map((f) => f.dimension)
    )
    onChange([
      ...filters.filter((f) => !defaultKeys.has(f.dimension)),
      ...dataset.default_filters.map((f) => ({
        dimension: f.dimension,
        values: [...f.values],
      })),
    ])
  }

  return (
    <div className="space-y-2">
      {filters.map((filter) => {
        const dimension = dataset.dimensions.find(
          (d) => d.key === filter.dimension
        )
        if (!dimension) return null
        const defaultFilter = dataset.default_filters.find(
          (f) => f.dimension === filter.dimension
        )
        return (
          <FilterValuesPicker
            key={`${dataset.key}:${filter.dimension}`}
            dataset={dataset}
            dimension={dimension}
            values={filter.values}
            isDefault={
              !!defaultFilter && sameValues(defaultFilter.values, filter.values)
            }
            onChange={(values) =>
              onChange(
                filters.map((f) =>
                  f.dimension === filter.dimension ? { ...f, values } : f
                )
              )
            }
            onRemove={() =>
              onChange(filters.filter((f) => f.dimension !== filter.dimension))
            }
          />
        )
      })}

      <div className="flex flex-wrap items-center gap-2">
        {addable.length > 0 && (
          <Select
            value=""
            onValueChange={(dimension) =>
              onChange([...filters, { dimension, values: [] }])
            }
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Agregar filtro" />
            </SelectTrigger>
            <SelectContent>
              {addable.map((dimension) => (
                <SelectItem key={dimension.key} value={dimension.key}>
                  {dimension.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {!defaultsApplied && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={restoreDefaults}
          >
            Restablecer filtro predeterminado
          </Button>
        )}
      </div>
    </div>
  )
}
