import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { FilePlus2, Fingerprint, LayoutDashboard, LogOut, Menu, SearchCheck, ShieldCheck, X } from 'lucide-react'
import { useAuth } from '../../app/AuthContext'
import { ThemeToggle } from '../ui/ThemeToggle'
import { BrandLogo } from './BrandLogo'

function IconNav({ to, label, icon: Icon, end = false }: { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }) {
  return <NavLink end={end} to={to} className={({ isActive }) => `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-subtle text-ink' : 'text-body hover:bg-subtle hover:text-ink'}`}><Icon size={16} strokeWidth={1.8} /><span>{label}</span></NavLink>
}

export function AppLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const logout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    await signOut().catch(() => undefined)
    setLogoutOpen(false)
    setLoggingOut(false)
    navigate('/login')
  }

  const pageTitle = location.pathname.startsWith('/artworks/') ? 'Artwork details'
    : location.pathname === '/upload' ? 'Upload artwork'
      : location.pathname === '/verify' ? 'Public verification'
        : 'Dashboard'

  const closeMobile = () => setMobileOpen(false)

  return <div className="min-h-screen bg-canvas text-body">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
      <Link to={user ? '/dashboard' : '/verify'} className="flex h-14 items-center gap-2.5 border-b border-line px-5" aria-label="ArtChain home">
        <BrandLogo className="h-8 w-8" />
        <span className="text-sm font-semibold tracking-tight text-ink">ArtChain <span className="font-normal text-muted">Studio</span></span>
      </Link>
      <div className="px-3 pt-6">
        {user && <>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Workspace</p>
          <nav className="space-y-1" aria-label="Navigasi workspace">
            <IconNav to="/dashboard" label="Overview" icon={LayoutDashboard} />
            <IconNav to="/upload" label="Upload artwork" icon={FilePlus2} />
          </nav>
        </>}
        <p className="mb-2 mt-7 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Tools</p>
        <nav className="space-y-1" aria-label="Tools">
          <IconNav to="/verify" label="Verify artwork" icon={SearchCheck} />
        </nav>
      </div>
      <div className="mt-auto flex h-14 shrink-0 items-center gap-3 border-t border-line px-4">
        {user ? <div className="flex min-w-0 flex-1 items-center gap-3"><div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-subtle text-xs font-semibold text-body">{user.name.slice(0, 1).toUpperCase()}</div><div className="min-w-0"><p className="truncate text-xs font-medium text-ink">{user.name}</p><p className="truncate text-[11px] leading-tight text-muted">{user.email}</p></div></div>
          : <Link to="/login" className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-body hover:bg-subtle"><Fingerprint size={16} /> Creator login</Link>}
        {user && <button type="button" onClick={() => setLogoutOpen(true)} aria-label="Keluar" className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted hover:bg-subtle hover:text-ink"><LogOut size={15} /></button>}
      </div>
    </aside>

    <div className="flex min-h-screen flex-col lg:pl-64">
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Buka navigasi" className="grid h-8 w-8 place-items-center rounded-md text-body hover:bg-subtle lg:hidden"><Menu size={18} /></button>
          <div className="hidden items-center gap-2 text-sm text-muted sm:flex"><span>ArtChain</span><span>/</span><span className="font-medium text-ink">{pageTitle}</span></div>
          <span className="text-sm font-semibold text-ink sm:hidden">{pageTitle}</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link to="/verify" className="hidden items-center gap-2 text-xs font-medium text-body hover:text-ink sm:inline-flex"><ShieldCheck size={15} /> Public verifier</Link>
          <ThemeToggle />
          {user ? <button type="button" onClick={() => setLogoutOpen(true)} className="inline-flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-body hover:bg-subtle lg:hidden"><LogOut size={14} /> Keluar</button> : <Link to="/login" className="text-sm font-medium text-body hover:text-ink">Masuk</Link>}
        </div>
      </header>

      {mobileOpen && <div className="fixed inset-0 z-40 lg:hidden"><button type="button" aria-label="Tutup navigasi" className="absolute inset-0 bg-slate-950/40" onClick={closeMobile} /><aside className="absolute inset-y-0 left-0 flex w-72 flex-col border-r border-line bg-surface shadow-xl"><div className="flex h-14 items-center justify-between border-b border-line px-4"><Link to={user ? '/dashboard' : '/verify'} onClick={closeMobile} className="flex items-center gap-2 text-sm font-semibold text-ink"><BrandLogo className="h-8 w-8" />ArtChain Studio</Link><button type="button" onClick={closeMobile} aria-label="Tutup navigasi" className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-subtle"><X size={17} /></button></div><nav className="space-y-1 p-3" aria-label="Navigasi mobile">{user && <><IconNav to="/dashboard" label="Overview" icon={LayoutDashboard} /><span onClick={closeMobile}><IconNav to="/upload" label="Upload artwork" icon={FilePlus2} /></span></>}<span onClick={closeMobile}><IconNav to="/verify" label="Verify artwork" icon={SearchCheck} /></span></nav><div className="mt-auto border-t border-line p-3">{user ? <button type="button" onClick={() => { closeMobile(); setLogoutOpen(true) }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-body hover:bg-subtle"><LogOut size={16} /> Keluar</button> : <Link onClick={closeMobile} to="/login" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-body hover:bg-subtle"><Fingerprint size={16} /> Creator login</Link>}</div></aside></div>}

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9"><Outlet /></main>
      <footer className="shrink-0 border-t border-line bg-surface"><div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 text-xs text-muted sm:px-6 lg:px-8"><span>ArtChain · Digital provenance</span><span className="inline-flex items-center gap-1.5"><ShieldCheck size={13} /> API-backed integrity records</span></div></footer>
    </div>

    {logoutOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !loggingOut) setLogoutOpen(false) }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="logout-title" aria-describedby="logout-description" className="w-full max-w-sm rounded-lg border border-line bg-surface p-6 shadow-lg">
        <h2 id="logout-title" className="text-base font-semibold tracking-tight text-ink">Keluar dari ArtChain?</h2><p id="logout-description" className="mt-2 text-sm leading-6 text-muted">Sesi kamu akan diakhiri pada perangkat ini.</p>
        <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setLogoutOpen(false)} disabled={loggingOut} className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink hover:bg-subtle disabled:opacity-50">Batal</button><button type="button" onClick={() => void logout()} disabled={loggingOut} className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-accent-fg hover:bg-accent/90 disabled:opacity-50">{loggingOut ? 'Keluar…' : 'Ya, keluar'}</button></div>
      </section>
    </div>}
  </div>
}
