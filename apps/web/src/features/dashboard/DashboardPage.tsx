import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, FileCheck2, FilePlus2, Files, RefreshCw, ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { formatBytes, formatDate } from '../../lib/utils'
import type { Artwork, Pagination } from '../../types/api'
import { useAuth } from '../../app/AuthContext'
import { Button } from '../../components/ui/Button'
import { StatusBadge } from '../../components/ui/StatusBadge'

function ArtworkRow({ artwork }: { artwork: Artwork }) {
  return <Link to={`/artworks/${artwork.id}`} className="grid gap-3 border-b border-line/60 px-4 py-4 transition-colors hover:bg-subtle last:border-0 sm:grid-cols-[minmax(0,1fr)_140px_150px] sm:items-center sm:px-5">
    <div className="flex min-w-0 items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-line bg-surface text-body"><FileCheck2 size={16} /></div><div className="min-w-0"><div className="truncate text-sm font-medium text-ink">{artwork.title}</div><div className="mt-1 truncate font-mono text-xs text-muted">{artwork.artwork_id}</div></div></div>
    <div className="hidden text-center text-sm text-muted sm:block">{formatDate(artwork.created_at)}</div>
    <div className="flex items-center justify-between gap-3 sm:justify-center"><StatusBadge status={artwork.registration_status} /></div>
  </Link>
}

export function DashboardPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<Pagination<Artwork> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async (nextPage = page) => {
    setLoading(true)
    setError('')
    try { setResult(await api.get<Pagination<Artwork>>(`/artworks?page=${nextPage}`)) }
    catch (e) { setError(errorMessage(e)) }
    finally { setLoading(false) }
  }, [page])
  useEffect(() => { void load(page) }, [load, page])

  const artworks = result?.data ?? []
  const total = result?.meta?.total ?? result?.total ?? artworks.length
  const confirmed = artworks.filter((artwork) => artwork.registration_status.toLowerCase() === 'confirmed').length
  const lastPage = result?.meta?.last_page ?? result?.last_page ?? 1
  const currentPage = result?.meta?.current_page ?? result?.current_page ?? page

  return <div className="mx-auto w-full max-w-6xl space-y-6">
    <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
      <div><h1 className="text-2xl font-semibold tracking-tight text-ink">Dashboard</h1><p className="mt-1 text-sm text-muted">Selamat datang kembali, {user?.name}.</p></div>
      <Link to="/upload"><Button><FilePlus2 size={16} /> Upload artwork</Button></Link>
    </section>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Ringkasan koleksi">
      <div className="rounded-lg border border-line bg-surface p-5 shadow-card"><div className="flex items-center justify-between"><p className="text-sm font-medium text-muted">Total artwork</p><Files size={16} className="text-muted/70" /></div><p className="mt-3 text-3xl font-semibold tracking-tight text-ink">{loading ? '—' : total}</p><p className="mt-1 text-xs text-muted">Artwork pada koleksi kamu</p></div>
      <div className="rounded-lg border border-line bg-surface p-5 shadow-card"><div className="flex items-center justify-between"><p className="text-sm font-medium text-muted">Confirmed</p><ShieldCheck size={16} className="text-muted/70" /></div><p className="mt-3 text-3xl font-semibold tracking-tight text-ink">{loading ? '—' : confirmed}</p><p className="mt-1 text-xs text-muted">Pada halaman ini</p></div>
      <div className="rounded-lg border border-line bg-surface p-5 shadow-card sm:col-span-2 xl:col-span-1"><div className="flex items-center justify-between"><p className="text-sm font-medium text-muted">Platform address</p><ArrowUpRight size={16} className="text-muted/70" /></div><p className="mt-3 truncate font-mono text-xs text-ink" title={user?.blockchain_address}>{user?.blockchain_address}</p><p className="mt-2 text-xs text-muted">Identitas platform, bukan wallet pengguna</p></div>
    </section>

    <section className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
      <div className="flex flex-col justify-between gap-3 border-b border-line px-4 py-4 sm:flex-row sm:items-center sm:px-5"><div><h2 className="text-sm font-semibold text-ink">Artwork</h2><p className="mt-1 text-sm text-muted">Daftar karya yang terhubung dengan akun creator.</p></div><button onClick={() => void load(page)} disabled={loading} className="inline-flex h-8 items-center justify-center gap-2 self-start rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-body hover:bg-subtle disabled:opacity-50 sm:self-auto" aria-label="Muat ulang daftar"><RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh</button></div>
      <div className="hidden grid-cols-[minmax(0,1fr)_140px_150px] border-b border-line/60 bg-subtle/70 px-5 py-2.5 text-xs font-medium text-muted sm:grid"><span>Artwork</span><span className="text-center">Dibuat</span><span className="text-center">Status</span></div>
      {loading ? <div className="space-y-3 p-5" aria-label="Memuat karya"><div className="h-12 animate-pulse rounded-md bg-subtle" /><div className="h-12 animate-pulse rounded-md bg-subtle" /><div className="h-12 animate-pulse rounded-md bg-subtle" /></div>
        : error ? <div className="p-8 text-center"><p className="text-sm text-danger-text">{error}</p><Button className="mt-4" variant="secondary" onClick={() => void load(page)}><RefreshCw size={14} /> Coba lagi</Button></div>
          : artworks.length === 0 ? <div className="px-5 py-14 text-center"><div className="mx-auto grid h-10 w-10 place-items-center rounded-md border border-line bg-subtle text-muted"><Files size={18} /></div><h3 className="mt-4 text-sm font-semibold text-ink">Belum ada artwork</h3><p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted">Unggah karya pertama untuk mencatat hash dan receipt registrasinya.</p><Link to="/upload"><Button className="mt-5" variant="secondary"><FilePlus2 size={15} /> Upload artwork</Button></Link></div>
            : <>{artworks.map((artwork) => <ArtworkRow key={artwork.id} artwork={artwork} />)}<div className="flex flex-col gap-3 border-t border-line px-4 py-3 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-5"><span>Halaman {currentPage} dari {lastPage} · {total} artwork</span><div className="flex gap-2"><Button variant="secondary" className="px-3 py-1.5 text-xs" disabled={page <= 1 || loading} onClick={() => setPage((n) => Math.max(1, n - 1))}><ArrowDown className="rotate-90" size={13} /> Sebelumnya</Button><Button variant="secondary" className="px-3 py-1.5 text-xs" disabled={page >= lastPage || loading} onClick={() => setPage((n) => n + 1)}>Berikutnya <ArrowDown className="-rotate-90" size={13} /></Button></div></div></>}
    </section>
    <div className="flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck size={13} /> Total ukuran file di halaman ini: {loading ? '—' : formatBytes(artworks.reduce((sum, item) => sum + item.file_size, 0))}</div>
  </div>
}
