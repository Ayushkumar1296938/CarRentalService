import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../context/useAppContext";

const FALLBACK_IMAGE = "https://placehold.co/600x360?text=Car+Rental";

const getSmartTag = (car) => {
  if (car?.smartTag || car?.tag) return car.smartTag || car.tag;

  const rating = Number(car?.averageRating ?? car?.rating ?? 0);
  const fuel = String(car?.fuelType || "").toLowerCase();
  const carType = String(car?.category || car?.carType || "").toLowerCase();
  const dailyPrice = Number(car?.pricePerDay ?? car?.basePrice ?? car?.price ?? 0);

  if (carType.includes("suv") || fuel.includes("diesel")) {
    return "Best for Hills";
  }
  if (rating >= 4.7) {
    return "Top Rated";
  }
  if (fuel.includes("ev") || fuel.includes("electric")) {
    return "Eco Smart";
  }
  if (dailyPrice > 0 && dailyPrice <= 1800) {
    return "Great Value";
  }
  return "Verified Ride";
};

const CarCard = ({ car }) => {
  const navigate = useNavigate();
  const { currency = "₹" } = useAppContext();
  const [imgError, setImgError] = useState(false);

  if (!car) return null;

  const title =
    [car.brand, car.model].filter(Boolean).join(" ") ||
    car.name ||
    car.title ||
    "Rental Car";

  const rawImage =
    (Array.isArray(car.images) && car.images[0]) ||
    (typeof car.image === "string" && car.image) ||
    FALLBACK_IMAGE;

  const imageSrc = imgError ? FALLBACK_IMAGE : rawImage;

  const dailyPrice = Number(
    car.pricePerDay ?? car.basePrice ?? car.dailyRate ?? car.price ?? 0
  );

  const surgePercent = Number(car?.pricingRules?.weekendSurgePercent ?? 0);
  const rating = Number(car.averageRating ?? car.rating ?? 4.5);
  const reviewCount = Number(car.totalReviews ?? car.reviewsCount ?? 0);
  const tag = getSmartTag(car);
  const isAvailable = car.isAvailable !== false && car.status !== "maintenance";

  const handleOpenDetails = () => {
    if (!car._id) return;
    navigate(`/car-details/${car._id}`);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleOpenDetails();
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={handleOpenDetails}
      onKeyDown={handleKeyDown}
      aria-label={`View ${title} starting at ${currency}${dailyPrice.toLocaleString("en-IN")} per day`}
      className="agency-surface group flex cursor-pointer flex-col overflow-hidden rounded-2xl text-[var(--text-primary)] transition duration-200 hover:-translate-y-1 hover:border-[var(--border-strong)]"
    >
      {/* Media Frame */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-surface-elevated)]">
        <img
          src={imageSrc}
          alt={title}
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-slate-950/20" />

        {/* Top-left Smart Tag */}
        <span className="agency-glass absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[var(--text-primary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          {tag}
        </span>

        {/* Top-right Rating Pill */}
        <span className="agency-glass absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums-lining text-amber-600 dark:text-amber-400">
          <span>★</span>
          <span>{rating.toFixed(1)}</span>
          {reviewCount > 0 ? (
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              ({reviewCount})
            </span>
          ) : null}
        </span>

        {/* Bottom-left Availability / Category */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isAvailable ? "badge-success" : "badge-warning"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isAvailable ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {isAvailable ? "Instant Ready" : "Scheduled"}
          </span>

          {car.category || car.carType ? (
            <span className="rounded-full bg-slate-950/65 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
              {car.category || car.carType}
            </span>
          ) : null}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-1 text-base font-bold tracking-tight transition-colors group-hover:text-[var(--accent)]">
              {title}
            </h3>
            {car.location ? (
              <span className="shrink-0 rounded-md bg-[var(--bg-surface-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                {car.location}
              </span>
            ) : null}
          </div>

          {/* Spec Chips */}
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-[var(--text-secondary)]">
            {car.fuelType ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-medium">
                <span aria-hidden="true">⛽</span>
                {car.fuelType}
              </span>
            ) : null}
            {car.transmission ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-medium">
                <span aria-hidden="true">⚙️</span>
                {car.transmission}
              </span>
            ) : null}
            {car.seats ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-medium tabular-nums-lining">
                <span aria-hidden="true">💺</span>
                {car.seats} Seats
              </span>
            ) : null}
          </div>
        </div>

        {/* Footer Pricing */}
        <div className="mt-4 flex items-end justify-between border-t border-[var(--border-subtle)] pt-3.5">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold tracking-tight tabular-nums-lining">
                {currency}
                {dailyPrice.toLocaleString("en-IN")}
              </span>
              <span className="text-xs text-[var(--text-muted)]">/ day</span>
            </div>
            {surgePercent > 0 ? (
              <p className="text-[11px] text-[var(--text-muted)] tabular-nums-lining">
                +{surgePercent}% weekend rule
              </p>
            ) : null}
          </div>

          <span className="inline-flex items-center gap-1 rounded-xl bg-[var(--color-brand-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] transition group-hover:bg-[var(--accent)] group-hover:text-white">
            <span>Book now</span>
            <span
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5"
            >
              →
            </span>
          </span>
        </div>
      </div>
    </article>
  );
};

export default CarCard;