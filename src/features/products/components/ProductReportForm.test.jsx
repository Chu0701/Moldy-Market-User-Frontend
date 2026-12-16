import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it } from 'vitest'

import { ProductReportForm } from '@/features/products/components/ProductReportForm'
import i18n from '@/i18n'
import { apiClient } from '@/services/api/client'

const adapter = apiClient.defaults.adapter

afterEach(() => {
  apiClient.defaults.adapter = adapter
})

it('requires a detail for Other and sends a trimmed report to the selected listing', async () => {
  const user = userEvent.setup()
  let requests = 0
  apiClient.defaults.adapter = async (config) => {
    expect(config.url).toBe('/api/v1/product-reports/listing-1')
    expect(JSON.parse(config.data)).toEqual({ reason: 'OTHER', detail: 'Nội dung cần xem lại' })
    requests += 1
    return {
      status: 200,
      data: { success: true, code: 'SUCCESS', data: { id: 'report-1' } },
      config,
    }
  }
  render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <ProductReportForm productId="listing-1" userId="buyer-1" />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )

  await user.click(screen.getByRole('button', { name: 'Báo cáo bài đăng' }))
  await user.selectOptions(screen.getByRole('combobox', { name: 'Lý do báo cáo' }), 'OTHER')
  await user.click(screen.getByRole('button', { name: 'Gửi báo cáo' }))
  expect(requests).toBe(0)
  await user.type(
    screen.getByRole('textbox', { name: 'Mô tả thêm (bắt buộc)' }),
    ' Nội dung cần xem lại ',
  )
  await user.click(screen.getByRole('button', { name: 'Gửi báo cáo' }))
  expect(await screen.findByRole('link', { name: 'Báo cáo của tôi' })).toHaveAttribute(
    'href',
    '/product-reports',
  )
  expect(requests).toBe(1)
})
