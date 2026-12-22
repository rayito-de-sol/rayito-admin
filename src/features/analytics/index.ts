// API
export { analyticsService } from './api/analyticsService'

// Components
export { AnalyticsBuilder } from './components/AnalyticsBuilder'
export { PivotTable } from './components/PivotTable'
export { AnalyticsChart } from './components/AnalyticsChart'

// Utils
export {
  configForDataset,
  normalizeConfig,
  toQuery,
  MAX_LIMIT,
  MAX_MEASURES,
  MAX_ROWS,
} from './utils/config'
export { buildPivot, type Pivot, type PivotRow } from './utils/pivot'
export { buildChartData, type ChartData } from './utils/chartData'
export { pivotToCsv, downloadCsv } from './utils/csv'
export {
  compareDimensionValues,
  formatDimensionValue,
  formatMeasureValue,
  formatMeasureAxis,
} from './utils/format'

// Types
export * from './types/analytics.types'
