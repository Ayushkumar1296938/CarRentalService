import React, { useEffect } from 'react'
import NavbarOwner from '../../components/owner/NavbarOwner'
import Sidebar from '../../components/owner/Sidebar'
import { Outlet } from 'react-router-dom'
import { useAppContext } from '../../context/useAppContext'

const Layout = () => {
  const { isOwner, navigate, user, token } = useAppContext()

  useEffect(() => {
    const savedToken = token || localStorage.getItem('token')
    if (!savedToken) {
      navigate('/')
      return
    }
    if (user && !isOwner) {
      navigate('/')
    }
  }, [isOwner, user, token, navigate])

  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Subtle agency backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="animate-ambient-glow absolute -top-32 right-1/4 h-80 w-80 rounded-full bg-[var(--color-brand-soft)] blur-3xl" />
      </div>

      {/* Accessibility skip link */}
      <a
        href="#owner-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to workspace
      </a>

      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] agency-glass">
        <NavbarOwner />
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 md:w-64 md:border-b-0 md:border-r lg:w-72">
          <div className="md:sticky md:top-[64px] md:h-[calc(100vh-64px)] md:overflow-y-auto">
            <Sidebar />
          </div>
        </aside>

        <main
          id="owner-main-content"
          className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          <div className="mx-auto w-full max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export default Layout