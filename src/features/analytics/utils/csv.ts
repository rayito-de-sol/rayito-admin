import { formatDimensionValue } from './format'
import type { Pivot, PivotRow } from './pivot'
import type {
  AnalyticsDataset,
  MeasureFormat,
} from '../types/analytics.types'

/**
 * Campo CSV (RFC 4180): entre comillas si trae coma, comillas o salto de
 * línea. Un texto que empieza con = + - @ se antepone con ' para que una
 * hoja de cálculo no lo ejecute como fórmula.
 */
const csvField = (value: string | number): string => {
  if (typeof value === 'number') return String(value)
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** Número crudo para hoja de cálculo: pesos enteros, porcentajes de 0 a 100 */
const csvNumber = (
  format: MeasureFormat,
  value: number | null | undefined
): string | number => {
  if (value === null || value === undefined) return ''
  switch (format) {
    case 'money':
      return Math.round(value)
    case 'percent':
      return Math.round(value * 10000) / 100
    case 'days':
      return Math.round(value * 10) / 10
    default:
      return value
  }
}

/**
 * La tabla dinámica como CSV, con los mismos subtotales y totales que la
 * pantalla. Una columna por cada combinación de valor de columna y medida.
 */
export const pivotToCsv = (pivot: Pivot, dataset: AnalyticsDataset): string => {
  const { rowDims, colDim, columnValues, measures, rows } = pivot
  const dimensionLabel = (key: string) =>
    dataset.dimensions.find((d) => d.key === key)?.label ?? key
  const measureOf = (key: string) => dataset.measures.find((m) => m.key === key)
  const columns: (string | null)[] = colDim ? [...columnValues, null] : [null]

  const header = [
    ...(rowDims.length > 0 ? rowDims.map(dimensionLabel) : ['']),
    ...columns.flatMap((column) =>
      measures.map((key) => {
        const label = measureOf(key)?.label ?? key
        if (!colDim) return label
        const columnLabel =
          column === null ? 'Total' : formatDimensionValue(colDim, column)
        return `${columnLabel} - ${label}`
      })
    ),
  ]

  const rowLabels = (row: PivotRow): string[] => {
    const width = Math.max(rowDims.length, 1)
    const blank = Array<string>(width - 1).fill('')
    if (row.kind === 'total') return ['Total general', ...blank]
    const [outer] = rowDims
    if (row.kind === 'subtotal' && outer) {
      return [
        `Total ${formatDimensionValue(outer, row.dims[0] ?? null)}`,
        ...blank,
      ]
    }
    return rowDims.map((dim, level) =>
      formatDimensionValue(dim, row.dims[level] ?? null)
    )
  }

  const lines = [
    header,
    ...rows.map((row) => [
      ...rowLabels(row),
      ...columns.flatMap((column) =>
        measures.map((key) =>
          csvNumber(
            measureOf(key)?.format ?? 'count',
            pivot.value(row, column, key)
          )
        )
      ),
    ]),
  ]
  return lines.map((line) => line.map(csvField).join(',')).join('\r\n')
}

/** Descarga el CSV con BOM para que Excel lea bien las tildes */
export const downloadCsv = (filename: string, csv: string) => {
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
