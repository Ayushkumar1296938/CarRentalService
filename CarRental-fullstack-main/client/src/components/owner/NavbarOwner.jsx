import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../../assets/assets'
import { useAppContext } from '../../context/useAppContext'

const NavbarOwner = () => {
  const { user } = useAppContext()

  const displayName = user?.name || 'Owner'
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'OW'

  return (
    <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-[var(--text-primary)]">
      <div className="flex items-center gap-3">
        <Link
          to="/"
          aria-label="Go to CarRental storefront"
          className="flex items-center gap-2.5 rounded-lg py-1 transition hover:opacity-85"
        >
          <img
            src={assets.logo}
            alt="CarRental"
            className="h-7 w-auto object-contain"
          />
        </Link>

        <span className="hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[var(--text-secondary)] sm:inline-flex">
          Owner Console
        </span>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <Link
          to="/"
          className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] md:inline-flex"
        >
          <span>View Storefront</span>
          <span aria-hidden="true">→</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold leading-tight">
              Welcome, {displayName}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Fleet Admin
            </p>
          </div>

          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-soft)] text-xs font-bold text-[var(--accent)] ring-1 ring-[var(--border-strong)]"
          >
            {initials}
          </span>
        </div>
      </div>
    </div>
  )
}

export default NavbarOwner