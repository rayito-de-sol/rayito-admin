import type {
  AnalyticsConfig,
  AnalyticsFilter,
  ChartType,
} from '../types/analytics.types'

/*
 * La configuración completa vive en la URL para poder guardarla o compartirla:
 *
 *   ?datos=ventas&filas=mes&columnas=canal&medidas=ingresos,ordenes
 *    &desde=2026-01-01&hasta=2026-06-30&orden=ingresos.desc&top=20
 *    &grafico=apiladas&medida_grafico=ordenes
 *    &filtros=tipo_cliente&f.tipo_cliente=tienda&f.tipo_cliente=persona
 *
 * Las llaves son snake_case ASCII, así que van separadas por comas. Los valores
 * de filtro pueden traer cualquier texto, así que cada uno va en su propio
 * parámetro `f.<dimensión>`; `filtros` lista las dimensiones para conservar
 * también un filtro que aún no tiene valores.
 */

const CHART_TYPES: ChartType[] = ['barras', 'lineas', 'apiladas']
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

const list = (value: string | null) =>
  value ? value.split(',').filter(Boolean) : []

export const configToParams = (config: AnalyticsConfig): URLSearchParams => {
  const params = new URLSearchParams()
  params.set('datos', config.dataset)
  if (config.rows.length) params.set('filas', config.rows.join(','))
  if (config.columns.length) params.set('columnas', config.columns.join(','))
  params.set('medidas', config.measures.join(','))
  if (config.from) params.set('desde', config.from)
  if (config.to) params.set('hasta', config.to)
  if (config.sort) {
    params.set('orden', `${config.sort.by}.${config.sort.direction}`)
  }
  if (config.limit) params.set('top', String(config.limit))
  if (config.chart !== 'barras') params.set('grafico', config.chart)
  if (config.chartMeasure) params.set('medida_grafico', config.chartMeasure)
  if (config.filters.length) {
    params.set('filtros', config.filters.map((f) => f.dimension).join(','))
    for (const filter of config.filters) {
      for (const value of filter.values) {
        params.append(`f.${filter.dimension}`, value)
      }
    }
  }
  return params
}

/**
 * Lee la configuración de la URL. Devuelve `null` si no hay conjunto; las
 * llaves desconocidas las descarta después `normalizeConfig`.
 */
export const paramsToConfig = (
  params: URLSearchParams
): AnalyticsConfig | null => {
  const dataset = params.get('datos')
  if (!dataset) return null

  const [by, direction] = (params.get('orden') ?? '').split('.')
  const limit = Number(params.get('top'))
  const chart = params.get('grafico') as ChartType | null
  const from = params.get('desde') ?? ''
  const to = params.get('hasta') ?? ''

  const filters: AnalyticsFilter[] = list(params.get('filtros')).map(
    (dimension) => ({ dimension, values: params.getAll(`f.${dimension}`) })
  )

  return {
    dataset,
    rows: list(params.get('filas')),
    columns: list(params.get('columnas')),
    measures: list(params.get('medidas')),
    filters,
    from: DATE_ONLY.test(from) ? from : '',
    to: DATE_ONLY.test(to) ? to : '',
    sort:
      by && (direction === 'asc' || direction === 'desc')
        ? { by, direction }
        : null,
    limit: Number.isFinite(limit) && limit > 0 ? limit : null,
    chart: chart && CHART_TYPES.includes(chart) ? chart : 'barras',
    chartMeasure: params.get('medida_grafico'),
  }
}
