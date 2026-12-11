import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Copy, FileText, LoaderCircle, ShieldAlert, ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { formatBytes, formatDate } from '../../lib/utils'
import type { Artwork, AuditResult } from '../../types/api'
import { Button } from '../../components/ui/Button'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { RemoteArtworkPreview } from '../../components/artworks/ArtworkPreview'

function CopyValue({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch { setCopied(false) }
  }
  return <button type="button" onClick={() => void copy()} aria-label={copied ? `${label} disalin` : `Salin ${label}`} title={`Salin ${label}`} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{copied ? <Check size={14} /> : <Copy size={14} />}</button>
}

function DataRow({ label, value, mono = false, copy = false }: { label: string; value: string | null; mono?: boolean; copy?: boolean }) {
  return <div className="grid gap-2 border-b border-line/60 py-3.5 last:border-0 sm:grid-cols-[180px_minmax(0,1fr)] sm:items-start"><div className="text-sm text-muted">{label}</div><div className="flex min-w-0 items-start gap-2"><span className={`min-w-0 break-all text-sm text-ink ${mono ? 'font-mono text-xs leading-5' : ''}`}>{value || '—'}</span>{copy && value && <CopyValue value={value} label={label} />}</div></div>
}

export function ArtworkDetailPage() {
  const { id } = useParams()
  const [artwork, setArtwork] = useState<Artwork | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [audit, setAudit] = useState<AuditResult | null>(null)
  const [auditBusy, setAuditBusy] = useState(false)
  const [auditError, setAuditError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api.get<{ data: Artwork }>(`/artworks/${id}`)
      .then((result) => { if (active) setArtwork(result.data) })
      .catch((e) => { if (active) setError(errorMessage(e)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])

  async function runAudit() {
    if (!id) return
    setAuditBusy(true)
    setAuditError('')
    setAudit(null)
    try {
      const response = await api.post<{ data: AuditResult }>(`/artworks/${id}/audit`)
      setAudit(response.data)
    } catch (e) { setAuditError(errorMessage(e)) }
    finally { setAuditBusy(false) }
  }

  if (loading) return <div className="mx-auto max-w-4xl space-y-4" aria-label="Memuat detail"><div className="h-7 w-40 animate-pulse rounded bg-subtle" /><div className="h-56 animate-pulse rounded-lg bg-surface" /></div>
  if (error || !artwork) return <div className="mx-auto max-w-2xl rounded-lg border border-line bg-surface p-8 text-center shadow-card"><h1 className="text-lg font-semibold text-ink">Karya tidak dapat dimuat</h1><p className="mt-2 text-sm text-muted">{error || 'Karya tidak ditemukan.'}</p><Link to="/dashboard"><Button variant="secondary" className="mt-5"><ArrowLeft size={15} /> Kembali</Button></Link></div>

  const labels: Record<string, string> = { file_hash: 'Hash file', creator_address: 'Creator address', stored_file_hash: 'Hash file tersimpan', registration_status: 'Status registrasi' }


  return <div className="mx-auto max-w-4xl space-y-6">
    <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> Kembali ke koleksi</Link>
    <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-start"><div><h1 className="text-2xl font-semibold tracking-tight text-ink">{artwork.title}</h1><p className="mt-1 font-mono text-xs text-muted">{artwork.artwork_id}</p></div><StatusBadge status={artwork.registration_status} /></div>

    <section className="rounded-lg border border-line bg-surface p-4 shadow-card sm:p-5">
      <div className="flex items-center gap-2 border-b border-line pb-4"><FileText size={16} className="text-muted" /><h2 className="text-sm font-semibold text-ink">Preview karya</h2></div>
      <div className="pt-4"><RemoteArtworkPreview artworkId={artwork.id} filename={artwork.original_filename} mimeType={artwork.mime_type} /></div>
    </section>

    <section className="rounded-lg border border-line bg-surface px-4 shadow-card sm:px-5">
      <div className="flex items-center gap-2 border-b border-line py-4"><FileText size={16} className="text-muted" /><h2 className="text-sm font-semibold text-ink">Artwork metadata</h2></div>
      <DataRow label="Artwork ID" value={artwork.artwork_id} mono copy />
      <DataRow label="Title" value={artwork.title} />
      <DataRow label="Description" value={artwork.description} />
      <DataRow label="Original filename" value={artwork.original_filename} />
      <DataRow label="MIME type / size" value={`${artwork.mime_type} · ${formatBytes(artwork.file_size)}`} />
      <DataRow label="SHA-256" value={artwork.file_hash} mono copy />
      <DataRow label="Creator address" value={artwork.creator_address} mono copy />
      <DataRow label="Created / registered" value={formatDate(artwork.created_at)} />
    </section>

    <section className="rounded-lg border border-line bg-surface px-4 shadow-card sm:px-5">
      <div className="flex items-center gap-2 border-b border-line py-4"><ShieldCheck size={16} className="text-muted" /><h2 className="text-sm font-semibold text-ink">Blockchain receipt</h2></div>
      <DataRow label="Registration status" value={artwork.registration_status} />
      <DataRow label="Transaction hash" value={artwork.transaction?.transaction_hash ?? null} mono copy />
      <DataRow label="Block number" value={artwork.transaction?.block_number?.toString() ?? null} />
      <DataRow label="Transaction status" value={artwork.transaction?.status ?? null} />
    </section>

    <section className="rounded-lg border border-line bg-surface p-4 shadow-card sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><div className="flex items-center gap-2"><ShieldAlert size={16} className="text-muted" /><h2 className="text-sm font-semibold text-ink">Metadata integrity audit</h2></div><p className="mt-1 text-sm text-muted">Bandingkan nilai database, file tersimpan, dan catatan blockchain.</p></div><Button variant="secondary" onClick={() => void runAudit()} disabled={auditBusy}>{auditBusy ? <><LoaderCircle className="animate-spin" size={15} /> Memeriksa…</> : 'Jalankan audit'}</Button></div>
      {auditError && <div role="alert" className="mt-4 rounded-md border border-danger-border bg-danger-bg p-3 text-sm text-danger-text">{auditError}</div>}
      {audit && <div className={`mt-5 rounded-md border p-4 ${audit.integrity === 'MATCH' ? 'border-ok-border bg-ok-bg' : 'border-danger-border bg-danger-bg'}`}><div className="flex flex-wrap items-center gap-2">{audit.integrity === 'MATCH' ? <Check className="text-ok-text" size={16} /> : <ShieldAlert className="text-danger-text" size={16} />}<span className="text-sm font-semibold text-ink">{audit.integrity === 'MATCH' ? 'Semua nilai cocok' : 'Ditemukan perbedaan'}</span><StatusBadge status={audit.integrity} /></div>
        {audit.mismatches.length > 0 && <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-danger-text">{audit.mismatches.map((field) => <li key={field}>{labels[field] ?? field} berbeda</li>)}</ul>}
        <div className="mt-4 grid gap-3 lg:grid-cols-3"><div className="rounded-md border border-line bg-surface p-3"><p className="text-xs font-semibold text-muted">DATABASE</p><div className="mt-2 space-y-2 break-all font-mono text-xs text-body"><p>File hash: {audit.database.file_hash}</p><p>Creator: {audit.database.creator_address}</p><p>Status: {audit.database.registration_status}</p></div></div><div className="rounded-md border border-line bg-surface p-3"><p className="text-xs font-semibold text-muted">STORED FILE</p><p className="mt-2 break-all font-mono text-xs text-body">{audit.stored_file_hash ?? 'File tersimpan tidak tersedia'}</p></div><div className="rounded-md border border-line bg-surface p-3"><p className="text-xs font-semibold text-muted">BLOCKCHAIN</p><div className="mt-2 space-y-2 break-all font-mono text-xs text-body"><p>File hash: {audit.blockchain.file_hash}</p><p>Creator: {audit.blockchain.creator_address}</p><p>Registered: {formatDate(audit.blockchain.registered_at)}</p></div></div></div>
      </div>}
    </section>
  </div>
}
