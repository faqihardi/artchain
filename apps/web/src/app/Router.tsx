import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { AppLayout } from '../components/layout/AppLayout'
import { AuthPage } from '../features/auth/AuthPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { UploadPage } from '../features/artworks/UploadPage'
import { ArtworkDetailPage } from '../features/artworks/ArtworkDetailPage'
import { VerifyPage } from '../features/verification/VerifyPage'

function Protected() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="grid min-h-[60vh] place-items-center text-sm text-muted">Memeriksa sesi…</div>
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
}

export function Router() {
  return <Routes>
    <Route element={<AppLayout />}>
      <Route path="/" element={<Navigate to="/verify" replace />} />
      <Route path="/verify" element={<VerifyPage />} />
    </Route>
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route element={<Protected />}>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/artworks/:id" element={<ArtworkDetailPage />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
}
