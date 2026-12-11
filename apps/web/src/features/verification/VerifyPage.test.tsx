import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { VerifyPage } from './VerifyPage'

describe('VerifyPage', () => {
  it('shows the public verification form and integrity disclaimer', () => {
    render(<MemoryRouter><VerifyPage /></MemoryRouter>)

    expect(screen.getByRole('heading', { name: 'Verify artwork' })).toBeInTheDocument()
    expect(screen.getByLabelText('Artwork ID')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Verifikasi karya' })).toBeInTheDocument()
    expect(screen.getByText(/bukan penetapan pencipta, kepemilikan, atau hak cipta/i)).toBeInTheDocument()
  })
})
