import React, { useMemo, useState } from 'react'
import { assets, cityList } from '../assets/assets'
import { useAppContext } from '../context/useAppContext'
import { motion } from 'motion/react'

const Hero = () => {
  const [pickupLocation, setPickupLocation] = useState('')

  const {
    pickupDate,
    setPickupDate,
    returnDate,
    setReturnDate,
    navigate,
  } = useAppContext()

  const today = useMemo(() => new Date().toISOString().split('T')[0], [])
  const minReturnDate = pickupDate && pickupDate > today ? pickupDate : today

  const handlePickupChange = (e) => {
    const nextPickup = e.target.value
    setPickupDate(nextPickup)
    if (returnDate && nextPickup && returnDate < nextPickup) {
      setReturnDate(nextPickup)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams({
      pickupLocation,
      pickupDate,
      returnDate,
    })
    navigate(`/cars?${params.toString()}`)
  }

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.7 }}
      className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-4 py-14 text-center text-[var(--text-primary)] sm:px-6 lg:px-8"
    >
      {/* Subtle agency ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="animate-ambient-glow absolute left-1/2 top-16 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--color-brand-soft)] blur-3xl sm:h-96 sm:w-[34rem]" />
      </div>

      {/* Eyebrow + Headline */}
      <div className="mx-auto max-w-3xl space-y-4">
        <motion.div
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="agency-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold tracking-wide text-[var(--text-secondary)]"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Curated Fleet • Dynamic Pricing • Instant KYC
        </motion.div>

        <motion.h1
          initial={{ y: 28, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl"
        >
          Luxury cars on{' '}
          <span className="text-[var(--accent)]">Rent</span>
        </motion.h1>

        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.65, delay: 0.28 }}
          className="mx-auto max-w-xl text-sm text-[var(--text-muted)] sm:text-base"
        >
          Self-drive SUVs, sedans, and EVs with transparent fare breakdowns,
          verified owners, and zero-friction pickup.
        </motion.p>
      </div>

      {/* Floating Search Capsule */}
      <motion.form
        initial={{ scale: 0.97, opacity: 0, y: 28 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.38 }}
        onSubmit={handleSearch}
        className="agency-surface mt-9 flex w-full max-w-5xl flex-col items-stretch gap-4 rounded-2xl p-4 text-left md:flex-row md:items-center md:justify-between md:gap-2 md:rounded-full md:p-2.5 md:pl-7"
      >
        <div className="grid flex-1 grid-cols-1 gap-4 divide-y divide-[var(--border-subtle)] md:grid-cols-3 md:gap-0 md:divide-x md:divide-y-0">
          {/* Pickup Location */}
          <div className="flex flex-col justify-center pt-1 md:pr-5 md:pt-0">
            <label
              htmlFor="hero-pickup-location"
              className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Pickup Location
            </label>
            <select
              id="hero-pickup-location"
              required
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              className="mt-0.5 w-full bg-transparent text-sm font-semibold text-[var(--text-primary)] focus:outline-none"
            >
              <option value="" className="bg-[var(--bg-surface)]">
                Select city
              </option>
              {cityList.map((city) => (
                <option
                  key={city}
                  value={city}
                  className="bg-[var(--bg-surface)]"
                >
                  {city}
                </option>
              ))}
            </select>
            <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              {pickupLocation || 'Airport & city hubs'}
            </span>
          </div>

          {/* Pick-up Date */}
          <div className="flex flex-col justify-center pt-3 md:px-5 md:pt-0">
            <label
              htmlFor="pickup-date"
              className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Pick-up Date
            </label>
            <input
              id="pickup-date"
              type="date"
              required
              min={today}
              value={pickupDate}
              onChange={handlePickupChange}
              className="mt-0.5 w-full bg-transparent text-sm font-semibold tabular-nums-lining text-[var(--text-primary)] focus:outline-none"
            />
            <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              Handover window
            </span>
          </div>

          {/* Return Date */}
          <div className="flex flex-col justify-center pt-3 md:px-5 md:pt-0">
            <label
              htmlFor="return-date"
              className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Return Date
            </label>
            <input
              id="return-date"
              type="date"
              required
              min={minReturnDate}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className="mt-0.5 w-full bg-transparent text-sm font-semibold tabular-nums-lining text-[var(--text-primary)] focus:outline-none"
            />
            <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              Flexible drop-off
            </span>
          </div>
        </div>

        <motion.button
          type="submit"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--color-brand-hover)] md:rounded-full md:py-4"
        >
          <img
            src={assets.search_icon}
            alt=""
            aria-hidden="true"
            className="h-4 w-4 brightness-300"
          />
          <span>Search Fleet</span>
        </motion.button>
      </motion.form>

      {/* Hero Vehicle Showcase */}
      <motion.div
        initial={{ y: 48, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.5 }}
        className="relative mt-10 w-full max-w-4xl"
      >
        <img
          src={assets.main_car}
          alt="Featured luxury rental car"
          className="mx-auto max-h-64 w-auto object-contain drop-shadow-[0_24px_38px_rgba(15,23,42,0.22)] sm:max-h-72"
        />
      </motion.div>

      {/* Subtle Trust Strip */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          GST-ready invoices
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          Refundable deposit hold
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          Multi-city fleet coverage
        </span>
      </div>
    </motion.section>
  )
}

export default Hero