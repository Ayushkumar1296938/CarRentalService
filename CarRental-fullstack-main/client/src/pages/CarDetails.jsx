import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { assets } from '../assets/assets'
import Loader from '../components/Loader'
import PriceBreakdownCard from '../components/PriceBreakdownCard'
import ReviewSection from '../components/ReviewSection'
import { useAppContext } from '../context/useAppContext'

const MS_PER_DAY = 1000 * 60 * 60 * 24
const display = { fontFamily: "'Barlow Condensed', sans-serif" }
const muted = 'text-[var(--text-muted)]'
const panel = 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6'
const control =
  'mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2.5 text-sm font-normal text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent)]'

function estimateFarePreview(car, pickupDate, returnDate) {
  if (!car || !pickupDate || !returnDate) return null
  const start = new Date(pickupDate)
  const end = new Date(returnDate)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return null

  const days = Math.max(1, Math.ceil((end - start) / MS_PER_DAY))
  const rate = Number(car.pricePerDay) || 0
  const rules = car.pricingRules || {}
  const weekend = Number(rules.weekendSurgeMultiplier ?? 1.2)
  // ?? keeps an owner's 0% discount as 0
  const weekly = Number(rules.weeklyDiscountPercent ?? 10)
  const monthly = Number(rules.monthlyDiscountPercent ?? 20)
  const deposit = Number(rules.securityDeposit) || 0

  let surge = 0
  for (let i = 0; i < days; i++) {
    const day = new Date(start.getTime() + i * MS_PER_DAY).getDay()
    if ((day === 0 || day === 6) && weekend > 1) surge += rate * (weekend - 1)
  }

  const subtotal = rate * days + surge
  const discountPercent = days >= 28 ? monthly : days >= 7 ? weekly : 0
  const discountAmount = Math.round((subtotal * discountPercent) / 100)
  const taxable = Math.max(0, subtotal - discountAmount)
  const taxAmount = Math.round(taxable * 0.18)

  return {
    days,
    baseFare: Math.round(rate * days),
    surgeAmount: Math.round(surge),
    discountPercent,
    discountAmount,
    taxAmount,
    depositAmount: Math.round(deposit),
    totalAmount: Math.round(taxable + taxAmount + deposit),
  }
}

const CarDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    cars, axios, fetchCars, pickupDate, setPickupDate, returnDate, setReturnDate,
    currency: contextCurrency,
  } = useAppContext()

  const [car, setCar] = useState(null)
  const [pickupLocation, setPickupLocation] = useState('')
  const [dropLocation, setDropLocation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const currency = import.meta.env.VITE_CURRENCY || contextCurrency || '₹'
  // Local date, not UTC
  const today = useMemo(() => {
    const d = new Date()
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    return d.toISOString().split('T')[0]
  }, [])
  const fare = useMemo(
    () => estimateFarePreview(car, pickupDate, returnDate),
    [car, pickupDate, returnDate]
  )

  useEffect(() => {
    const found = cars.find((item) => item._id === id)
    setCar(found || null)
    if (found?.location) {
      setPickupLocation((prev) => prev || found.location)
      setDropLocation((prev) => prev || found.location)
    }
  }, [cars, id])

  const changePickup = (e) => {
    const next = e.target.value
    setPickupDate(next)
    if (returnDate && next && returnDate <= next) setReturnDate('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submittingRef.current || submitting) return
    if (!pickupDate || !returnDate || returnDate <= pickupDate) {
      toast.error('Please select a valid return date after pickup date', { id: 'booking-date-error' })
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    try {
      const { data } = await axios.post('/api/bookings/create', {
        car: id,
        pickupDate,
        returnDate,
        pickupLocation: pickupLocation || car?.location || '',
        dropLocation: dropLocation || car?.location || '',
      })
      if (data?.success) {
        toast.dismiss('booking-conflict-error')
        toast.success(data.message || 'Booking confirmed', { id: 'booking-success' })
        navigate('/my-bookings')
      } else {
        toast.error(data?.message || 'Could not complete booking', { id: 'booking-conflict-error' })
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message, { id: 'booking-conflict-error' })
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  if (!car) return <Loader />

  const features = Array.isArray(car.features) ? car.features : []
  const tags = Array.isArray(car.idealFor) ? car.idealFor : []
  const specs = [
    [assets.users_icon, 'Seats', car.seating_capacity],
    [assets.fuel_icon, 'Fuel', car.fuel_type],
    [assets.car_icon, 'Transmission', car.transmission],
    [assets.location_icon, 'Location', car.location],
  ]

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-8 text-[var(--text-primary)] sm:px-6 lg:px-10" style={{ fontFamily: "'Barlow', sans-serif" }}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Condensed:wght@700&display=swap"
      />
      <div className="mx-auto max-w-6xl">
        <button type="button" onClick={() => navigate(-1)} className={`mb-5 cursor-pointer text-sm font-semibold hover:underline ${muted}`}>
          Back to all cars
        </button>

        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-5xl sm:text-7xl" style={display}>{car.brand} {car.model}</h1>
            <p className={muted}>{[car.category, car.year].filter(Boolean).join(', ')}</p>
          </div>
          {Number(car.averageRating) > 0 && (
            <p className="font-semibold">
              ★ {Number(car.averageRating).toFixed(1)}{' '}
              <span className={muted}>({car.totalReviews || 0} reviews)</span>
            </p>
          )}
        </div>

        <div className="grid items-start gap-7 lg:grid-cols-[1fr_22rem]">
          <div className="min-w-0 space-y-6">
            <img src={car.image} alt={`${car.brand} ${car.model}`} className="aspect-[16/10] w-full rounded-2xl object-cover" />

            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-[var(--border-subtle)] sm:grid-cols-4">
              {specs.map(([icon, label, value]) => (
                <div key={label} className="bg-[var(--bg-surface)] p-4">
                  <img src={icon} alt="" className="mb-2 h-5 w-5" />
                  <dt className={`text-xs ${muted}`}>{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>

            <div className={panel}>
              <h2 className="text-3xl" style={display}>About this car</h2>
              <p className="mt-2 leading-relaxed text-[var(--text-secondary)]">{car.description}</p>
              {tags.length > 0 && (
                <p className="mt-3 text-sm font-semibold text-[var(--accent)]">Good for {tags.join(', ')}</p>
              )}
              {features.length > 0 && (
                <ul className="mt-5 grid gap-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2">
                  {features.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm">
                      <img src={assets.check_icon} alt="" className="h-4 w-4" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className={panel}>
              <ReviewSection carId={car._id} onReviewSubmitted={() => fetchCars?.()} />
            </div>
          </div>

          {/* Booking card */}
          <form onSubmit={handleSubmit} className={`${panel} space-y-4 border-t-8 border-t-[#FFC928] lg:sticky lg:top-24`}>
            <p>
              <span className="text-5xl" style={display}>
                {currency}{Number(car.pricePerDay || 0).toLocaleString('en-IN')}
              </span>
              <span className={muted}> per day</span>
            </p>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-semibold">
                Pickup date
                <input type="date" required className={control} min={today} value={pickupDate || ''} onChange={changePickup} />
              </label>
              <label className="text-sm font-semibold">
                Return date
                <input type="date" required className={control} min={pickupDate > today ? pickupDate : today} value={returnDate || ''} onChange={(e) => setReturnDate(e.target.value)} />
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Pickup point
              <input className={control} value={pickupLocation} placeholder={car.location} onChange={(e) => setPickupLocation(e.target.value)} />
            </label>
            <label className="block text-sm font-semibold">
              Drop point
              <input className={control} value={dropLocation} placeholder={car.location} onChange={(e) => setDropLocation(e.target.value)} />
            </label>

            {fare && (
              <PriceBreakdownCard breakdown={fare} dailyRate={car.pricePerDay} days={fare.days} pickupDate={pickupDate} returnDate={returnDate} />
            )}

            <button type="submit" disabled={submitting} className="w-full cursor-pointer rounded-lg bg-[var(--accent)] py-3.5 font-semibold text-white hover:bg-[var(--color-brand-hover)] disabled:opacity-60">
              {submitting ? 'Booking…' : 'Book now'}
            </button>
            <p className={`text-center text-xs ${muted}`}>No credit card required to reserve. Free inspection handover.</p>
          </form>
        </div>
      </div>
    </div>
  )
}

export default CarDetails