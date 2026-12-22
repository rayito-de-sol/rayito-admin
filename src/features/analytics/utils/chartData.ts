import { formatDimensionValue } from './format'
import type { Pivot, PivotRow } from './pivot'

/**
 * Cantidad de colores de serie definidos en index.css (--chart-1 a
 * --chart-10): alcanza para las 10 categorías de gastos
 */
const CHART_COLORS = 10

export interface ChartSeries {
  /** Llave segura para CSS (`--color-s0`); los valores de columna pueden traer cualquier texto */
  key: string
  label: string
  color: string
}

export interface ChartData {
  rows: Record<string, string | number | null>[]
  series: ChartSeries[]
}

const seriesColor = (index: number) =>
  `var(--chart-${(index % CHART_COLORS) + 1})`

/**
 * Datos del gráfico para una medida, tomados de la tabla dinámica.
 * El eje X es el primer nivel de filas (con dos niveles se usan sus
 * subtotales) y cada valor de la dimensión de columnas es una serie.
 * Sin filas, el eje X son las columnas. Sin ninguna dimensión no hay gráfico.
 */
export const buildChartData = (
  pivot: Pivot,
  measure: string,
  measureLabel: string
): ChartData | null => {
  const { rowDims, colDim, columnValues, rows } = pivot
  const [outer] = rowDims

  if (outer) {
    const xRows: PivotRow[] = rows.filter((row) =>
      rowDims.length > 1 ? row.kind === 'subtotal' : row.kind === 'leaf'
    )
    const columns: (string | null)[] = colDim ? columnValues : [null]
    const series = columns.map((column, index) => ({
      key: `s${index}`,
      label:
        colDim && column !== null
          ? formatDimensionValue(colDim, column)
          : measureLabel,
      color: seriesColor(index),
    }))
    return {
      series,
      rows: xRows.map((row) => {
        const point: Record<string, string | number | null> = {
          x: formatDimensionValue(outer, row.dims[0] ?? null),
        }
        columns.forEach((column, index) => {
          point[`s${index}`] = pivot.value(row, column, measure) ?? null
        })
        return point
      }),
    }
  }

  if (colDim) {
    const total = rows.find((row) => row.kind === 'total')
    if (!total) return null
    return {
      series: [{ key: 's0', label: measureLabel, color: seriesColor(0) }],
      rows: columnValues.map((column) => ({
        x: formatDimensionValue(colDim, column),
        s0: pivot.value(total, column, measure) ?? null,
      })),
    }
  }

  return null
}
