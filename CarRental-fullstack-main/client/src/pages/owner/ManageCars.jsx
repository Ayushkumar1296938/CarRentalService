import React, { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { assets } from '../../assets/assets'
import Title from '../../components/owner/Title'
import { useAppContext } from '../../context/useAppContext'

const display = { fontFamily: "'Barlow Condensed', sans-serif" }
const control = 'mt-1.5 w-full rounded-lg border border-borderColor bg-white px-3 py-2.5 text-sm font-normal'
const iconButton = 'cursor-pointer rounded-full border border-borderColor p-2 hover:bg-gray-50 disabled:opacity-50'
const errorText = (error) => error.response?.data?.message || error.message

const statusOf = (car) => {
  if (car.maintenanceStatus === 'under_maintenance') return ['Maintenance', 'bg-amber-100 text-amber-800']
  if (car.isAvaliable) return ['Available', 'bg-emerald-100 text-emerald-800']
  return ['Unavailable', 'bg-red-100 text-red-700']
}

const ManageCars = () => {
  const { isOwner, axios, currency, fetchCars } = useAppContext()

  const [cars, setCars] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null) // { car, weekend, weekly, status }
  const [busy, setBusy] = useState(null)
  const lock = useRef(false)

  const fetchOwnerCars = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/owner/cars')
      if (data.success) setCars(data.cars || [])
      else toast.error(data.message || 'Could not load cars', { id: 'fetch-owner-cars' })
    } catch (error) {
      toast.error(errorText(error), { id: 'fetch-owner-cars' })
    } finally {
      setLoading(false)
    }
  }, [axios])

  useEffect(() => {
    if (isOwner) fetchOwnerCars()
  }, [isOwner, fetchOwnerCars])

  // One action at a time for toggle, delete and save
  const runAction = async (carId, url, body, fallback) => {
    if (lock.current) return
    lock.current = true
    setBusy(carId)
    const id = 'owner-car-action'
    try {
      const { data } = await axios.post(url, body)
      if (data.success) {
        toast.success(data.message || fallback, { id })
        setEditing((prev) => (prev?.car._id === carId ? null : prev))
        await Promise.all([fetchOwnerCars(), fetchCars?.()])
      } else {
        toast.error(data.message || 'Something went wrong', { id })
      }
    } catch (error) {
      toast.error(errorText(error), { id })
    } finally {
      lock.current = false
      setBusy(null)
    }
  }

  const toggle = (carId) => runAction(carId, '/api/owner/toggle-car', { carId }, 'Availability updated')

  const remove = (carId) => {
    if (lock.current || !window.confirm('Are you sure you want to delete this car?')) return
    runAction(carId, '/api/owner/delete-car', { carId }, 'Car removed')
  }

  const openEditor = (car) =>
    setEditing({
      car,
      weekend: car.pricingRules?.weekendSurgeMultiplier ?? 1.2,
      weekly: car.pricingRules?.weeklyDiscountPercent ?? 10,
      status: car.maintenanceStatus || 'active',
    })

  const save = (e) => {
    e.preventDefault()
    const { car, weekend, weekly, status } = editing
    runAction(
      car._id,
      '/api/owner/smart-settings',
      {
        carId: car._id,
        maintenanceStatus: status,
        pricingRules: {
          ...car.pricingRules, // keeps monthly discount and deposit
          weekendSurgeMultiplier: Number(weekend),
          weeklyDiscountPercent: Number(weekly),
        },
      },
      'Settings updated'
    )
  }

  const bind = (key) => ({
    className: control,
    value: editing[key],
    onChange: (e) => setEditing((prev) => ({ ...prev, [key]: e.target.value })),
  })

  return (
    <div className="w-full px-4 pb-12 pt-10 text-[#14213D] md:px-10" style={{ fontFamily: "'Barlow', sans-serif" }}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Condensed:wght@700&display=swap"
      />
      <Title
        title="Manage Cars"
        subTitle="View all listed cars, update smart pricing or maintenance status, or remove them from the booking platform."
      />

      {loading ? (
        <p className="mt-6 text-sm text-gray-500">Loading cars…</p>
      ) : cars.length === 0 ? (
        <p className="mt-6 max-w-6xl rounded-2xl border border-dashed border-borderColor bg-white p-10 text-center text-sm text-gray-500">
          No cars to show. Use Add Car to list one.
        </p>
      ) : (
        <ul className="mt-6 grid max-w-6xl gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {cars.map((car, i) => {
            const [label, style] = statusOf(car)
            const disabled = busy !== null
            return (
              <li key={car._id || i} className="overflow-hidden rounded-2xl border border-borderColor bg-white">
                <div className="relative">
                  <img src={car.image} alt={`${car.brand} ${car.model}`} className="aspect-[16/10] w-full object-cover" />
                  <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${style}`}>{label}</span>
                </div>
                <div className="p-4">
                  <h2 className="text-3xl" style={display}>{car.brand} {car.model}</h2>
                  <p className="text-sm text-gray-500">
                    {[car.category, car.transmission, car.seating_capacity && `${car.seating_capacity} seats`].filter(Boolean).join(', ')}
                  </p>
                  <p className="mt-3 text-xl font-semibold text-[#0B6B4F]">{currency}{car.pricePerDay}/day</p>
                  <p className="text-xs text-gray-500">
                    Weekend {car.pricingRules?.weekendSurgeMultiplier ?? 1.2}x, weekly discount {car.pricingRules?.weeklyDiscountPercent ?? 10}%
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <button type="button" disabled={disabled} onClick={() => openEditor(car)}
                      className="mr-auto cursor-pointer rounded-lg bg-[#14213D] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                      Edit pricing
                    </button>
                    <button type="button" disabled={disabled} onClick={() => toggle(car._id)} className={iconButton} aria-label="Toggle availability" title="Toggle availability">
                      <img src={car.isAvaliable ? assets.eye_close_icon : assets.eye_icon} alt="" />
                    </button>
                    <button type="button" disabled={disabled} onClick={() => remove(car._id)} className={iconButton} aria-label="Delete car" title="Delete car">
                      <img src={assets.delete_icon} alt="" />
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* Editor drawer */}
      {editing && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <form onSubmit={save} role="dialog" aria-modal="true" aria-label="Smart settings" className="h-full w-full max-w-sm space-y-4 overflow-y-auto bg-white p-6">
            <h3 className="text-3xl" style={display}>{editing.car.brand} {editing.car.model}</h3>
            <label className="block text-sm font-semibold">
              Weekend price multiplier
              <input type="number" step="0.05" min="1" max="5" required autoFocus {...bind('weekend')} />
            </label>
            <label className="block text-sm font-semibold">
              Weekly discount (%)
              <input type="number" min="0" max="80" required {...bind('weekly')} />
            </label>
            <label className="block text-sm font-semibold">
              Fleet status
              <select {...bind('status')}>
                <option value="active">Active</option>
                <option value="under_maintenance">Under Maintenance</option>
              </select>
            </label>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={busy !== null} className="flex-1 cursor-pointer rounded-lg bg-[#FFC928] py-3 font-semibold disabled:opacity-60">
                {busy !== null ? 'Saving…' : 'Save settings'}
              </button>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer rounded-lg border border-borderColor px-5 font-semibold">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default ManageCars