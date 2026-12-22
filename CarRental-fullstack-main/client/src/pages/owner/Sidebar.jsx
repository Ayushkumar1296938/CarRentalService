import React, { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAppContext } from '../../context/useAppContext'
import { ownerMenuLinks } from '../../assets/assets'

// Replace with your permanent ImageKit / Cloudinary URL if you have one
const PERMANENT_OWNER_AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
      <rect width="160" height="160" rx="80" fill="#0f172a"/>
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="52" font-weight="700">AK</text>
    </svg>`
  )

const getKycBadgeStyle = (status) => {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'verified' || normalized === 'approved') {
    return 'badge-success'
  }
  if (normalized === 'pending' || normalized === 'under_review') {
    return 'badge-warning'
  }
  return 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]'
}

const Sidebar = () => {
  const { user, setUser, axios } = useAppContext()
  const location = useLocation()
  const [uploading, setUploading] = useState(false)

  const avatarSrc = user?.image || PERMANENT_OWNER_AVATAR
  const kycStatus = user?.kycStatus || 'Not_submitted'

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file || uploading) return

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file')
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('image', file)

      const { data } = await axios.post('/api/owner/update-image', formData)
      if (data?.success && data.image) {
        setUser((prev) => (prev ? { ...prev, image: data.image } : prev))
        toast.success(data.message || 'Profile photo updated permanently')
      } else {
        toast.error(data?.message || 'Could not update photo')
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className="flex h-full w-full flex-col bg-[var(--bg-surface)] text-[var(--text-primary)]">
      {/* Owner Identity Card */}
      <div className="flex flex-col items-center border-b border-[var(--border-subtle)] px-5 py-6 text-center">
        <label
          title="Click to upload profile photo"
          className="group relative h-20 w-20 cursor-pointer overflow-hidden rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] shadow-sm transition hover:border-[var(--accent)]"
        >
          <img
            src={avatarSrc}
            alt={user?.name || 'Ayush Kumar'}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-80"
          />
          <span
            className={`absolute inset-x-0 bottom-0 flex items-center justify-center bg-slate-950/80 py-1 text-[10px] font-semibold tracking-wide text-white transition ${
              uploading ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            {uploading ? 'Saving...' : 'Change'}
          </span>
          <input
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            disabled={uploading}
            className="sr-only"
          />
        </label>

        <p className="mt-3 text-sm font-bold tracking-tight">
          {user?.name || 'Ayush Kumar'}
        </p>
        <p className="text-[11px] font-medium text-[var(--text-muted)]">
          Fleet Operator Console
        </p>

        <span
          className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getKycBadgeStyle(
            kycStatus
          )}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
          KYC: {kycStatus}
        </span>
      </div>

      {/* Navigation */}
      <nav aria-label="Owner workspace navigation" className="flex flex-1 flex-col gap-1 p-3">
        <p className="px-3 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Workspace
        </p>

        {ownerMenuLinks.map((link) => {
          const isActive =
            link.path === '/owner'
              ? location.pathname === '/owner'
              : location.pathname.startsWith(link.path)

          return (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.path === '/owner'}
              className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[var(--color-brand-soft)] font-semibold text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[var(--accent)]"
                />
              ) : null}

              {link.icon ? (
                <img
                  src={link.icon}
                  alt=""
                  className={`h-4 w-4 shrink-0 transition ${
                    isActive ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'
                  }`}
                />
              ) : null}
              <span className="truncate">{link.name}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}

export default Sidebar