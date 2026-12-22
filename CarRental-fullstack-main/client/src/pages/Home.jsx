import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import Banner from '../components/Banner'
import Testimonial from '../components/Testimonial'
import Newsletter from '../components/Newsletter'
import CarCard from '../components/CarCard'
import { useAppContext } from '../context/useAppContext'

const TABS = ['All', 'Sedans', 'SUVs', 'EVs', 'Luxury']

const STEPS = [
  ['Search and compare', 'Pick your city, dates and category with clear daily pricing.'],
  ['Verify and book', 'Complete license KYC and get instant booking confirmation.'],
  ['Pick up and drive', 'Collect a sanitized, inspected car from a hub or your doorstep.'],
  ['Return', 'Get a trip summary, receipt and deposit settlement.'],
]

const PILLARS = [
  ['Transparent pricing', 'Base rates, surge and deposit terms shown upfront.'],
  ['24/7 roadside help', 'Breakdown support and replacement assistance.'],
  ['Inspected and sanitized', 'Multi-point safety checks before every handover.'],
  ['Flexible cancellation', 'Cancel or change eligible bookings with clear refund rules.'],
]

function matchesTab(car, tab) {
  const cat = String(car?.category || '').toLowerCase()
  const fuel = String(car?.fuel_type ?? car?.fuelType ?? '').toLowerCase()
  const model = String(car?.model || '').toLowerCase()
  if (tab === 'Sedans') return cat.includes('sedan')
  if (tab === 'SUVs') return cat.includes('suv') || cat.includes('mpv')
  if (tab === 'EVs')
    return cat.includes('electric') || cat.includes('ev') || fuel.includes('electric') || fuel.includes('ev') || model.includes('ev')
  if (tab === 'Luxury') return cat.includes('luxury') || cat.includes('convertible')
  return true
}

// Local date (toISOString gives yesterday in India before 5:30 AM)
const localToday = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().split('T')[0]
}

