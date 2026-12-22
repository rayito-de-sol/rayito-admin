import { configForDataset, normalizeConfig } from './config'
import type {
  AnalyticsConfig,
  AnalyticsDataset,
  AnalyticsSort,
  ChartType,
} from '../types/analytics.types'

export interface AnalyticsPreset {
  id: string
  label: string
  dataset: string
  rows: string[]
  columns?: string[]
  measures: string[]
  sort?: AnalyticsSort
  limit?: number
  chart?: ChartType
  chartMeasure?: string
}

/**
 * Puntos de partida de un clic. El tiempo va en filas y la categoría en
 * columnas para que el gráfico muestre el tiempo en el eje X y la categoría
 * como series.
 */
export const PRESETS: AnalyticsPreset[] = [
  {
    id: 'ventas-canal-mes',
    label: 'Ventas por canal y mes',
    dataset: 'ventas',
    rows: ['mes'],
    columns: ['canal'],
    measures: ['ingresos', 'ordenes'],
    chart: 'apiladas',
  },
  {
    id: 'ticket-canal',
    label: 'Ticket promedio por canal',
    dataset: 'ventas',
    rows: ['canal'],
    measures: ['ticket_promedio', 'ordenes', 'ingresos'],
  },
  {
    id: 'ventas-cliente',
    label: 'Ventas por cliente',
    dataset: 'ventas',
    rows: ['cliente'],
    measures: ['ingresos', 'ordenes', 'ticket_promedio'],
    sort: { by: 'ingresos', direction: 'desc' },
    limit: 20,
  },
  {
    id: 'gastos-categoria-mes',
    label: 'Gastos por categoría y mes',
    dataset: 'gastos',
    rows: ['mes'],
    columns: ['categoria'],
    measures: ['monto'],
    chart: 'apiladas',
  },
  {
    id: 'gastos-clasificacion-mes',
    label: 'Gastos por clasificación y mes',
    dataset: 'gastos',
    rows: ['mes'],
    columns: ['clasificacion'],
    measures: ['monto'],
    chart: 'apiladas',
  },
  {
    id: 'cartera-cliente-mora',
    label: 'Cartera por cliente y mora',
    dataset: 'cartera',
    rows: ['cliente'],
    columns: ['tramo_mora'],
    measures: ['saldo'],
    sort: { by: 'saldo', direction: 'desc' },
    chart: 'apiladas',
  },
  {
    id: 'productos-mas-vendidos',
    label: 'Productos más vendidos',
    dataset: 'ventas_lineas',
    rows: ['producto'],
    measures: ['unidades', 'ingresos_linea'],
    sort: { by: 'unidades', direction: 'desc' },
    limit: 20,
  },
  {
    id: 'margen-producto',
    label: 'Margen por producto',
    dataset: 'ventas_lineas',
    rows: ['producto'],
    measures: ['ingresos_linea', 'costo', 'margen', 'margen_pct'],
    sort: { by: 'margen', direction: 'desc' },
    chartMeasure: 'margen',
  },
]

/**
 * Configuración de un atajo sobre su conjunto, con los filtros
 * predeterminados del conjunto y el rango de fechas que ya se tenía.
 */
export const applyPreset = (
  preset: AnalyticsPreset,
  dataset: AnalyticsDataset,
  current?: Pick<AnalyticsConfig, 'from' | 'to'>
): AnalyticsConfig => {
  const chart = preset.chart ?? 'barras'
  return normalizeConfig(
    {
      ...configForDataset(dataset, {
        from: current?.from ?? '',
        to: current?.to ?? '',
        chart,
      }),
      rows: preset.rows,
      columns: preset.columns ?? [],
      measures: preset.measures,
      sort: preset.sort ?? null,
      limit: preset.limit ?? null,
      chartMeasure: preset.chartMeasure ?? null,
    },
    dataset
  )
}

/**
 * Vista inicial sin nada en la URL: el primer atajo cuyo conjunto exista,
 * o el primer conjunto por mes.
 */
export const defaultConfig = (
  datasets: AnalyticsDataset[]
): AnalyticsConfig | null => {
  for (const preset of PRESETS) {
    const dataset = datasets.find((d) => d.key === preset.dataset)
    if (dataset) return applyPreset(preset, dataset)
  }
  return datasets[0] ? configForDataset(datasets[0]) : null
}
