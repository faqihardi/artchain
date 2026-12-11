import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'

const mocks = vi.hoisted(() => ({ get: vi.fn(), getToken: vi.fn(), clear: vi.fn(), setToken: vi.fn() }))
const { get, getToken, clear, setToken } = mocks
vi.mock('../lib/api', () => ({
  api: { get: (...args: unknown[]) => mocks.get(...args), post: vi.fn() },
  session: { getToken: () => mocks.getToken(), clear: () => mocks.clear(), setToken: (token: string) => mocks.setToken(token) },
}))

function Probe() {
  const { user, loading } = useAuth()
  return <div>{loading ? 'loading' : user ? user.name : 'signed out'}</div>
}

beforeEach(() => {
  cleanup()
  get.mockReset()
  getToken.mockReset()
  clear.mockReset()
  setToken.mockReset()
})

describe('AuthProvider session recovery', () => {
  it('clears an invalid session on 401', async () => {
    getToken.mockReturnValue('expired-token')
    get.mockRejectedValue(Object.assign(new Error('Unauthenticated'), { status: 401 }))
    render(<AuthProvider><Probe /></AuthProvider>)

    await waitFor(() => expect(screen.getByText('signed out')).toBeInTheDocument())
    expect(clear).toHaveBeenCalledOnce()
  })

  it('does not discard the session for a temporary API failure', async () => {
    getToken.mockReturnValue('valid-token')
    get.mockRejectedValue(Object.assign(new Error('API unavailable'), { status: 503 }))
    render(<AuthProvider><Probe /></AuthProvider>)

    await waitFor(() => expect(screen.getByText('signed out')).toBeInTheDocument())
    expect(clear).not.toHaveBeenCalled()
  })

  it('stores token and user after sign in', async () => {
    getToken.mockReturnValue(null)
    render(<AuthProvider><SignInProbe /></AuthProvider>)
    await act(async () => { screen.getByRole('button', { name: 'Sign in' }).click() })
    expect(setToken).toHaveBeenCalledWith('new-token')
    expect(screen.getByText('Creator')).toBeInTheDocument()
  })
})

function SignInProbe() {
  const { user, signIn } = useAuth()
  return <><button onClick={() => signIn('new-token', { id: 1, name: 'Creator', email: 'creator@example.test', blockchain_address: '0xcreator' })}>Sign in</button><span>{user?.name}</span></>
}
