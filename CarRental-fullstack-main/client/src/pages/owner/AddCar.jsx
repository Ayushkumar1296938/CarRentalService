import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useAppContext } from '../../context/useAppContext'

const IDEAL_FOR_TAGS = ['City', 'Highway', 'Family', 'Luxury', 'Weekend', 'Business']
const CATEGORIES = ['SUV', 'Sedan', 'Hatchback', 'Luxury', 'Convertible', 'Van', 'EV']
const TRANSMISSIONS = ['Automatic', 'Manual', 'Semi-Automatic']
const FUEL_TYPES = ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG', 'Gas']

const display = { fontFamily: "'Barlow Condensed', sans-serif" }
const control =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 focus:outline-2 focus:outline-[#0B6B4F]'

const Field = ({ label, options, className = '', ...props }) => (
  <label className={`block text-sm font-semibold ${className}`}>
    {label}
    {options ? (
      <select className={control} {...props}>
        <option value="">Select</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    ) : props.rows ? (
      <textarea className={control} {...props} />
    ) : (
      <input className={control} {...props} />
    )}
  </label>
)

const Section = ({ title, children }) => (
  <fieldset className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
    <h2 className="mb-4 text-2xl" style={display}>{title}</h2>
    <div className="grid gap-4 sm:grid-cols-2">{children}</div>
  </fieldset>
)

// Keeps a typed 0; uses the default only when the box is empty
const numberOr = (value, fallback) => (value === '' ? fallback : Number(value))

const AddCar = () => {
  const { axios, fetchCars, navigate, currency = '₹' } = useAppContext()

  const [form, setForm] = useState({
    brand: '', model: '', year: 2026, pricePerDay: '', category: '', transmission: '',
    fuelType: '', seats: 4, location: '', surge: 1.2, weekly: 10, monthly: 20,
    deposit: 2000, features: '360 Camera, Bluetooth, GPS', description: '',
  })
  const [idealFor, setIdealFor] = useState(['City', 'Weekend'])
  const [imageFile, setImageFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const bind = (key) => ({
    value: form[key],
    onChange: (e) => setForm((prev) => ({ ...prev, [key]: e.target.value })),
  })

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const handleImage = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Please select a valid image file')
    setImageFile(file)
    setPreview(URL.createObjectURL(file))
  }

  const toggleTag = (tag) =>
    setIdealFor((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    if (!form.brand.trim() || !form.model.trim()) return toast.error('Please enter both Brand and Model')
    if (Number(form.pricePerDay) <= 0) return toast.error('Please enter a valid daily price')
    if (!form.category || !form.transmission || !form.fuelType)
      return toast.error('Please select category, transmission, and fuel type')
    if (!form.location.trim()) return toast.error('Please enter car location')
    if (!form.description.trim()) return toast.error('Please enter a car description')

    setSubmitting(true)
    try {
      const payload = {
        brand: form.brand.trim(),
        model: form.model.trim(),
        year: Number(form.year),
        pricePerDay: Number(form.pricePerDay),
        category: form.category,
        transmission: form.transmission,
        fuel_type: form.fuelType,
        fuelType: form.fuelType,
        seating_capacity: Number(form.seats),
        seats: Number(form.seats),
        location: form.location.trim(),
        description: form.description.trim(),
        features: form.features.split(',').map((f) => f.trim()).filter(Boolean),
        idealFor,
        pricingRules: {
          weekendSurgeMultiplier: numberOr(form.surge, 1.2),
          weeklyDiscountPercent: numberOr(form.weekly, 10),
          monthlyDiscountPercent: numberOr(form.monthly, 20),
          securityDeposit: numberOr(form.deposit, 2000),
        },
      }

      const body = new FormData()
      if (imageFile) body.append('image', imageFile)
      Object.entries(payload).forEach(([key, value]) =>
        body.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value))
      )
      body.append('carData', JSON.stringify(payload))

      const { data } = await axios.post('/api/owner/add-car', body, {
        transformRequest: [
          (requestBody, headers) => {
            if (requestBody instanceof FormData && headers) {
              delete headers['Content-Type']
              delete headers['content-type']
            }
            return requestBody
          },
        ],
      })

      if (data?.success) {
        toast.success(data.message || 'Car listed successfully')
        await fetchCars?.()
        navigate('/owner/manage-cars')
      } else {
        toast.error(data?.message || 'Could not list car')
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex-1 px-4 py-10 md:px-10 text-[#14213D]" style={{ fontFamily: "'Barlow', sans-serif" }}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Condensed:wght@700&display=swap"
      />
      <h1 className="text-5xl" style={display}>List a new car</h1>
      <p className="mt-1 text-sm text-slate-500">Add the car's details, price and trip tags.</p>

      <form onSubmit={handleSubmit} className="mt-7 grid max-w-6xl items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-5">
          <Section title="Car details">
            <Field label="Brand" placeholder="e.g. Maruti, Hyundai, BMW" required {...bind('brand')} />
            <Field label="Model" placeholder="e.g. Creta, City, X5" required {...bind('model')} />
            <Field label="Year" type="number" min="1990" max="2030" required {...bind('year')} />
            <Field label="Category" options={CATEGORIES} required {...bind('category')} />
            <Field label="Transmission" options={TRANSMISSIONS} required {...bind('transmission')} />
            <Field label="Fuel type" options={FUEL_TYPES} required {...bind('fuelType')} />
            <Field label="Seats" type="number" min="1" max="20" required {...bind('seats')} />
            <Field label="Location" placeholder="e.g. Patna, Noida, Kochi" required {...bind('location')} />
          </Section>

          <Section title="Price and deposit">
            <Field label={`Daily price (${currency})`} type="number" min="1" placeholder="1500" required {...bind('pricePerDay')} />
            <Field label={`Security deposit (${currency})`} type="number" min="0" {...bind('deposit')} />
            <Field label="Weekend price multiplier" type="number" step="0.1" min="1" max="5" {...bind('surge')} />
            <Field label="Weekly discount (%)" type="number" min="0" max="80" {...bind('weekly')} />
            <Field label="Monthly discount (%)" type="number" min="0" max="80" {...bind('monthly')} />
          </Section>

          <Section title="Features and description">
            <Field label="Features, separated by commas" className="sm:col-span-2" {...bind('features')} />
            <div className="sm:col-span-2">
              <p className="mb-2 text-sm font-semibold">Ideal for</p>
              <div className="flex flex-wrap gap-2">
                {IDEAL_FOR_TAGS.map((tag) => (
                  <button key={tag} type="button" aria-pressed={idealFor.includes(tag)} onClick={() => toggleTag(tag)}
                    className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold ${idealFor.includes(tag) ? 'bg-[#14213D] text-white' : 'border border-slate-300 hover:bg-slate-50'}`}>
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <Field label="Description" rows={4} className="sm:col-span-2" required placeholder="Condition, comfort and anything a renter should know" {...bind('description')} />
          </Section>
        </div>

        {/* Live listing preview */}
        <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:sticky lg:top-6">
          <label className="flex aspect-[4/3] cursor-pointer items-center justify-center bg-slate-100 text-sm font-semibold text-slate-600 focus-within:outline-2 focus-within:outline-[#0B6B4F]">
            {preview ? <img src={preview} alt="Car preview" className="h-full w-full object-cover" /> : 'Upload car photo'}
            <input type="file" accept="image/*" onChange={handleImage} className="sr-only" />
          </label>
          <div className="p-5">
            <p className="text-3xl" style={display}>
              {`${form.brand} ${form.model}`.trim() || 'Your car name'}
            </p>
            <p className="text-sm text-slate-500">
              {form.location || 'Location'}, {form.seats || 0} seats
            </p>
            <p className="mt-3 text-xl font-semibold text-[#0B6B4F]">
              {currency}{Number(form.pricePerDay || 0).toLocaleString('en-IN')}/day
            </p>
            <button type="submit" disabled={submitting} className="mt-4 w-full cursor-pointer rounded-lg bg-[#FFC928] py-3 font-semibold hover:bg-[#ffd759] disabled:opacity-60">
              {submitting ? 'Listing car…' : 'List your car'}
            </button>
          </div>
        </aside>
      </form>
    </div>
  )
}

export default AddCar