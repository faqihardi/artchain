import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { useAuth } from '../../app/AuthContext'
import type { User } from '../../types/api'
import { Button } from '../../components/ui/Button'
import { Field, Input } from '../../components/ui/Field'
import { ThemeToggle } from '../../components/ui/ThemeToggle'
import { BrandLogo } from '../../components/layout/BrandLogo'

type Props = { mode: 'login' | 'register' }

export function AuthPage({ mode }: Props) {
  const isRegister = mode === 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  if (user) return <Navigate to="/dashboard" replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password.length < 8) { setError('Kata sandi harus terdiri dari minimal 8 karakter.'); return }
    if (isRegister && password !== confirmation) { setError('Konfirmasi kata sandi tidak cocok.'); return }
    setBusy(true)
    try {
      const result = await api.post<{ data: User; token: string }>(isRegister ? '/register' : '/login', isRegister
        ? { name: name.trim(), email: email.trim(), password, password_confirmation: confirmation }
        : { email: email.trim(), password })
      signIn(result.token, result.data)
      const destination = (location.state as { from?: string } | null)?.from ?? '/dashboard'
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally { setBusy(false) }
  }

  const eyeButton = 'absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

  return <main className="relative grid min-h-screen bg-canvas lg:grid-cols-[minmax(0,1.05fr)_minmax(440px,0.95fr)]">
    <div className="absolute right-4 top-4 z-10 lg:right-6 lg:top-6"><ThemeToggle /></div>
    <section className="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
      <div className="absolute -right-24 top-1/4 h-96 w-96 rounded-full border border-white/10" /><div className="absolute -right-8 top-[30%] h-64 w-64 rounded-full border border-white/10" />
      <Link to="/" className="relative flex items-center gap-2.5"><BrandLogo className="h-9 w-9 invert" /><span className="text-base font-semibold tracking-tight">ArtChain <span className="font-normal text-slate-400">Studio</span></span></Link>
      <div className="absolute right-12 top-12 xl:right-16"><Link to="/verify" className="rounded-md border border-white/20 px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10 hover:text-white">Verifikasi publik <ArrowRight className="ml-1 inline" size={13} /></Link></div>
      <div className="relative max-w-lg"><div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/70"><ShieldCheck size={14} /> Provenance, made accessible</div><h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">Jejak digital.<br /><span className="text-slate-300">Bukti yang transparan.</span></h1><p className="mt-6 max-w-md text-base leading-7 text-white/60">Simpan sidik digital karya dan verifikasi integritasnya dengan catatan yang transparan.</p></div>
      <p className="relative text-xs text-white/40">ArtChain · Digital provenance workspace</p>
    </section>
    <section className="flex min-h-screen flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 xl:px-24">
      <div className="mb-12 flex items-center justify-between lg:hidden"><Link to="/" className="inline-flex items-center gap-2 text-xs text-muted hover:text-ink"><ArrowLeft size={14} /> Kembali</Link><Link to="/verify" className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-xs font-medium text-body hover:bg-subtle"><ShieldCheck size={14} /> Verifikasi publik</Link></div>
      <div className="mx-auto w-full max-w-[420px]">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted">{isRegister ? 'Mulai berkarya' : 'Selamat datang kembali'}</p>
        <h2 className="text-2xl font-semibold tracking-tight text-ink">{isRegister ? 'Buat akun creator' : 'Masuk ke ArtChain'}</h2>
        <p className="mt-3 text-sm leading-6 text-muted">{isRegister ? 'Bangun rekam jejak digital untuk karya orisinalmu.' : 'Lanjutkan mengelola dan menjaga integritas karyamu.'}</p>
        <form onSubmit={submit} className="mt-9 space-y-5" noValidate>
          {isRegister && <Field label="Nama creator" htmlFor="name"><Input id="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Nama lengkap" required maxLength={255} /></Field>}
          <Field label="Alamat email" htmlFor="email"><Input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" required /></Field>
          <Field label="Kata sandi" htmlFor="password" hint={isRegister ? 'Minimal 8 karakter.' : undefined}><div className="relative"><Input id="password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" required minLength={8} className="pr-12" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={showPassword} className={eyeButton}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></Field>
          {isRegister && <Field label="Konfirmasi kata sandi" htmlFor="confirmation"><div className="relative"><Input id="confirmation" type={showConfirmation ? 'text' : 'password'} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="Ulangi kata sandi" required minLength={8} className="pr-12" /><button type="button" onClick={() => setShowConfirmation((visible) => !visible)} aria-label={showConfirmation ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'} aria-pressed={showConfirmation} className={eyeButton}>{showConfirmation ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></Field>}
          {error && <div role="alert" className="rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text">{error}</div>}
          <Button type="submit" disabled={busy} className="w-full py-2.5">{busy ? 'Memproses…' : isRegister ? 'Buat akun' : 'Masuk'} {!busy && <ArrowRight size={16} />}</Button>
        </form>
        <p className="mt-7 text-center text-sm text-muted">{isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'} <Link className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ring" to={isRegister ? '/login' : '/register'}>{isRegister ? 'Masuk' : 'Daftar sekarang'}</Link></p>
        <p className="mt-12 text-center text-[11px] leading-5 text-muted">Dengan melanjutkan, kamu menyetujui penggunaan ArtChain untuk pencatatan dan verifikasi integritas file.</p>
      </div>
    </section>
  </main>
}
