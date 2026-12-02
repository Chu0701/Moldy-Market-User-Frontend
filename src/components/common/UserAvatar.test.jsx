import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import { UserAvatar } from '@/components/common/UserAvatar'

describe('UserAvatar', () => {
  test('renders image when src is valid and falls back to initials on error', () => {
    const { container } = render(
      <UserAvatar src="https://example.com/broken.png" name="Nguyễn Minh Anh" />,
    )

    const img = container.querySelector('img')
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', 'https://example.com/broken.png')

    fireEvent.error(img)

    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(screen.getByText('NA')).toBeInTheDocument()
  })

  test('retries rendering when src changes after a previous error', () => {
    const { container, rerender } = render(
      <UserAvatar src="https://example.com/broken.png" name="Minh" />,
    )

    fireEvent.error(container.querySelector('img'))
    expect(screen.getByText('M')).toBeInTheDocument()

    rerender(<UserAvatar src="https://example.com/fixed.png" name="Minh" />)
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.com/fixed.png')
  })

  test('renders default M initial when both src and name are missing', () => {
    render(<UserAvatar />)
    expect(screen.getByText('M')).toBeInTheDocument()
  })
})
