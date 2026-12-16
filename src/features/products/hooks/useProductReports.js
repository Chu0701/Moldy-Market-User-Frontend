import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getMyProductReports, submitProductReport } from '@/services/products/productReportService'

const myReportsKey = (userId) => ['my-product-reports', userId]

export function useMyProductReports(userId, page) {
  return useQuery({
    queryKey: [...myReportsKey(userId), page],
    queryFn: ({ signal }) => getMyProductReports({ page, signal }),
    enabled: Boolean(userId),
  })
}

export function useSubmitProductReport(productId, userId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request) => submitProductReport(productId, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: myReportsKey(userId) }),
  })
}
