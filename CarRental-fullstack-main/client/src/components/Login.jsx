import React, { useState } from 'react'
import { useAppContext } from '../context/useAppContext'
import toast from 'react-hot-toast'

const Login = () => {
  const { setShowLogin, axios, setToken, navigate } = useAppContext()

  const [state, setState] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [preferredCategory, setPreferredCategory] = useState('')
  const [preferredTripType, setPreferredTripType] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSwitchMode = (nextMode) => {
    setState(nextMode)
    setName('')
    setPreferredCategory('')
    setPreferredTripType('')
  }

  const onSubmitHandler = async (event) => {
    event.preventDefault()
    if (submitting) return

    try {
      setSubmitting(true)
      const payload =
        state === 'register'
          ? {
              name: name.trim(),
              email: email.trim(),
              password,
              preferences: {
                ...(preferredCategory ? { preferredCategory } : {}),
                ...(preferredTripType ? { preferredTripType } : {}),
              },
            }
          : {
              email: email.trim(),
              password,
            }

      const { data } = await axios.post(`/api/user/${state}`, payload)

      if (data.success) {
        navigate('/')
        setToken(data.token)
        localStorage.setItem('token', data.token)
        setShowLogin(false)
        toast.success(
          state === 'register'
            ? 'Account created successfully'
            : 'Logged in successfully'
        )
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      onClick={() => setShowLogin(false)}
      className="fixed top-0 bottom-0 left-0 right-0 z-100 flex items-center text-sm text-gray-600 bg-black/50"
    >
      <form
        onSubmit={onSubmitHandler}
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col gap-4 m-auto items-start p-8 py-10 w-80 sm:w-[360px] rounded-lg shadow-xl border border-gray-200 bg-white max-h-[90vh] overflow-y-auto"
      >
        <p className="text-2xl font-medium m-auto">
          <span className="text-primary">User</span>{' '}
          {state === 'login' ? 'Login' : 'Sign Up'}
        </p>

        {state === 'register' && (
          <div className="w-full">
            <p>Name</p>
            <input
              onChange={(e) => setName(e.target.value)}
              value={name}
              placeholder="type here"
              className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary"
              type="text"
              required
            />
          </div>
        )}

        <div className="w-full">
          <p>Email</p>
          <input
            onChange={(e) => setEmail(e.target.value)}
            value={email}
            placeholder="type here"
            className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary"
            type="email"
            required
          />
        </div>

        <div className="w-full">
          <p>Password</p>
          <input
            onChange={(e) => setPassword(e.target.value)}
            value={password}
            placeholder="type here"
            className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary"
            type="password"
            required
          />
        </div>

        {state === 'register' && (
          <div className="w-full grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <p className="text-gray-500">Preferred Car</p>
              <select
                value={preferredCategory}
                onChange={(e) => setPreferredCategory(e.target.value)}
                className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary bg-white text-gray-700"
              >
                <option value="">Any Category</option>
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="Hatchback">Hatchback</option>
                <option value="Luxury">Luxury</option>
                <option value="EV">EV</option>
              </select>
            </div>

            <div>
              <p className="text-gray-500">Trip Style</p>
              <select
                value={preferredTripType}
                onChange={(e) => setPreferredTripType(e.target.value)}
                className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary bg-white text-gray-700"
              >
                <option value="">Any Trip</option>
                <option value="City">City</option>
                <option value="Highway">Highway</option>
                <option value="Family">Family</option>
                <option value="Weekend">Weekend</option>
                <option value="Business">Business</option>
              </select>
            </div>
          </div>
        )}

        {state === 'register' ? (
          <p>
            Already have account?{' '}
            <span
              onClick={() => handleSwitchMode('login')}
              className="text-primary cursor-pointer"
            >
              click here
            </span>
          </p>
        ) : (
          <p>
            Create an account?{' '}
            <span
              onClick={() => handleSwitchMode('register')}
              className="text-primary cursor-pointer"
            >
              click here
            </span>
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="bg-primary hover:bg-blue-800 disabled:opacity-60 transition-all text-white w-full py-2 rounded-md cursor-pointer"
        >
          {submitting
            ? 'Please wait...'
            : state === 'register'
            ? 'Create Account'
            : 'Login'}
        </button>
      </form>
    </div>
  )
}

export default Login