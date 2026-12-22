import { useId } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DateRangeFilter } from '@/components/DateRangeFilter'
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react'
import { KeyListPicker } from './KeyListPicker'
import { FilterEditor } from './FilterEditor'
import { MAX_LIMIT, MAX_MEASURES, MAX_ROWS } from '../utils/config'
import type {
  AnalyticsConfig,
  AnalyticsDataset,
} from '../types/analytics.types'

interface AnalyticsBuilderProps {
  datasets: AnalyticsDataset[]
  dataset: AnalyticsDataset
  config: AnalyticsConfig
  onChange: (config: AnalyticsConfig) => void
  onDatasetChange: (datasetKey: string) => void
}

// Radix Select no admite un ítem con valor vacío
const NONE = '-'

/**
 * AnalyticsBuilder
 * Arma la consulta: conjunto de datos, filas (hasta 2), columnas (0–1),
 * medidas (hasta 4), filtros, rango de fechas, orden y top N.
 */
export const AnalyticsBuilder = ({
  datasets,
  dataset,
  config,
  onChange,
  onDatasetChange,
}: AnalyticsBuilderProps) => {
  const id = useId()

  const dimensionOptions = dataset.dimensions.map((d) => ({
    key: d.key,
    label: d.label,
  }))
  const measureOptions = dataset.measures.map((m) => ({
    key: m.key,
    label: m.label,
  }))
  // El API ordena por cualquier medida del conjunto, aunque no se muestre
  const sortOptions = [
    ...measureOptions,
    ...config.rows.map(
      (key) =>
        dimensionOptions.find((d) => d.key === key) ?? { key, label: key }
    ),
  ]

  const handleLimitChange = (raw: string) => {
    const limit = raw === '' ? null : Number(raw)
    // Un top N sin orden tomaría los primeros por nombre: ordenar por la
    // primera medida de mayor a menor es lo que se espera de "los N mejores"
    const sort =
      limit && !config.sort && config.measures[0]
        ? { by: config.measures[0], direction: 'desc' as const }
        : config.sort
    onChange({ ...config, limit, sort })
  }

  return (
    <Card className="space-y-4 p-4">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <Label htmlFor={`${id}-dataset`} className="mb-2">
            Datos
          </Label>
          <Select value={dataset.key} onValueChange={onDatasetChange}>
            <SelectTrigger id={`${id}-dataset`} className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {datasets.map((d) => (
                <SelectItem key={d.key} value={d.key}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DateRangeFilter
            from={config.from}
            to={config.to}
            onChange={(from, to) => onChange({ ...config, from, to })}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <Label htmlFor={`${id}-rows`} className="mb-2">
            Filas
          </Label>
          <KeyListPicker
            id={`${id}-rows`}
            options={dimensionOptions.filter(
              (d) => !config.columns.includes(d.key)
            )}
            selected={config.rows}
            max={MAX_ROWS}
            onChange={(rows) => onChange({ ...config, rows })}
            addPlaceholder="Agregar fila"
            numbered
          />
        </div>
        <div>
          <Label htmlFor={`${id}-columns`} className="mb-2">
            Columnas
          </Label>
          <Select
            value={config.columns[0] ?? NONE}
            onValueChange={(key) =>
              onChange({ ...config, columns: key === NONE ? [] : [key] })
            }
          >
            <SelectTrigger id={`${id}-columns`} className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Ninguna</SelectItem>
              {dimensionOptions
                .filter((d) => !config.rows.includes(d.key))
                .map((d) => (
                  <SelectItem key={d.key} value={d.key}>
                    {d.label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor={`${id}-measures`} className="mb-2">
            Medidas
          </Label>
          <KeyListPicker
            id={`${id}-measures`}
            options={measureOptions}
            selected={config.measures}
            max={MAX_MEASURES}
            onChange={(measures) => onChange({ ...config, measures })}
            addPlaceholder="Agregar medida"
          />
        </div>
      </div>

      <div>
        <Label className="mb-2">Filtros</Label>
        <FilterEditor
          dataset={dataset}
          filters={config.filters}
          onChange={(filters) => onChange({ ...config, filters })}
        />
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div>
          <Label htmlFor={`${id}-sort`} className="mb-2">
            Ordenar por
          </Label>
          <div className="flex items-center gap-1">
            <Select
              value={config.sort?.by ?? NONE}
              onValueChange={(by) =>
                onChange({
                  ...config,
                  sort:
                    by === NONE
                      ? null
                      : { by, direction: config.sort?.direction ?? 'desc' },
                })
              }
            >
              <SelectTrigger id={`${id}-sort`} className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Predeterminado</SelectItem>
                {sortOptions.map((option) => (
                  <SelectItem key={option.key} value={option.key}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={!config.sort}
              onClick={() =>
                config.sort &&
                onChange({
                  ...config,
                  sort: {
                    ...config.sort,
                    direction: config.sort.direction === 'asc' ? 'desc' : 'asc',
                  },
                })
              }
              aria-label={
                config.sort?.direction === 'asc'
                  ? 'Orden ascendente'
                  : 'Orden descendente'
              }
              title={
                config.sort?.direction === 'asc'
                  ? 'De menor a mayor'
                  : 'De mayor a menor'
              }
            >
              {config.sort?.direction === 'asc' ? (
                <ArrowUpNarrowWide className="h-4 w-4" />
              ) : (
                <ArrowDownWideNarrow className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
        <div>
          <Label htmlFor={`${id}-limit`} className="mb-2">
            Top N
          </Label>
          <Input
            id={`${id}-limit`}
            type="number"
            min={1}
            max={MAX_LIMIT}
            className="w-28"
            placeholder="Todos"
            value={config.limit ?? ''}
            disabled={config.rows.length === 0}
            onChange={(e) => handleLimitChange(e.target.value)}
          />
        </div>
      </div>
    </Card>
  )
}
