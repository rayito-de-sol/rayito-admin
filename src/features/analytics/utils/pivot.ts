import { compareDimensionValues } from './format'
import type { AnalyticsResult } from '../types/analytics.types'

export type PivotRowKind = 'leaf' | 'subtotal' | 'total'

export interface PivotRow {
  kind: PivotRowKind
  /** Un valor por dimensión de filas; `null` es total en esa dimensión */
  dims: (string | null)[]
}

export interface Pivot {
  rowDims: string[]
  colDim: string | null
  measures: string[]
  /** Valores de la dimensión de columnas, sin el total */
  columnValues: string[]
  /** Filas en orden de presentación, con subtotales y el total general */
  rows: PivotRow[]
  /**
   * Valor de una medida en una fila y columna (`null` = columna Total).
   * `undefined` si el servidor no devolvió esa combinación (sin datos);
   * `null` si la devolvió pero la razón no tiene denominador.
   */
  value: (
    row: PivotRow,
    column: string | null,
    measure: string
  ) => number | null | undefined
}

const cellKey = (dims: (string | null)[]) => JSON.stringify(dims)

/** Valores distintos en el orden en que aparecen, sin los totales (`null`) */
const distinct = (values: (string | null | undefined)[]) => {
  const seen = new Set<string>()
  for (const value of values) {
    if (value != null) seen.add(value)
  }
  return [...seen]
}

/**
 * Arma la tabla dinámica a partir de las celdas del servidor. No suma nada:
 * subtotales y totales son las celdas con `null` que ya calculó el API, así
 * que las razones (ticket promedio, margen %) quedan bien en todos los niveles.
 *
 * Con un orden pedido se respeta el orden del servidor (que también decidió
 * el top N); sin él, los valores van en su orden natural.
 */
export const buildPivot = (
  result: AnalyticsResult,
  serverSorted: boolean
): Pivot => {
  const rowDims = result.rows
  const colDim = result.columns[0] ?? null
  const keyDims = colDim ? [...rowDims, colDim] : rowDims

  const valuesByKey = new Map<string, Record<string, number | null>>()
  for (const cell of result.cells) {
    valuesByKey.set(
      cellKey(keyDims.map((dim) => cell.dims[dim] ?? null)),
      cell.values
    )
  }

  const order = (dim: string, values: string[]) =>
    serverSorted
      ? values
      : [...values].sort((a, b) => compareDimensionValues(dim, a, b))

  // Celdas de la columna Total: su orden es el que el servidor dio a las filas
  const rowLevel = colDim
    ? result.cells.filter((cell) => cell.dims[colDim] === null)
    : result.cells

  const columnValues = colDim
    ? distinct(result.cells.map((cell) => cell.dims[colDim])).sort((a, b) =>
        compareDimensionValues(colDim, a, b)
      )
    : []

  const rows: PivotRow[] = []
  const [outer, inner] = rowDims

  if (outer && inner) {
    const outerFromSubtotals = distinct(
      rowLevel
        .filter((cell) => cell.dims[inner] === null)
        .map((cell) => cell.dims[outer])
    )
    const outerValues = order(
      outer,
      outerFromSubtotals.length > 0
        ? outerFromSubtotals
        : distinct(result.cells.map((cell) => cell.dims[outer]))
    )
    for (const outerValue of outerValues) {
      const group = result.cells.filter(
        (cell) => cell.dims[outer] === outerValue
      )
      const fromRowLevel = distinct(
        group
          .filter((cell) => !colDim || cell.dims[colDim] === null)
          .map((cell) => cell.dims[inner])
      )
      const innerValues = order(
        inner,
        fromRowLevel.length > 0
          ? fromRowLevel
          : distinct(group.map((cell) => cell.dims[inner]))
      )
      for (const innerValue of innerValues) {
        rows.push({ kind: 'leaf', dims: [outerValue, innerValue] })
      }
      rows.push({ kind: 'subtotal', dims: [outerValue, null] })
    }
  } else if (outer) {
    const fromRowLevel = distinct(rowLevel.map((cell) => cell.dims[outer]))
    const outerValues = order(
      outer,
      fromRowLevel.length > 0
        ? fromRowLevel
        : distinct(result.cells.map((cell) => cell.dims[outer]))
    )
    for (const outerValue of outerValues) {
      rows.push({ kind: 'leaf', dims: [outerValue] })
    }
  }
  rows.push({ kind: 'total', dims: rowDims.map(() => null) })

  return {
    rowDims,
    colDim,
    measures: result.measures,
    columnValues,
    rows,
    value: (row, column, measure) => {
      const values = valuesByKey.get(
        cellKey(colDim ? [...row.dims, column] : row.dims)
      )
      return values ? values[measure] : undefined
    },
  }
}
