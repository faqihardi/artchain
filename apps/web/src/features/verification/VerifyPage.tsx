import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Check, FileCheck2, FileUp, LoaderCircle, Search, ShieldAlert, X } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { formatBytes } from '../../lib/utils'
import type { VerifyResult } from '../../types/api'
import { Button } from '../../components/ui/Button'
import { Field, Input } from '../../components/ui/Field'

const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf']
const maxBytes = 10 * 1024 * 1024

export function VerifyPage() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [artworkId, setArtworkId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<VerifyResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null
    setError('')
    if (selected && !allowedTypes.includes(selected.type)) { setError('Pilih file JPEG, PNG, GIF, WebP, atau PDF.'); event.target.value = ''; return }
    if (selected && selected.size > maxBytes) { setError('Ukuran file maksimal 10 MB.'); event.target.value = ''; return }
    setFile(selected)
    setResult(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setResult(null)
    if (!file) { setError('Pilih file yang ingin diverifikasi.'); return }
    setBusy(true)
    const form = new FormData()
    form.set('artwork_id', artworkId.trim())
    form.set('file', file)
    try { const response = await api.postForm<{ data: VerifyResult }>('/artworks/verify', form); setResult(response.data) }
    catch (e) { setError(errorMessage(e)) }
    finally { setBusy(false) }
  }

  const resultStyle = result?.result === 'VERIFIED'
    ? { icon: <Check size={22} />, label: 'File sesuai', detail: 'Hash file yang dikirim cocok dengan hash yang tercatat di blockchain.', style: 'border-ok-border bg-ok-bg text-ok-text' }
    : result?.result === 'TAMPERED'
      ? { icon: <ShieldAlert size={22} />, label: 'File berbeda', detail: 'Hash file tidak cocok dengan catatan blockchain. File mungkin berubah sejak didaftarkan.', style: 'border-danger-border bg-danger-bg text-danger-text' }
      : result ? { icon: <Search size={22} />, label: 'Catatan tidak ditemukan', detail: 'Artwork ID ini tidak memiliki catatan pada blockchain.', style: 'border-warn-border bg-warn-bg text-warn-text' } : null

  return <div className="mx-auto max-w-3xl space-y-6">
    <div className="text-center"><h1 className="text-2xl font-semibold tracking-tight text-ink">Verify artwork</h1><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted">Unggah file dan masukkan Artwork ID untuk membandingkan sidik digital dengan catatan di blockchain.</p></div>
    <form onSubmit={submit} className="space-y-5 rounded-lg border border-line bg-surface p-6 shadow-card sm:p-8">
      <Field label="Artwork ID" htmlFor="artwork-id" hint="ID tersedia pada receipt atau detail karya."><Input id="artwork-id" value={artworkId} onChange={(e) => { setArtworkId(e.target.value); setResult(null) }} placeholder="Masukkan Artwork ID" required /></Field>
      <Field label="File yang ingin diperiksa" htmlFor="verify-file" hint="JPEG, PNG, GIF, WebP, atau PDF · Maksimal 10 MB">
        <input ref={inputRef} id="verify-file" type="file" accept="image/jpeg,image/png,image/gif,image/webp,application/pdf" onChange={chooseFile} className="sr-only" />
        {file ? <div className="flex items-center gap-3 rounded-md border border-line bg-subtle p-4"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-line bg-surface text-body"><FileCheck2 size={19} /></div><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-ink">{file.name}</div><div className="mt-1 text-xs text-muted">{formatBytes(file.size)}</div></div><button type="button" onClick={() => { setFile(null); setResult(null); if (inputRef.current) inputRef.current.value = '' }} aria-label="Hapus file terpilih" className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink"><X size={16} /></button></div>
          : <button type="button" onClick={() => inputRef.current?.click()} className="flex w-full items-center justify-center gap-3 rounded-md border border-dashed border-ring/60 bg-subtle px-5 py-8 text-sm text-muted hover:border-ring hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><FileUp size={18} /> Pilih file untuk diperiksa</button>}
      </Field>
      {error && <div role="alert" className="rounded-md border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text">{error}</div>}
      <Button className="w-full py-3" type="submit" disabled={busy || !artworkId.trim()}>{busy ? <><LoaderCircle size={16} className="animate-spin" /> Membandingkan hash…</> : <><Search size={16} /> Verifikasi karya</>}</Button>
    </form>
    {result && resultStyle && <section aria-live="polite" className={`rounded-lg border p-5 sm:p-6 ${resultStyle.style}`}><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-line bg-surface">{resultStyle.icon}</span><div><div className="text-xs font-semibold uppercase tracking-[0.14em]">Hasil verifikasi · {result.result}</div><h2 className="mt-1 text-xl font-semibold tracking-tight">{resultStyle.label}</h2><p className="mt-1 text-sm leading-6 opacity-80">{resultStyle.detail}</p></div></div><div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-surface/70 p-3"><div className="text-[11px] opacity-70">Hash file yang dikirim</div><div className="mt-1 break-all font-mono text-[10px] leading-4">{result.submitted_hash}</div></div><div className="rounded-lg bg-surface/70 p-3"><div className="text-[11px] opacity-70">Hash blockchain</div><div className="mt-1 break-all font-mono text-[10px] leading-4">{result.blockchain_hash ?? 'Tidak tersedia'}</div></div></div>{result.artwork && <div className="mt-3 rounded-md border border-line/70 bg-surface/70 p-3"><div className="text-[11px] opacity-70">Creator address · tercatat</div><div className="mt-1 break-all font-mono text-[10px] leading-4">{result.artwork.creator_address}</div><div className="mt-2 text-[11px] opacity-70">Waktu registrasi: {new Date(result.artwork.registered_at).toLocaleString('id-ID')}</div></div>}</section>}
    <div className="flex items-start gap-2 rounded-md border border-line bg-surface px-4 py-3 text-xs leading-5 text-body"><ShieldAlert className="mt-0.5 shrink-0" size={14} /> Hasil ini hanya memeriksa integritas file terhadap catatan hash. Ini bukan penetapan pencipta, kepemilikan, atau hak cipta.</div>
    <p className="text-center text-xs text-muted">File hanya digunakan untuk proses verifikasi dan tidak disimpan permanen di browser.</p>
  </div>
}