const display = { fontFamily: "'Barlow Condensed', sans-serif" }
const field =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 focus:outline-2 focus:outline-[#0B6B4F]'

const Home = () => {
  const navigate = useNavigate()
  const {
    cars: rawCars = [],
    fetchCars,
    pickupDate,
    setPickupDate,
    returnDate,
    setReturnDate,
    currency: contextCurrency,
    user,
  } = useAppContext()
  const currency = contextCurrency || import.meta.env.VITE_CURRENCY || '₹'

  const [location, setLocation] = useState('')
  const [tab, setTab] = useState('All')
  const [loading, setLoading] = useState(true)

  const cars = useMemo(() => (Array.isArray(rawCars) ? rawCars.filter(Boolean) : []), [rawCars])
  const today = localToday()
  const money = (n) => `${currency}${Number(n).toLocaleString('en-IN')}`

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      try {
        await fetchCars?.()
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [fetchCars])

  const dateError = () =>
    toast.error('Drop-off date cannot be earlier than pickup date', { id: 'date-range-error' })

  const changePickup = (val) => {
    setPickupDate(val)
    if (returnDate && val && returnDate < val) setReturnDate(val)
  }

  const changeReturn = (val) => {
    if (pickupDate && val && val < pickupDate) return dateError()
    setReturnDate(val)
  }

  const tripDays = useMemo(() => {
    if (!pickupDate || !returnDate) return 0
    const diff = new Date(returnDate) - new Date(pickupDate)
    if (Number.isNaN(diff) || diff < 0) return 0
    return Math.max(1, Math.ceil(diff / 86400000))
  }, [pickupDate, returnDate])

  const fleet = useMemo(() => {
    const q = location.trim().toLowerCase()
    return cars
      .filter(
        (c) =>
          matchesTab(c, tab) &&
          `${c.brand || ''} ${c.model || ''} ${c.location || ''}`.toLowerCase().includes(q)
      )
      .slice(0, 6)
  }, [cars, tab, location])

  const spotlight =
    fleet.find((c) => c.isAvaliable !== false && c.maintenanceStatus !== 'retired') ||
    fleet[0] ||
    cars[0]
  const spotlightName = [spotlight?.brand, spotlight?.model].filter(Boolean).join(' ')
  const startPrice = Number(fleet[0]?.pricePerDay ?? fleet[0]?.price ?? 0)

  const search = (e) => {
    e.preventDefault()
    if (pickupDate && returnDate && returnDate < pickupDate) return dateError()
    const params = new URLSearchParams()
    if (location.trim()) params.set('q', location.trim())
    if (tab !== 'All') params.set('category', tab)
    if (pickupDate) params.set('pickup', pickupDate)
    if (returnDate) params.set('return', returnDate)
    const qs = params.toString()
    navigate(qs ? `/cars?${qs}` : '/cars')
  }

  return (
    <div className="overflow-x-clip bg-[#F4F7F6] text-[#14213D]" style={{ fontFamily: "'Barlow', sans-serif" }}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Condensed:wght@700&display=swap"
      />

      {/* Hero */}
      <header className="bg-[#0B6B4F] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 pb-28 pt-14 md:grid-cols-2">
          <div>
            <h1 className="text-6xl leading-[0.95] sm:text-7xl lg:text-8xl" style={display}>
              Drive the moment. Pick up in minutes.
            </h1>
            <p className="mt-5 max-w-md text-lg text-emerald-50">
              Clear daily fares, instant KYC and sanitized cars for city commutes and weekend trips.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" onClick={() => navigate('/cars')} className="cursor-pointer rounded-lg bg-[#FFC928] px-6 py-3 font-semibold text-[#14213D] hover:bg-[#ffd759]">
                Explore fleet
              </button>
              <button type="button" onClick={() => navigate('/kyc')} className="cursor-pointer rounded-lg border-2 border-white/60 px-6 py-3 font-semibold hover:bg-white/10">
                {user?.kycStatus === 'verified' ? 'KYC verified' : 'Verify license'}
              </button>
            </div>
          </div>

          {spotlight?.image && (
            <figure>
              <img src={spotlight.image} alt={spotlightName || 'Featured rental car'} className="aspect-[4/3] w-full rounded-t-[8rem] rounded-b-2xl object-cover" />
              <figcaption className="mt-3 flex justify-between gap-3 font-medium">
                <span>{spotlightName || 'Featured car'}</span>
                {spotlight.pricePerDay && <span className="text-[#FFC928]">{money(spotlight.pricePerDay)}/day</span>}
              </figcaption>
            </figure>
          )}
        </div>
      </header>

      {/* Booking bar */}
      <form onSubmit={search} className="relative z-10 mx-auto -mt-16 w-[calc(100%-2rem)] max-w-5xl rounded-2xl border-t-8 border-[#FFC928] bg-white p-5 shadow-2xl">
        <div className="grid items-end gap-3 md:grid-cols-[2fr_1fr_1fr_auto]">
          <label className="text-sm font-semibold">
            Pickup location
            <input className={`${field} mt-1`} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, airport or hub" />
          </label>
          <label className="text-sm font-semibold">
            Pickup date
            <input type="date" className={`${field} mt-1`} min={today} value={pickupDate || ''} onChange={(e) => changePickup(e.target.value)} />
          </label>
          <label className="text-sm font-semibold">
            Drop-off date
            <input type="date" className={`${field} mt-1`} min={pickupDate || today} value={returnDate || ''} onChange={(e) => changeReturn(e.target.value)} />
          </label>
          <button type="submit" className="cursor-pointer rounded-lg bg-[#14213D] px-6 py-3 font-semibold text-white hover:bg-[#22345c]">
            Search cars
          </button>
        </div>
        {tripDays > 0 && (
          <p className="mt-3 text-sm text-slate-600">
            {tripDays} {tripDays === 1 ? 'day' : 'days'}
            {startPrice > 0 && <>, estimated base from <strong>{money(startPrice * tripDays)}</strong></>}
          </p>
        )}
      </form>

      {/* Fleet */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-5xl" style={display}>Featured vehicles</h2>
          <div className="flex flex-wrap gap-2" aria-label="Fleet categories">
            {TABS.map((t) => (
              <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}
                className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold ${tab === t ? 'bg-[#14213D] text-white' : 'bg-white hover:bg-slate-200'}`}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading && cars.length === 0 ? (
            [1, 2, 3].map((n) => <div key={n} className="h-72 animate-pulse rounded-2xl bg-white" />)
          ) : fleet.length === 0 ? (
            <div className="col-span-full rounded-2xl bg-white p-10 text-center">
              <p className="font-semibold">No cars match these filters.</p>
              <button type="button" onClick={() => { setTab('All'); setLocation('') }} className="mt-3 cursor-pointer font-semibold text-[#0B6B4F] underline">
                Reset filters
              </button>
            </div>
          ) : (
            fleet.map((car, i) => (
              <div key={car._id ?? i}>
                <CarCard car={car} />
                {tripDays > 0 && (
                  <p className="mt-2 flex justify-between rounded-lg bg-white px-4 py-2 text-sm">
                    <span>{tripDays}-day base estimate</span>
                    <strong>{money(Number(car.pricePerDay ?? car.price ?? 0) * tripDays)}</strong>
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Steps as a road */}
      <section className="bg-[#14213D] py-16 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-5xl" style={display}>Your trip in four steps</h2>
          <div aria-hidden="true" className="mt-8 border-t-4 border-dashed border-[#FFC928]" />
          <ol className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title}>
                <span className="text-6xl text-[#FFC928]" style={display}>{i + 1}</span>
                <h3 className="mt-2 text-xl font-semibold">{title}</h3>
                <p className="mt-1 text-slate-300">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Why us */}
      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-[1fr_2fr]">
        <h2 className="text-5xl" style={display}>Why ride with us</h2>
        <dl className="divide-y divide-slate-300">
          {PILLARS.map(([title, text]) => (
            <div key={title} className="grid gap-1 py-5 first:pt-0 sm:grid-cols-2">
              <dt className="text-xl font-semibold">{title}</dt>
              <dd className="text-slate-600">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Banner />
      <Testimonial />
      <Newsletter />
    </div>
  )
}

export default Home