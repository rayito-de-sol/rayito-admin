/**
 * Tipos del módulo de analítica (contrato v1 del API).
 * Las llaves de conjuntos, dimensiones y medidas son snake_case ASCII y las
 * define el registro del backend; aquí se tratan como texto.
 */

export type DimensionKind = 'time' | 'category'

export type MeasureFormat = 'money' | 'count' | 'percent' | 'days'

export interface AnalyticsDimension {
  key: string
  label: string
  kind: DimensionKind
}

export interface AnalyticsMeasure {
  key: string
  label: string
  format: MeasureFormat
}

/** Una dimensión y los valores permitidos */
export interface AnalyticsFilter {
  dimension: string
  values: string[]
}

export interface AnalyticsDataset {
  key: string
  label: string
  dimensions: AnalyticsDimension[]
  measures: AnalyticsMeasure[]
  /** Filtros que la vista aplica al elegir el conjunto; el usuario puede quitarlos */
  default_filters: AnalyticsFilter[]
}

export interface AnalyticsDatasetsResponse {
  datasets: AnalyticsDataset[]
}

export type SortDirection = 'asc' | 'desc'

export interface AnalyticsSort {
  /** Llave de una medida o de una dimensión de filas */
  by: string
  direction: SortDirection
}

export interface AnalyticsQuery {
  dataset: string
  /** 0–2 dimensiones */
  rows: string[]
  /** 0–1 dimensión */
  columns: string[]
  /** 1–4 medidas */
  measures: string[]
  filters?: AnalyticsFilter[]
  /** Días calendario en Colombia (YYYY-MM-DD), ambos incluidos */
  from?: string
  to?: string
  sort?: AnalyticsSort
  /** Top N del primer nivel de filas, máximo 500 */
  limit?: number
}

/**
 * Una celda del resultado. `dims` trae una llave por cada dimensión de filas
 * y columnas; `null` significa total a lo largo de esa dimensión.
 * Una razón con denominador 0 llega como `null`.
 */
export interface AnalyticsCell {
  dims: Record<string, string | null>
  values: Record<string, number | null>
}

export interface AnalyticsResult {
  dataset: string
  rows: string[]
  columns: string[]
  measures: string[]
  cells: AnalyticsCell[]
  /** El límite dejó por fuera valores del primer nivel de filas */
  truncated: boolean
}

/** Tipos de gráfico del resultado */
export type ChartType = 'barras' | 'lineas' | 'apiladas'

/**
 * Configuración completa de la vista: la consulta más el gráfico.
 * Es lo que se guarda en la URL.
 */
export interface AnalyticsConfig {
  dataset: string
  rows: string[]
  columns: string[]
  measures: string[]
  filters: AnalyticsFilter[]
  /** YYYY-MM-DD, o '' sin límite */
  from: string
  /** YYYY-MM-DD, o '' sin límite */
  to: string
  sort: AnalyticsSort | null
  limit: number | null
  chart: ChartType
  /** Medida que dibuja el gráfico; por defecto la primera */
  chartMeasure: string | null
}
