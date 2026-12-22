import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { assets, menuLinks } from '../assets/assets'
import { useAppContext } from '../context/useAppContext'
import NotificationDropdown from './NotificationDropdown'

const getKycBadgeClass = (status) => {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'verified' || normalized === 'approved') {
    return 'badge-success'
  }
  if (normalized === 'pending' || normalized === 'under_review') {
    return 'badge-warning'
  }
  return 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]'
}

const Navbar = () => {
  const { setShowLogin, user, logout, isOwner, axios, setIsOwner } = useAppContext()

  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [navSearch, setNavSearch] = useState('')
  const [switchingRole, setSwitchingRole] = useState(false)

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  const changeRole = async () => {
    if (switchingRole) return
    setSwitchingRole(true)
    try {
      const { data } = await axios.post('/api/owner/change-role')
      if (data?.success) {
        setIsOwner(true)
        toast.success(data.message || 'Owner access enabled')
        navigate('/owner')
      } else {
        toast.error(data?.message || 'Could not switch role')
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setSwitchingRole(false)
    }
  }

  const navigateToSearch = () => {
    const trimmed = navSearch.trim()
    navigate(trimmed ? `/cars?q=${encodeURIComponent(trimmed)}` : '/cars')
    setOpen(false)
  }

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      navigateToSearch()
    }
  }

  const isHome = location.pathname === '/'

  return (
    <header
      className={`sticky top-0 z-40 h-16 border-b border-[var(--border-subtle)] transition-colors ${
        isHome ? 'agency-glass' : 'bg-[var(--bg-surface)]/95 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Brand Logo */}
        <Link
          to="/"
          aria-label="CarRental home"
          className="flex shrink-0 items-center gap-2 rounded-lg py-1 transition hover:opacity-85"
        >
          <img
            src={assets.logo}
            alt="CarRental logo"
            className="h-7 w-auto object-contain sm:h-8"
          />
        </Link>

        {/* Mobile Backdrop */}
        {open ? (
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-x-0 bottom-0 top-16 z-30 bg-slate-950/45 backdrop-blur-xs sm:hidden"
          />
        ) : null}

        {/* Nav Links + Search + Actions */}
        <nav
          aria-label="Primary navigation"
          className={`fixed inset-x-0 top-16 z-40 flex max-h-[calc(100vh-4rem)] flex-col gap-5 overflow-y-auto border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-secondary)] shadow-xl transition-transform duration-200 sm:static sm:inset-auto sm:z-auto sm:max-h-none sm:flex-row sm:items-center sm:gap-6 sm:overflow-visible sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none lg:gap-8 ${
            open ? 'translate-y-0' : '-translate-y-[120%] sm:translate-y-0'
          }`}
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-1.5 lg:gap-2">
            {menuLinks.map((link, index) => {
              const isActive =
                link.path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(link.path)

              return (
                <Link
                  key={`${link.path}-${index}`}
                  to={link.path}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  className={`rounded-xl px-3 py-2 font-medium transition sm:py-1.5 ${
                    isActive
                      ? 'bg-[var(--color-brand-soft)] font-semibold text-[var(--accent)]'
                      : 'hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {link.name}
                </Link>
              )
            })}
          </div>

          {/* Search Pill */}
          <div className="flex w-full items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-1.5 transition focus-within:border-[var(--accent)] sm:max-w-52 lg:max-w-60">
            <input
              type="text"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              onKeyDown={handleSearchSubmit}
              placeholder="Search models, EV..."
              aria-label="Search cars"
              className="w-full bg-transparent text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="button"
              onClick={navigateToSearch}
              aria-label="Submit car search"
              className="shrink-0 cursor-pointer opacity-75 transition hover:opacity-100"
            >
              <img src={assets.search_icon} alt="" className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* User Controls */}
          <div className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4 sm:flex-row sm:items-center sm:gap-3 sm:border-0 sm:pt-0">
            {user ? (
              <div className="flex flex-wrap items-center gap-3">
                <NotificationDropdown />
                <Link
                  to="/kyc"
                  onClick={() => setOpen(false)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition hover:opacity-90 ${getKycBadgeClass(
                    user.kycStatus
                  )}`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
                  KYC: {user.kycStatus || 'unverified'}
                </Link>
              </div>
            ) : null}

            <button
              type="button"
              disabled={switchingRole}
              onClick={() => (isOwner ? navigate('/owner') : changeRole())}
              className="cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)] disabled:opacity-60"
            >
              {isOwner
                ? 'Dashboard'
                : switchingRole
                ? 'Enabling...'
                : 'List cars'}
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false)
                user ? logout() : setShowLogin(true)
              }}
              className="cursor-pointer rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[var(--color-brand-hover)]"
            >
              {user ? 'Logout' : 'Login'}
            </button>
          </div>
        </nav>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((prev) => !prev)}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:hidden"
        >
          <img
            src={open ? assets.close_icon : assets.menu_icon}
            alt=""
            className="h-4 w-4"
          />
        </button>
      </div>
    </header>
  )
}

export default Navbar