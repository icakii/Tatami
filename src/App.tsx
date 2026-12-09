import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { Account } from './pages/Account'
import { ForgotPassword, ResetPassword } from './pages/PasswordReset'
import { Landing } from './pages/Landing'
import { Privacy, Terms } from './pages/Legal'
import { Login } from './pages/Login'
import { Order } from './pages/Order'
import { Register } from './pages/Register'

// Accounts on this site come back with online payments (VITE_ONLINE_PAYMENTS);
// until then it is presentation + inquiries, and the only login is the club app.
const ACCOUNTS = import.meta.env.VITE_ONLINE_PAYMENTS === 'true'

function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="flex min-h-screen items-center justify-center text-shiro/50">...</div>
  if (!session) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  return <>{children}</>
}

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    // Arriving on /#section from another page: wait for the landing to render.
    const timer = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 120)
    return () => window.clearTimeout(timer)
  }, [pathname, hash])
  return null
}

export default function App() {
  const { i18n } = useTranslation()
  useEffect(() => {
    document.documentElement.lang = i18n.resolvedLanguage ?? 'bg'
  }, [i18n.resolvedLanguage])

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={ACCOUNTS ? <Login /> : <Navigate to="/" replace />} />
        <Route path="/register" element={ACCOUNTS ? <Register /> : <Navigate to="/" replace />} />
        <Route path="/forgot-password" element={ACCOUNTS ? <ForgotPassword /> : <Navigate to="/" replace />} />
        <Route path="/reset-password" element={ACCOUNTS ? <ResetPassword /> : <Navigate to="/" replace />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        {/* Open to everyone: an order is a request, no account needed. */}
        <Route path="/order" element={<Order />} />
        <Route
          path="/account"
          element={
            ACCOUNTS ? (
              <RequireAuth>
                <Account />
              </RequireAuth>
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
