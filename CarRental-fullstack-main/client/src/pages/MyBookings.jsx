import React, { useCallback, useEffect, useState } from 'react'
import { assets } from '../assets/assets'
import Title from '../components/Title'
import { useAppContext } from '../context/useAppContext'
import generateBookingInvoice from '../utils/invoiceGenerator'
import toast from 'react-hot-toast'

const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'confirmed':
    case 'completed':
      return 'bg-green-400/15 text-green-600'
    case 'active':
      return 'bg-blue-400/15 text-blue-600'
    case 'cancelled':
      return 'bg-red-400/15 text-red-600'
    default:
      return 'bg-amber-400/15 text-amber-700'
  }
}

const MyBookings = () => {
  const { axios, user, currency, cancelUserBooking } = useAppContext()

  const [bookings, setBookings] = useState([])
  const [cancellingId, setCancellingId] = useState(null)

  const fetchMyBookings = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/bookings/user')
      if (data.success) {
        setBookings(data.bookings || [])
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    }
  }, [axios])

  const handleCancelBooking = useCallback(
    async (bookingId) => {
      if (!bookingId || cancellingId) return
      try {
        setCancellingId(bookingId)
        const res = await cancelUserBooking(bookingId, 'Cancelled by user')
        if (res?.success) {
          if (res.refund?.reason) {
            toast(res.refund.reason)
          }
          await fetchMyBookings()
        }
      } finally {
        setCancellingId(null)
      }
    },
    [cancellingId, cancelUserBooking, fetchMyBookings]
  )

  const handleDownloadInvoice = (booking) => {
    const opened = generateBookingInvoice(
      {
        ...booking,
        user: booking.user || user,
      },
      currency
    )
    if (!opened) {
      toast.error('Please allow pop-ups to view or download the invoice')
    }
  }

  useEffect(() => {
    if (user) {
      fetchMyBookings()
    }
  }, [user, fetchMyBookings])

  return (
    <div className="px-6 md:px-16 lg:px-24 xl:px-32 2xl:px-48 mt-16 pb-16 text-sm max-w-7xl">
      <Title
        title="My Bookings"
        subTitle="View and manage your all car bookings"
        align="left"
      />

      <div>
        {bookings.map((booking, index) => {
          const carInfo = booking.car || {}
          const pickupStr = booking.pickupDate
            ? String(booking.pickupDate).split('T')[0]
            : ''
          const returnStr = booking.returnDate
            ? String(booking.returnDate).split('T')[0]
            : ''
          const createdStr = booking.createdAt
            ? String(booking.createdAt).split('T')[0]
            : ''
          const canCancel =
            booking.status === 'pending' || booking.status === 'confirmed'

          return (
            <div
              key={booking._id}
              className="grid grid-cols-1 md:grid-cols-4 gap-6 p-6 border border-borderColor rounded-lg mt-5 first:mt-12 bg-white"
            >
              {/* Car Image + Info */}
              <div className="md:col-span-1">
                <div className="rounded-md overflow-hidden mb-3 bg-light">
                  {carInfo.image ? (
                    <img
                      src={carInfo.image}
                      alt={`${carInfo.brand || ''} ${carInfo.model || ''}`}
                      className="w-full h-auto aspect-video object-cover"
                    />
                  ) : (
                    <div className="w-full aspect-video flex items-center justify-center text-xs text-gray-400">
                      Vehicle Unavailable
                    </div>
                  )}
                </div>
                <p className="text-lg font-medium mt-2">
                  {carInfo.brand || 'Vehicle'} {carInfo.model || ''}
                </p>

                <p className="text-gray-500">
                  {carInfo.year ? `${carInfo.year} • ` : ''}
                  {carInfo.category || 'Standard'} •{' '}
                  {booking.pickupLocation || carInfo.location || 'N/A'}
                </p>
              </div>

              {/* Booking Info */}
              <div className="md:col-span-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="px-3 py-1.5 bg-light rounded">
                    Booking #{index + 1}
                  </p>
                  <p
                    className={`px-3 py-1 text-xs rounded-full capitalize ${getStatusBadgeClass(
                      booking.status
                    )}`}
                  >
                    {booking.status}
                  </p>
                  {booking.refundAmount > 0 && (
                    <span className="px-2.5 py-1 text-xs rounded-full bg-emerald-400/15 text-emerald-700">
                      Refund: {currency}
                      {booking.refundAmount}
                    </span>
                  )}
                </div>

                <div className="flex items-start gap-2 mt-3">
                  <img
                    src={assets.calendar_icon_colored}
                    alt=""
                    className="w-4 h-4 mt-1"
                  />
                  <div>
                    <p className="text-gray-500">Rental Period</p>
                    <p>
                      {pickupStr} To {returnStr}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 mt-3">
                  <img
                    src={assets.location_icon_colored}
                    alt=""
                    className="w-4 h-4 mt-1"
                  />
                  <div>
                    <p className="text-gray-500">Pick-up Location</p>
                    <p>{booking.pickupLocation || carInfo.location || 'N/A'}</p>
                  </div>
                </div>

                {booking.priceBreakdown && (
                  <p className="text-xs text-gray-500 mt-3">
                    {booking.priceBreakdown.days} day(s) • Base:{' '}
                    {currency}
                    {booking.priceBreakdown.baseAmount} • GST:{' '}
                    {currency}
                    {booking.priceBreakdown.taxAmount}
                    {booking.priceBreakdown.discountAmount > 0
                      ? ` • Saved ${currency}${booking.priceBreakdown.discountAmount}`
                      : ''}
                  </p>
                )}
              </div>

              {/* Price & Actions */}
              <div className="md:col-span-1 flex flex-col justify-between items-end gap-4">
                <div className="text-sm text-gray-500 text-right">
                  <p>Total Price</p>
                  <h1 className="text-2xl font-semibold text-primary">
                    {currency}
                    {booking.price}
                  </h1>
                  <p>Booked on {createdStr}</p>
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadInvoice(booking)}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Invoice
                  </button>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking._id}
                      onClick={() => handleCancelBooking(booking._id)}
                      className="px-4 py-2 text-xs font-medium rounded-lg border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50 transition cursor-pointer"
                    >
                      {cancellingId === booking._id
                        ? 'Cancelling...'
                        : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default MyBookings