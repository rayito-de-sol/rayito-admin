import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  SearchableSelect,
  type SearchableSelectOption,
} from '@/components/SearchableSelect'
import { X } from 'lucide-react'
import { analyticsService } from '../api/analyticsService'
import { formatDimensionValue, formatMeasureValue } from '../utils/format'
import type {
  AnalyticsDataset,
  AnalyticsDimension,
} from '../types/analytics.types'

interface FilterValuesPickerProps {
  dataset: AnalyticsDataset
  dimension: AnalyticsDimension
  values: string[]
  isDefault: boolean
  onChange: (values: string[]) => void
  onRemove: () => void
}

// Las opciones llevan prefijo para que el valor vacío ("Sin dato") no se
// confunda con el `value=""` del desplegable, que significa "nada elegido".
const toOption = (raw: string) => `v:${raw}`
const fromOption = (option: string) => option.slice(2)

/**
 * FilterValuesPicker
 * Un filtro: la dimensión, sus valores permitidos como chips y un buscador
 * para agregar más. La lista de valores sale del mismo endpoint de consulta
 * (filas = la dimensión, medida = un conteo), sin endpoint aparte.
 */
export const FilterValuesPicker = ({
  dataset,
  dimension,
  values,
  isDefault,
  onChange,
  onRemove,
}: FilterValuesPickerProps) => {
  // Valores cargados, con el conjunto y la dimensión a los que corresponden
  const [loaded, setLoaded] = useState<{
    key: string
    options: SearchableSelectOption[]
    error?: string
  } | null>(null)
  const requestKey = `${dataset.key}:${dimension.key}`

  useEffect(() => {
    const countMeasure =
      dataset.measures.find((m) => m.format === 'count') ?? dataset.measures[0]
    if (!countMeasure) return

    const controller = new AbortController()
    analyticsService
      .query(
        {
          dataset: dataset.key,
          rows: [dimension.key],
          columns: [],
          measures: [countMeasure.key],
        },
        controller.signal
      )
      .then((result) => {
        setLoaded({
          key: requestKey,
          options: result.cells
            .filter((cell) => cell.dims[dimension.key] != null)
            .map((cell) => {
              const raw = cell.dims[dimension.key] ?? ''
              return {
                value: toOption(raw),
                label: formatDimensionValue(dimension.key, raw),
                description: `${countMeasure.label}: ${formatMeasureValue(
                  countMeasure.format,
                  cell.values[countMeasure.key]
                )}`,
              }
            }),
        })
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        setLoaded({
          key: requestKey,
          options: [],
          error:
            err instanceof Error ? err.message : 'Error al cargar los valores',
        })
      })
    return () => controller.abort()
  }, [dataset, dimension, requestKey])

  const loading = loaded?.key !== requestKey
  const options = loading ? [] : (loaded?.options ?? [])
  const error = loading ? undefined : loaded?.error

  const available = options.filter(
    (option) => !values.includes(fromOption(option.value))
  )

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
      <span className="text-sm font-medium">
        {dimension.label}
        {isDefault && (
          <span className="ml-1 text-xs font-normal text-muted-foreground">
            (predeterminado)
          </span>
        )}
      </span>
      {values.map((value) => (
        <Badge key={value} variant="secondary" className="gap-1 py-1 pr-1">
          {formatDimensionValue(dimension.key, value)}
          <button
            type="button"
            onClick={() => onChange(values.filter((v) => v !== value))}
            className="rounded p-0.5 hover:bg-background"
            aria-label={`Quitar ${formatDimensionValue(dimension.key, value)}`}
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
      {values.length === 0 && (
        <span className="text-xs text-muted-foreground">
          Sin valores: no filtra
        </span>
      )}
      <SearchableSelect
        className="h-8 w-52"
        options={available}
        value=""
        onChange={(option) => onChange([...values, fromOption(option)])}
        placeholder={loading ? 'Cargando valores...' : 'Agregar valor'}
        searchPlaceholder={`Buscar ${dimension.label.toLowerCase()}...`}
        emptyText={error ?? 'Sin más valores'}
        disabled={loading}
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="ml-auto"
        onClick={onRemove}
      >
        Quitar filtro
      </Button>
    </div>
  )
}
