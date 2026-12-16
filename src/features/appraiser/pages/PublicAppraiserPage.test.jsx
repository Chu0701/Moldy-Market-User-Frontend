import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import i18n from '@/i18n'
import { getAppraiserReviews } from '@/services/appraisal/appraisalService'
import { getPublicAppraiserProfile } from '@/services/appraiser/appraiserService'
import { useSession } from '@/features/auth/hooks/useSession'
import { PublicAppraiserPage } from './PublicAppraiserPage'

vi.mock('@/features/auth/hooks/useSession', () => ({ useSession: vi.fn() }))
vi.mock('@/services/appraiser/appraiserService', () => ({ getPublicAppraiserProfile: vi.fn() }))
vi.mock('@/services/appraisal/appraisalService', () => ({ getAppraiserReviews: vi.fn() }))

describe('PublicAppraiserPage ID mapping', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
    vi.mocked(useSession).mockReturnValue({ profileQuery: { data: { id: 'viewer-user-id' } } })
    vi.mocked(getPublicAppraiserProfile).mockResolvedValue({
      id: 'profile-id',
      fullName: 'Public Appraiser',
      status: 'ACTIVE',
      verificationLevel: 'BASIC',
      categories: [],
    })
    vi.mocked(getAppraiserReviews).mockReset()
  })

  test('uses Profile ID for the profile route and skips reviews when DTO lacks User ID', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/appraisers/profile-id']}>
          <Routes>
            <Route path="/appraisers/:appraiserId" element={<PublicAppraiserPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    await waitFor(() =>
      expect(getPublicAppraiserProfile).toHaveBeenCalledWith({
        appraiserProfileId: 'profile-id',
        signal: expect.anything(),
      }),
    )
    expect(await screen.findByText(/public profile does not include a user id/i)).toBeVisible()
    expect(getAppraiserReviews).not.toHaveBeenCalled()
    queryClient.clear()
  })
})
