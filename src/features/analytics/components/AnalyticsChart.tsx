import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ChartColumn, ChartColumnStacked, ChartLine } from 'lucide-react'
import { buildChartData } from '../utils/chartData'
import { formatMeasureAxis, formatMeasureValue } from '../utils/format'
import type { Pivot } from '../utils/pivot'
import type {
  AnalyticsDataset,
  ChartType,
} from '../types/analytics.types'

interface AnalyticsChartProps {
  pivot: Pivot
  dataset: AnalyticsDataset
  chart: ChartType
  /** Medida elegida; `null` = la primera */
  measure: string | null
  onChartChange: (chart: ChartType) => void
  onMeasureChange: (measure: string) => void
}

const CHART_TYPES: { value: ChartType; label: string; icon: typeof ChartLine }[] =
  [
    { value: 'barras', label: 'Barras', icon: ChartColumn },
    { value: 'lineas', label: 'Líneas', icon: ChartLine },
    { value: 'apiladas', label: 'Barras apiladas', icon: ChartColumnStacked },
  ]

const shortLabel = (label: string) =>
  label.length > 16 ? `${label.slice(0, 15)}…` : label

/**
 * AnalyticsChart
 * Gráfico de una medida del resultado: el primer nivel de filas en el eje X
 * y la dimensión de columnas como series. Barras, líneas o barras apiladas.
 */
export const AnalyticsChart = ({
  pivot,
  dataset,
  chart,
  measure,
  onChartChange,
  onMeasureChange,
}: AnalyticsChartProps) => {
  const measureKey = measure ?? pivot.measures[0]
  const measureMeta = dataset.measures.find((m) => m.key === measureKey)
  if (!measureKey || !measureMeta) return null

  const data = buildChartData(pivot, measureKey, measureMeta.label)
  const format = measureMeta.format

  const config: ChartConfig = Object.fromEntries(
    (data?.series ?? []).map((s) => [s.key, { label: s.label, color: s.color }])
  )

  const axisProps = {
    x: {
      dataKey: 'x',
      tickLine: false,
      axisLine: false,
      tickMargin: 8,
      minTickGap: 8,
      tickFormatter: shortLabel,
    },
    y: {
      tickLine: false,
      axisLine: false,
      width: 76,
      tickFormatter: (value: number) => formatMeasureAxis(format, value),
    },
  }

  const tooltip = (
    <ChartTooltip
      content={
        <ChartTooltipContent
          formatter={(value, name, item) => (
            <div className="flex w-full items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-muted-foreground">
                {config[String(name)]?.label ?? name}
              </span>
              <span className="ml-auto pl-3 font-medium tabular-nums text-foreground">
                {formatMeasureValue(
                  format,
                  typeof value === 'number' ? value : null
                )}
              </span>
            </div>
          )}
        />
      }
    />
  )
  const legend =
    data && data.series.length > 1 ? (
      <ChartLegend content={<ChartLegendContent />} />
    ) : null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1" role="group" aria-label="Tipo de gráfico">
          {CHART_TYPES.map(({ value, label, icon: Icon }) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={chart === value ? 'default' : 'outline'}
              aria-pressed={chart === value}
              onClick={() => onChartChange(value)}
            >
              <Icon className="mr-1 h-4 w-4" />
              {label}
            </Button>
          ))}
        </div>
        {pivot.measures.length > 1 && (
          <Select value={measureKey} onValueChange={onMeasureChange}>
            <SelectTrigger className="ml-2 w-48" aria-label="Medida del gráfico">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pivot.measures.map((key) => (
                <SelectItem key={key} value={key}>
                  {dataset.measures.find((m) => m.key === key)?.label ?? key}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {!data || data.rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Agrega una dimensión en Filas o Columnas para ver el gráfico.
        </p>
      ) : (
        <ChartContainer config={config} className="aspect-auto h-80 w-full">
          {chart === 'lineas' ? (
            <LineChart data={data.rows} margin={{ left: 4, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis {...axisProps.x} />
              <YAxis {...axisProps.y} />
              {tooltip}
              {legend}
              {data.series.map((s) => (
                <Line
                  key={s.key}
                  dataKey={s.key}
                  name={s.key}
                  type="monotone"
                  stroke={`var(--color-${s.key})`}
                  strokeWidth={2}
                  dot={data.rows.length <= 31}
                  connectNulls
                />
              ))}
            </LineChart>
          ) : (
            <BarChart data={data.rows} margin={{ left: 4, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis {...axisProps.x} />
              <YAxis {...axisProps.y} />
              {tooltip}
              {legend}
              {data.series.map((s) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.key}
                  fill={`var(--color-${s.key})`}
                  stackId={chart === 'apiladas' ? 'total' : undefined}
                  radius={chart === 'apiladas' ? 0 : [3, 3, 0, 0]}
                />
              ))}
            </BarChart>
          )}
        </ChartContainer>
      )}
    </div>
  )
}
