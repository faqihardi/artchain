import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, FileImage, FileUp, LoaderCircle, ShieldCheck, X } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { formatBytes, truncate } from '../../lib/utils'
import type { Artwork } from '../../types/api'
import { Button } from '../../components/ui/Button'
import { Field, Input, Textarea } from '../../components/ui/Field'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { LocalFilePreview } from '../../components/artworks/ArtworkPreview'

const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf']
const maxBytes = 10 * 1024 * 1024

export function UploadPage() {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState<Artwork | null>(null)

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null
    setError('')
    if (selected && !allowedTypes.includes(selected.type)) { setError('Pilih file JPEG, PNG, GIF, WebP, atau PDF.'); event.target.value = ''; return }
    if (selected && selected.size > maxBytes) { setError('Ukuran file maksimal 10 MB.'); event.target.value = ''; return }
    setFile(selected)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!file) { setError('Pilih file karya yang ingin didaftarkan.'); return }
    setBusy(true)
    const body = new FormData()
    body.set('title', title.trim())
    body.set('description', description.trim())
    body.set('file', file)
    try {
      const response = await api.postForm<{ data: Artwork }>('/artworks', body)
      if (response.data.registration_status.toLowerCase() !== 'confirmed') {
        setError('API menerima respons, tetapi status blockchain belum confirmed. Jangan unggah ulang; periksa dashboard atau hubungi administrator untuk memastikan outcome transaksi.')
        return
      }
      setReceipt(response.data)
    } catch (requestError) { setError(errorMessage(requestError)) }
    finally { setBusy(false) }
  }

  if (receipt) {
    return <div className="mx-auto max-w-2xl space-y-5">
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={14} /> Kembali ke koleksi</Link>
      <div className="rounded-lg border border-line bg-surface p-6 shadow-card sm:p-8">
        <div className="grid h-12 w-12 place-items-center rounded-md border border-line bg-subtle text-ok-text"><Check size={22} /></div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-muted">Registrasi confirmed</p>
        <h1 className="mt-2 font-display text-3xl text-ink">Karyamu telah tercatat.</h1>
        <p className="mt-2 text-sm leading-6 text-body">Receipt registrasi sudah dikonfirmasi. Simpan Artwork ID untuk verifikasi publik.</p>
        <div className="mt-7 flex items-center justify-between rounded-md border border-line bg-subtle px-4 py-3"><div><div className="text-xs text-muted">Status</div><div className="mt-1"><StatusBadge status={receipt.registration_status}>Confirmed</StatusBadge></div></div><span className="font-mono text-xs text-muted">{truncate(receipt.artwork_id)}</span></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-md border border-line p-4"><div className="text-xs text-muted">SHA-256</div><div className="mt-2 break-all font-mono text-xs leading-5 text-body">{receipt.file_hash}</div></div><div className="rounded-md border border-line p-4"><div className="text-xs text-muted">Transaction hash</div><div className="mt-2 break-all font-mono text-xs leading-5 text-body">{receipt.transaction?.transaction_hash ?? 'Belum tersedia'}</div></div></div>
        <Button className="mt-7 w-full" onClick={() => navigate(`/artworks/${receipt.id}`)}>Lihat detail karya <ArrowLeft className="rotate-180" size={15} /></Button>
      </div>
    </div>
  }

  return <div className="mx-auto max-w-3xl">
    <Link to="/dashboard" className="mb-7 inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={14} /> Kembali ke koleksi</Link>
    <div className="mb-8"><h1 className="text-2xl font-semibold tracking-tight text-ink">Upload artwork</h1><p className="mt-2 max-w-lg text-sm leading-6 text-muted">File akan dikirim ke ArtChain untuk dihitung hash-nya dan dicatat melalui layanan registrasi.</p></div>
    <form onSubmit={submit} className="space-y-6 rounded-lg border border-line bg-surface p-6 shadow-card sm:p-8">
      <Field label="Judul karya" htmlFor="title"><Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Senja di Ujung Kota" maxLength={255} required /></Field>
      <Field label="Deskripsi" htmlFor="description" hint="Opsional · Maksimal 10.000 karakter"><Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ceritakan sedikit tentang karya ini…" rows={4} maxLength={10000} /></Field>
      <Field label="File karya" htmlFor="file" hint="JPEG, PNG, GIF, WebP, atau PDF · Maksimal 10 MB">
        <input ref={inputRef} id="file" type="file" accept="image/jpeg,image/png,image/gif,image/webp,application/pdf" onChange={chooseFile} className="sr-only" />
        {file ? <>
          <div className="flex items-center gap-3 rounded-md border border-line bg-subtle p-4"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-line bg-surface text-body"><FileImage size={19} /></div><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-ink">{file.name}</div><div className="mt-1 text-xs text-muted">{formatBytes(file.size)}</div></div><button type="button" onClick={() => { setFile(null); if (inputRef.current) inputRef.current.value = '' }} aria-label="Hapus file terpilih" className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink"><X size={16} /></button></div>
          <div className="mt-3"><LocalFilePreview file={file} /></div>
        </> : <button type="button" onClick={() => inputRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const dropped = e.dataTransfer.files[0]; if (dropped) { const transfer = new DataTransfer(); transfer.items.add(dropped); if (inputRef.current) { inputRef.current.files = transfer.files; inputRef.current.dispatchEvent(new Event('change', { bubbles: true })) } } }} className="flex w-full flex-col items-center rounded-md border border-dashed border-ring/60 bg-subtle px-5 py-10 text-center transition hover:border-ring hover:bg-line/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><span className="grid h-11 w-11 place-items-center rounded-md border border-line bg-surface text-body shadow-sm"><FileUp size={20} /></span><span className="mt-4 text-sm font-medium text-ink">Pilih file atau tarik ke sini</span><span className="mt-1 text-xs text-muted">File tidak disimpan permanen di browser</span></button>}
      </Field>
      {error && <div role="alert" className="rounded-md border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text">{error}</div>}
      <div className="flex items-start gap-2 rounded-md border border-line bg-subtle p-3 text-xs leading-5 text-body"><ShieldCheck className="mt-0.5 shrink-0 text-body" size={15} /> Hash dihitung oleh API. Jangan menutup halaman sampai permintaan selesai. Jika respons transaksi tidak pasti, jangan unggah ulang otomatis.</div>
      <div className="flex flex-col-reverse justify-end gap-3 border-t border-line pt-5 sm:flex-row"><Button type="button" variant="secondary" onClick={() => navigate('/dashboard')}>Batal</Button><Button type="submit" disabled={busy || !title.trim()}>{busy ? <><LoaderCircle size={16} className="animate-spin" /> Mengirim dan mendaftarkan…</> : 'Daftarkan karya'}</Button></div>
    </form>
  </div>
}
