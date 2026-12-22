import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Title from '../../components/owner/Title'
import { useAppContext } from '../../context/useAppContext'

const display = { fontFamily: "'Barlow Condensed', sans-serif" }
const STATUSES = ['pending', 'confirmed', 'active', 'completed', 'cancelled']
const OPEN = ['pending', 'confirmed', 'active']
const STYLES = {
  pending: 'bg-amber-100 text-amber-800 border-amber-300',
  confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  active: 'bg-blue-100 text-blue-800 border-blue-300',
  completed: 'bg-slate-100 text-slate-700 border-slate-300',
  cancelled: 'bg-red-100 text-red-700 border-red-300',
}
const dateOf = (value) => String(value || '').split('T')[0]

const ManageBookings = () => {
  const { currency, axios, isOwner } = useAppContext()
  const [bookings, setBookings] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  const fetchOwnerBookings = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/bookings/owner')
      if (data.success) setBookings(data.bookings || [])
      else toast.error(data.message)
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setLoading(false)
    }
  }, [axios])

  useEffect(() => {
    if (isOwner) fetchOwnerBookings()
  }, [isOwner, fetchOwnerBookings])

  const changeStatus = async (bookingId, status) => {
    if (busyId) return
    if (status === 'cancelled' && !window.confirm('Cancel this booking?')) return
    setBusyId(bookingId)
    try {
      const { data } = await axios.post('/api/bookings/change-status', { bookingId, status })
      if (data.success) {
        toast.success(data.message)
        await fetchOwnerBookings()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setBusyId(null)
    }
  }

  const countOf = (s) => (s === 'all' ? bookings.length : bookings.filter((b) => b.status === s).length)
  const visible = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter)
  const money = (v) => `${currency}${Number(v || 0).toLocaleString('en-IN')}`

  return (
    <div className="w-full px-4 pb-12 pt-10 text-[#14213D] md:px-10" style={{ fontFamily: "'Barlow', sans-serif" }}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Condensed:wght@700&display=swap"
      />
      <Title
        title="Manage Bookings"
        subTitle="Track all customer bookings, approve or cancel requests, and manage booking statuses."
      />

      <div className="mt-6 flex flex-wrap gap-2" aria-label="Filter by status">
        {['all', ...STATUSES].map((s) => (
          <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}
            className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold capitalize ${filter === s ? 'bg-[#14213D] text-white' : 'border border-borderColor bg-white'}`}>
            {s} {countOf(s)}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-gray-500">Loading bookings…</p>
      ) : visible.length === 0 ? (
        <p className="mt-6 max-w-5xl rounded-2xl border border-dashed border-borderColor bg-white p-10 text-center text-sm text-gray-500">
          {filter === 'all' ? 'No bookings to show.' : `No ${filter} bookings.`}
        </p>
      ) : (
        <ul className="mt-5 max-w-5xl space-y-3">
          {visible.map((booking, i) => {
            const car = booking.car || {}
            const renter = booking.user || {}
            const style = STYLES[booking.status] || STYLES.pending
            return (
              <li key={booking._id || i} className="flex flex-col gap-4 rounded-2xl border border-borderColor bg-white p-4 md:flex-row md:items-center">
                {car.image ? (
                  <img src={car.image} alt="" className="h-40 w-full rounded-xl object-cover md:h-20 md:w-28" />
                ) : (
                  <div className="flex h-20 w-28 items-center justify-center rounded-xl bg-gray-100 text-xs text-gray-400">No photo</div>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="text-2xl" style={display}>{car.brand || 'Vehicle'} {car.model}</h2>
                  <p className="text-sm font-medium">{dateOf(booking.pickupDate)} to {dateOf(booking.returnDate)}</p>
                  {renter.name && (
                    <p className="text-sm text-gray-500">
                      {renter.name}{renter.kycStatus && `, KYC ${renter.kycStatus}`}
                    </p>
                  )}
                </div>
                <div className="md:text-right">
                  <p className="text-xl font-semibold">{money(booking.price)}</p>
                  <p className="text-xs capitalize text-gray-500">Payment: {booking.paymentStatus || 'offline'}</p>
                  {booking.refundAmount > 0 && <p className="text-xs text-red-600">Refund: {money(booking.refundAmount)}</p>}
                </div>
                <div className="md:w-36 md:text-right">
                  {OPEN.includes(booking.status) ? (
                    <select aria-label="Booking status" value={booking.status} disabled={busyId !== null}
                      onChange={(e) => changeStatus(booking._id, e.target.value)}
                      className={`w-full cursor-pointer rounded-full border px-3 py-2 text-sm font-semibold capitalize disabled:opacity-50 ${style}`}>
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  ) : (
                    <span className={`inline-block rounded-full px-4 py-2 text-sm font-semibold capitalize ${style}`}>{booking.status}</span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default ManageBookings