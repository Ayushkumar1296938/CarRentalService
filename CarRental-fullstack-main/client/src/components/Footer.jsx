import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets'

const Footer = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="relative overflow-hidden bg-slate-950 text-slate-300 border-t border-white/10">
      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/3 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-6 md:px-12 pt-16 pb-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Tagline */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2">
              <img
                src={assets.logo}
                alt="CarRental"
                className="h-8 brightness-0 invert opacity-95"
              />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              Drive the moment, pick up in minutes. Transparent daily fares,
              instant digital KYC, and sanitized vehicles across major city hubs.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 text-[11px] font-medium text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                24/7 Roadside Support
              </span>
            </div>
          </div>

          {/* Explore Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/" className="transition hover:text-amber-300">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/cars" className="transition hover:text-amber-300">
                  Browse Fleet
                </Link>
              </li>
              <li>
                <Link to="/my-bookings" className="transition hover:text-amber-300">
                  My Bookings
                </Link>
              </li>
              <li>
                <Link to="/kyc" className="transition hover:text-amber-300">
                  KYC Verification
                </Link>
              </li>
              <li>
                <Link to="/owner" className="transition hover:text-amber-300">
                  List Your Car
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Hubs */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Pickup Hubs
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/cars?q=Kochi" className="transition hover:text-amber-300">
                  Kochi Airport &amp; City
                </Link>
              </li>
              <li>
                <Link to="/cars?q=Noida" className="transition hover:text-amber-300">
                  Noida &amp; Delhi NCR
                </Link>
              </li>
              <li>
                <Link to="/cars?q=Bengaluru" className="transition hover:text-amber-300">
                  Bengaluru Central
                </Link>
              </li>
              <li>
                <Link to="/cars?q=Mumbai" className="transition hover:text-amber-300">
                  Mumbai &amp; Pune Hubs
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Support
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>support@carrental.local</li>
              <li>+91 98765 43210</li>
              <li className="text-xs text-slate-500">
                Mon – Sun • 24/7 Assistance
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {currentYear} Smart Car Rental. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/cars" className="transition hover:text-slate-300">
              Terms of Service
            </Link>
            <Link to="/kyc" className="transition hover:text-slate-300">
              Privacy &amp; KYC Policy
            </Link>
            <Link to="/my-bookings" className="transition hover:text-slate-300">
              Cancellation Rules
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer