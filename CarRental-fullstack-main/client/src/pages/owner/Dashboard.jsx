import React, { useCallback, useEffect, useState } from 'react'
import { assets } from '../../assets/assets'
import Title from '../../components/owner/Title'
import { useAppContext } from '../../context/useAppContext'
import toast from 'react-hot-toast'

const display = { fontFamily: "'Barlow Condensed', sans-serif" }
const panel = 'rounded-2xl border border-borderColor bg-white p-6'
const statusStyle = {
  confirmed: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800',
  cancelled: 'bg-red-100 text-red-800',
}

const Dashboard = () => {
  const { axios, isOwner, currency } = useAppContext()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchDashboardData = useCallback(async () => {
    setLoading(true)
    try {
      const { data: res } = await axios.get('/api/owner/dashboard')
      if (res.success) setData(res.dashboardData)
      else toast.error(res.message)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }, [axios])

  useEffect(() => {
    if (isOwner) fetchDashboardData()
  }, [isOwner, fetchDashboardData])

  const show = (v) => (data ? (v ?? 0) : '—')
  const money = (v) => `${currency}${Number(v || 0).toLocaleString('en-IN')}`
  const bookings = Array.isArray(data?.recentBookings) ? data.recentBookings : []
  const utilization = Math.min(100, Math.max(0, Number(data?.fleetUtilization) || 0))
  const rating = Number(data?.averageRating) || 0

  const cards = [
    { title: 'Total cars', value: data?.totalCars, icon: assets.carIconColored },
    { title: 'Total bookings', value: data?.totalBookings, icon: assets.listIconColored },
    { title: 'Pending', value: data?.pendingBookings, icon: assets.cautionIconColored },
    { title: 'Confirmed', value: data?.completedBookings, icon: assets.listIconColored },
  ]

  return (
    <div className="flex-1 px-4 py-10 md:px-10 text-[#14213D]" style={{ fontFamily: "'Barlow', sans-serif" }}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Condensed:wght@700&display=swap"
      />
      <Title
        title="Admin Dashboard"
        subTitle="Monitor overall platform performance including total cars, bookings, revenue, and recent activities"
      />

      <div className="my-8 grid max-w-6xl gap-5 lg:grid-cols-3">
        <div className="flex flex-col justify-between gap-6 rounded-2xl bg-[#0B6B4F] p-6 text-white">
          <div>
            <h2 className="font-medium text-emerald-100">Revenue this month</h2>
            <p className="mt-2 break-words text-6xl" style={display}>
              {data ? money(data.monthlyRevenue) : '—'}
            </p>
          </div>
          <div>
            <div className="flex justify-between text-sm">
              <span>Fleet utilization</span>
              <strong>{data ? `${utilization}%` : '—'}</strong>
            </div>
            <div className="mt-2 h-2 rounded-full bg-white/20">
              <div className="h-full rounded-full bg-[#FFC928]" style={{ width: `${utilization}%` }} />
            </div>
            <p className="mt-4 text-sm">
              Average rating <strong>{rating > 0 ? `★ ${rating.toFixed(1)}` : 'not rated yet'}</strong>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-5 lg:col-span-2">
          {cards.map((card) => (
            <div key={card.title} className={panel}>
              <img src={card.icon} alt="" className="h-5 w-5" />
              <p className="mt-4 text-5xl" style={display}>{show(card.value)}</p>
              <h2 className="text-sm text-gray-500">{card.title}</h2>
            </div>
          ))}
        </div>
      </div>

      <div className={`${panel} max-w-6xl`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-3xl" style={display}>Recent bookings</h2>
          <button type="button" onClick={fetchDashboardData} disabled={loading || !isOwner}
            className="cursor-pointer rounded-full border border-borderColor px-4 py-1.5 text-sm font-semibold disabled:opacity-50">
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>

        {bookings.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            {loading ? 'Loading bookings…' : data ? 'No recent bookings yet.' : 'Bookings could not be loaded. Press Refresh.'}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-borderColor">
            {bookings.map((booking, i) => (
              <li key={booking._id || i} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-semibold">
                    {[booking.car?.brand, booking.car?.model].filter(Boolean).join(' ') || 'Vehicle'}
                  </p>
                  <p className="text-sm text-gray-500">{String(booking.createdAt || '').split('T')[0]}</p>
                </div>
                <div className="flex items-center gap-4">
                  <strong>{money(booking.price)}</strong>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle[booking.status] || 'bg-gray-100 text-gray-700'}`}>
                    {booking.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default Dashboard