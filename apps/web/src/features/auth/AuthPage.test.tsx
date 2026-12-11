import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AuthPage } from './AuthPage'

vi.mock('../../app/AuthContext', () => ({
  useAuth: () => ({ user: null, signIn: vi.fn() }),
}))

describe('AuthPage password visibility', () => {
  it('toggles password visibility on login', () => {
    render(<MemoryRouter><AuthPage mode="login" /></MemoryRouter>)

    const password = screen.getByLabelText('Kata sandi') as HTMLInputElement
    expect(password.type).toBe('password')

    fireEvent.click(screen.getByRole('button', { name: 'Tampilkan kata sandi' }))
    expect(password.type).toBe('text')
    expect(screen.getByRole('button', { name: 'Sembunyikan kata sandi' })).toBeInTheDocument()
  })

  it('provides separate visibility toggles for registration password fields', () => {
    render(<MemoryRouter><AuthPage mode="register" /></MemoryRouter>)

    expect(screen.getByRole('button', { name: 'Tampilkan kata sandi' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tampilkan konfirmasi kata sandi' })).toBeInTheDocument()
  })
})
