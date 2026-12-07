import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'

import '@/i18n'
import { apiClient } from '@/services/api/client'
import { StoreReviewsSection } from './StoreReviewsSection'

afterEach(() => vi.restoreAllMocks())

test('requests a new review page and resets to the first page when filtering', async () => {
  const get = vi.spyOn(apiClient, 'get').mockImplementation(async (_path, { params }) => ({
    data: {
      success: true,
      code: 'SUCCESS',
      data: {
        averageRating: 4.5,
        reviewCount: 30,
        countsByRating: { 4: 15, 5: 15 },
        commentCount: 1,
        filteredCount: params.withComment ? 1 : 30,
        hasNext: params.page === 1 && !params.withComment,
        reviews: [
          {
            id: 'review-' + params.page,
            buyerName: params.withComment
              ? 'Người viết bình luận'
              : 'Người mua trang ' + params.page,
            rating: 5,
          },
        ],
      },
    },
  }))
  const user = userEvent.setup()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StoreReviewsSection storeId="store-1" />
    </QueryClientProvider>,
  )

  expect(await screen.findByText('Người mua trang 1')).toBeInTheDocument()
  const pagination = screen.getByRole('navigation', { name: 'Phân trang đánh giá' })
  await user.click(within(pagination).getByRole('button', { name: 'Sau' }))
  expect(await screen.findByText('Người mua trang 2')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /Có bình luận/ }))
  expect(await screen.findByText('Người viết bình luận')).toBeInTheDocument()
  expect(get).toHaveBeenLastCalledWith(
    '/api/v1/reviews/stores/store-1',
    expect.objectContaining({ params: { page: 1, withComment: true } }),
  )
})
