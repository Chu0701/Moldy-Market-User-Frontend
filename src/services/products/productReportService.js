import { apiClient } from '@/services/api/client'
import { unwrap } from '@/services/api/unwrap'

const path = '/api/v1/product-reports'

export async function submitProductReport(productId, request) {
  return unwrap(await apiClient.post(path + '/' + encodeURIComponent(productId), request))
}

export async function getMyProductReports({ page, signal }) {
  return unwrap(await apiClient.get(path + '/me', { params: { page, size: 20 }, signal }))
}
