import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { UploadPage } from './UploadPage'

vi.mock('../../lib/api', () => ({
  api: { postForm: vi.fn() },
  errorMessage: (error: unknown) => error instanceof Error ? error.message : 'Request gagal',
}))

const artwork = {
  id: 7,
  artwork_id: 'ART-123',
  title: 'Sample artwork',
  description: null,
  original_filename: 'sample.png',
  mime_type: 'image/png',
  file_size: 1024,
  file_hash: 'abc123',
  creator_address: '0xcreator',
  registration_status: 'confirmed',
  transaction: { transaction_hash: '0xtx', block_number: 12, status: 'confirmed' },
  created_at: '2026-01-01T10:00:00Z',
}

function renderUpload() {
  return render(<MemoryRouter><UploadPage /></MemoryRouter>)
}

import { api } from '../../lib/api'

const postForm = vi.mocked(api.postForm)
beforeEach(() => { cleanup(); postForm.mockReset() })

describe('UploadPage', () => {
  it('does not show success when API receipt is not confirmed', async () => {
    postForm.mockResolvedValue({ data: { ...artwork, registration_status: 'pending' } })
    renderUpload()
    fireEvent.change(screen.getByLabelText('Judul karya'), { target: { value: 'Sample artwork' } })
    const file = new File(['image bytes'], 'sample.png', { type: 'image/png' })
    fireEvent.change(screen.getByLabelText('File karya'), { target: { files: [file] } })
    fireEvent.click(screen.getByRole('button', { name: 'Daftarkan karya' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/belum confirmed/i)
    expect(screen.queryByText('Karyamu telah tercatat.')).not.toBeInTheDocument()
  })

  it('shows receipt state only after API confirms registration', async () => {
    postForm.mockResolvedValue({ data: artwork })
    renderUpload()
    fireEvent.change(screen.getByLabelText('Judul karya'), { target: { value: 'Sample artwork' } })
    const file = new File(['image bytes'], 'sample.png', { type: 'image/png' })
    fireEvent.change(screen.getByLabelText('File karya'), { target: { files: [file] } })
    fireEvent.click(screen.getByRole('button', { name: 'Daftarkan karya' }))

    await waitFor(() => expect(screen.getByText('Karyamu telah tercatat.')).toBeInTheDocument())
    expect(screen.getByText('ART-123')).toBeInTheDocument()
  })
})
