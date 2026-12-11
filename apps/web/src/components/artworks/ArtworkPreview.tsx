import { useEffect, useState } from 'react'
import { FileText } from 'lucide-react'
import { authedUrl } from '../../lib/api'

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="overflow-hidden rounded-md border border-line bg-subtle"><div className="flex justify-center p-3">{children}</div></div>
}

function Fallback({ label, href }: { label: string; href?: string }) {
  return <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-line bg-subtle px-4 py-10 text-center text-muted">
    <FileText size={20} />
    <p className="max-w-full truncate text-xs">{label}</p>
    {href && <a href={href} target="_blank" rel="noreferrer" className="text-xs font-medium text-body underline underline-offset-4 hover:text-ink">Buka file di tab baru</a>}
  </div>
}

// Pratinjau file yang baru dipilih di form (belum terunggah) — memakai object URL lokal.
export function LocalFilePreview({ file }: { file: File }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  if (!url) return null
  if (file.type === 'application/pdf') {
    return <Frame><iframe src={url} title={`Pratinjau ${file.name}`} className="h-80 w-full rounded" /></Frame>
  }
  if (file.type.startsWith('image/')) {
    return <Frame><img src={url} alt={`Pratinjau ${file.name}`} className="max-h-72 w-auto max-w-full rounded object-contain" /></Frame>
  }
  return <Fallback label={file.name} />
}

// Pratinjau karya terdaftar dari API — token dikirim via query karena <img>/<iframe>
// tidak bisa memasang header Authorization.
export function RemoteArtworkPreview({ artworkId, filename, mimeType }: { artworkId: number; filename: string; mimeType: string }) {
  const src = authedUrl(`/artworks/${artworkId}/file`)
  const [failed, setFailed] = useState(false)

  if (mimeType === 'application/pdf') {
    return <Frame><iframe src={src} title={`Pratinjau ${filename}`} className="h-80 w-full rounded" /></Frame>
  }
  if (mimeType.startsWith('image/')) {
    return <img src={src} alt={`Pratinjau ${filename}`} onError={() => setFailed(true)} className={`max-h-72 w-auto max-w-full rounded object-contain ${failed ? 'hidden' : ''}`} />
  }
  return <Fallback label={filename} href={src} />
}
