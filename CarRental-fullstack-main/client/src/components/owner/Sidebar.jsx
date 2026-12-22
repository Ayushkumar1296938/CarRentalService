import React, { useState } from 'react'
import { assets, ownerMenuLinks } from '../../assets/assets'
import { NavLink, useLocation } from 'react-router-dom'
import { useAppContext } from '../../context/useAppContext'
import toast from 'react-hot-toast'

const Sidebar = () => {
  const { user, axios, fetchUser } = useAppContext()
  const location = useLocation()
  const [image, setImage] = useState(null)
  const [uploading, setUploading] = useState(false)

  const updateImage = async () => {
    if (!image || uploading) return
    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('image', image)

      const { data } = await axios.post('/api/owner/update-image', formData)

      if (data.success) {
        await fetchUser()
        toast.success(data.message)
        setImage(null)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="relative min-h-screen md:flex flex-col items-center pt-8 max-w-13 md:max-w-60 w-full border-r border-borderColor text-sm bg-white">
      <div className="group relative">
        <label htmlFor="image">
          <img
            src={
              image
                ? URL.createObjectURL(image)
                : user?.image ||
                  'https://images.unsplash.com/photo-1633332755192-727a05c4013d?q=80&w=300'
            }
            alt={user?.name || 'Owner profile'}
            className="h-9 md:h-14 w-9 md:w-14 rounded-full mx-auto object-cover border border-borderColor"
          />
          <input
            type="file"
            id="image"
            accept="image/*"
            hidden
            onChange={(e) => setImage(e.target.files?.[0] || null)}
          />

          <div className="absolute hidden top-0 right-0 left-0 bottom-0 bg-black/20 rounded-full group-hover:flex items-center justify-center cursor-pointer">
            <img src={assets.edit_icon} alt="Edit avatar" />
          </div>
        </label>
      </div>

      {image && (
        <button
          type="button"
          disabled={uploading}
          onClick={updateImage}
          className="mt-2 flex items-center px-2.5 py-1 gap-1 rounded bg-primary/10 text-primary text-xs font-medium cursor-pointer disabled:opacity-60"
        >
          {uploading ? 'Saving...' : 'Save'}
          <img src={assets.check_icon} width={13} alt="" />
        </button>
      )}

      <p className="mt-2 text-base font-medium text-gray-800 max-md:hidden">
        {user?.name}
      </p>

      {user?.kycStatus && (
        <span className="mt-1 px-2.5 py-0.5 text-[11px] rounded-full bg-light text-gray-600 capitalize max-md:hidden">
          KYC: {user.kycStatus}
        </span>
      )}

      <div className="w-full">
        {ownerMenuLinks.map((link, index) => {
          const isActive = link.path === location.pathname
          return (
            <NavLink
              key={index}
              to={link.path}
              className={`relative flex items-center gap-2 w-full py-3 pl-4 first:mt-6 transition-colors ${
                isActive ? 'bg-primary/10 text-primary font-medium' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <img
                src={isActive ? link.coloredIcon : link.icon}
                alt={`${link.name} icon`}
              />
              <span className="max-md:hidden">{link.name}</span>
              <div
                className={`${
                  isActive ? 'bg-primary' : ''
                } w-1.5 h-8 rounded-l right-0 absolute`}
              />
            </NavLink>
          )
        })}
      </div>
    </div>
  )
}

export default Sidebar