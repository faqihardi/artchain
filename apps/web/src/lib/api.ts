import type { ApiError } from '../types/api'

const TOKEN_KEY = 'artchain_token'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

export const session = {
  getToken: () => sessionStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  const token = session.getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (!(options.body instanceof FormData)) headers.set('Accept', 'application/json')
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/api${path}`, { ...options, headers })
  } catch {
    throw Object.assign(new Error('Tidak dapat terhubung ke API. Pastikan server Laravel berjalan.'), { status: 0 }) as ApiError
  }

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message = payload.message ?? 'Permintaan gagal. Silakan coba lagi.'
    const error = Object.assign(new Error(message), {
      status: response.status,
      code: payload.code,
      errors: payload.errors,
    }) as ApiError

    throw error
  }
  return payload as T
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, {
    method: 'POST',
    body: body instanceof FormData ? body : JSON.stringify(body ?? {}),
  }),
  postForm: <T>(path: string, body: FormData) => request<T>(path, { method: 'POST', body }),
}

// URL endpoint terlindungi yang bisa dipakai langsung oleh <img>/<iframe>:
// header Authorization tidak tersedia untuk elemen tersebut, jadi token dikirim via query.
export function authedUrl(path: string): string {
  const token = session.getToken()
  return `${API_BASE_URL}/api${path}${token ? `?token=${encodeURIComponent(token)}` : ''}`
}

export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) return String(error.message)
  return 'Terjadi kesalahan yang tidak terduga.'
}
