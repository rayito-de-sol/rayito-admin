import { apiClient } from '@/services/api/client'
import type {
  AnalyticsDataset,
  AnalyticsDatasetsResponse,
  AnalyticsQuery,
  AnalyticsResult,
} from '../types/analytics.types'

/**
 * Analítica API: metadatos de los conjuntos y consulta dinámica.
 * Los totales y subtotales los calcula el servidor; el navegador solo los muestra.
 * Los errores 400 llegan con el mensaje en español que deja el interceptor.
 */
export const analyticsService = {
  async getDatasets(): Promise<AnalyticsDataset[]> {
    const response =
      await apiClient.get<AnalyticsDatasetsResponse>('/analytics/datasets')
    return response.data.datasets
  },

  async query(
    query: AnalyticsQuery,
    signal?: AbortSignal
  ): Promise<AnalyticsResult> {
    const response = await apiClient.post<AnalyticsResult>(
      '/analytics/query',
      query,
      { signal }
    )
    return response.data
  },
}
