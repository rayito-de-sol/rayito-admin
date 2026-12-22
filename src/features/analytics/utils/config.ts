import type {
  AnalyticsConfig,
  AnalyticsDataset,
  AnalyticsQuery,
} from '../types/analytics.types'

export const MAX_ROWS = 2
export const MAX_COLUMNS = 1
export const MAX_MEASURES = 4
export const MAX_LIMIT = 500

/**
 * Vista inicial de un conjunto: por mes (si existe) con la primera medida.
 * En cartera `mes` y `mes_orden` coinciden por ahora; se prefiere `mes_orden`.
 */
export const configForDataset = (
  dataset: AnalyticsDataset,
  keep?: Pick<AnalyticsConfig, 'from' | 'to' | 'chart'>
): AnalyticsConfig => {
  const firstDimension =
    dataset.dimensions.find((d) => d.key === 'mes_orden') ??
    dataset.dimensions.find((d) => d.key === 'mes') ??
    dataset.dimensions[0]
  return {
    dataset: dataset.key,
    rows: firstDimension ? [firstDimension.key] : [],
    columns: [],
    measures: dataset.measures[0] ? [dataset.measures[0].key] : [],
    filters: dataset.default_filters.map((filter) => ({
      dimension: filter.dimension,
      values: [...filter.values],
    })),
    from: keep?.from ?? '',
    to: keep?.to ?? '',
    sort: null,
    limit: null,
    chart: keep?.chart ?? 'barras',
    chartMeasure: null,
  }
}

const unique = (keys: string[]) => [...new Set(keys)]

/**
 * Deja la configuración dentro de las reglas del contrato: solo llaves del
 * conjunto, máximo 2 filas, 1 columna y 4 medidas, sin repetir dimensiones,
 * un orden por cualquier medida del conjunto o por una fila elegida, y
 * fechas en orden.
 */
export const normalizeConfig = (
  config: AnalyticsConfig,
  dataset: AnalyticsDataset
): AnalyticsConfig => {
  const dimensionKeys = new Set(dataset.dimensions.map((d) => d.key))
  const categoryKeys = new Set(
    dataset.dimensions.filter((d) => d.kind === 'category').map((d) => d.key)
  )
  const measureKeys = new Set(dataset.measures.map((m) => m.key))

  const rows = unique(config.rows.filter((k) => dimensionKeys.has(k))).slice(
    0,
    MAX_ROWS
  )
  const columns = unique(
    config.columns.filter((k) => dimensionKeys.has(k) && !rows.includes(k))
  ).slice(0, MAX_COLUMNS)

  let measures = unique(config.measures.filter((k) => measureKeys.has(k)))
  if (measures.length === 0 && dataset.measures[0]) {
    measures = [dataset.measures[0].key]
  }
  measures = measures.slice(0, MAX_MEASURES)

  const seenFilters = new Set<string>()
  const filters = config.filters.filter((filter) => {
    if (!categoryKeys.has(filter.dimension)) return false
    if (seenFilters.has(filter.dimension)) return false
    seenFilters.add(filter.dimension)
    return true
  })

  const sort =
    config.sort &&
    (measureKeys.has(config.sort.by) || rows.includes(config.sort.by))
      ? config.sort
      : null

  // El API rechaza `to` antes de `from`
  const [from, to] =
    config.from && config.to && config.to < config.from
      ? [config.to, config.from]
      : [config.from, config.to]

  const limit =
    config.limit && rows.length > 0
      ? Math.min(Math.max(Math.trunc(config.limit), 1), MAX_LIMIT)
      : null

  const chartMeasure =
    config.chartMeasure && measures.includes(config.chartMeasure)
      ? config.chartMeasure
      : null

  return {
    ...config,
    dataset: dataset.key,
    rows,
    columns,
    measures,
    filters,
    from,
    to,
    sort,
    limit,
    chartMeasure,
  }
}

/**
 * Cuerpo del POST /analytics/query. Un filtro sin valores aún no restringe
 * nada, así que no se envía.
 */
export const toQuery = (config: AnalyticsConfig): AnalyticsQuery => {
  const query: AnalyticsQuery = {
    dataset: config.dataset,
    rows: config.rows,
    columns: config.columns,
    measures: config.measures,
  }
  const filters = config.filters.filter((f) => f.values.length > 0)
  if (filters.length > 0) query.filters = filters
  if (config.from) query.from = config.from
  if (config.to) query.to = config.to
  if (config.sort) query.sort = config.sort
  if (config.limit) query.limit = config.limit
  return query
}
