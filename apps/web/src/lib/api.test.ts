import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, session } from './api'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

beforeEach(() => {
  fetchMock.mockReset()
  session.clear()
})

describe('API client', () => {
  it('sends JSON requests with the Sanctum bearer token', async () => {
    session.setToken('test-token')
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: { id: 2 } }), { status: 200, headers: { 'Content-Type': 'application/json' } }))

    await expect(api.post('/login', { email: 'creator@example.test' })).resolves.toEqual({ data: { id: 2 } })
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/login')
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer test-token')
    expect(new Headers(options.headers).get('Content-Type')).toBe('application/json')
  })

  it('leaves multipart content type to the browser', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: true }), { status: 200 }))
    const form = new FormData()
    form.set('artwork_id', 'ART-1')
    await api.postForm('/artworks/verify', form)
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(new Headers(options.headers).has('Content-Type')).toBe(false)
    expect(options.body).toBe(form)
  })

  it('exposes safe API messages and validation details', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ message: 'Validation failed', errors: { title: ['Required'] } }), { status: 422, headers: { 'Content-Type': 'application/json' } }))
    await expect(api.post('/artworks', {})).rejects.toMatchObject({ message: 'Validation failed', status: 422, errors: { title: ['Required'] } })
  })
})
