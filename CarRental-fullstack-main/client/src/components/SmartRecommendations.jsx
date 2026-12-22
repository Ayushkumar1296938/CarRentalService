import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../context/useAppContext";

const SmartRecommendations = () => {
  const navigate = useNavigate();
  const {
    token,
    user,
    cars = [],
    recommendations = [],
    fetchRecommendations,
    currency,
  } = useAppContext();

  useEffect(() => {
    if (token && typeof fetchRecommendations === "function") {
      fetchRecommendations();
    }
  }, [token, fetchRecommendations]);

  const listToRender =
    recommendations.length > 0
      ? recommendations
      : [...cars]
          .sort(
            (a, b) =>
              Number(b.averageRating || b.rating || 0) -
              Number(a.averageRating || a.rating || 0)
          )
          .slice(0, 3);

  if (listToRender.length === 0) return null;

  const getCarImage = (car) => {
    if (Array.isArray(car.images) && car.images.length > 0) return car.images[0];
    if (typeof car.image === "string" && car.image) return car.image;
    return "https://placehold.co/600x360?text=Smart+Car";
  };

  const getDailyPrice = (car) =>
    car.pricePerDay ?? car.basePrice ?? car.dailyRate ?? car.price ?? 0;

  return (
    <section className="mx-auto my-10 max-w-6xl px-4">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Smart Picks For You
          </span>
          <h2 className="mt-1.5 text-xl font-bold text-slate-900 sm:text-2xl">
            {user?.preferences?.preferredCarType
              ? `Recommended ${user.preferences.preferredCarType}s`
              : "Recommended Cars"}
          </h2>
          <p className="text-sm text-slate-500">
            Tailored to ratings, trip style, and daily budget
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/cars")}
          className="text-sm font-medium text-slate-800 underline hover:text-slate-600"
        >
          Explore all cars
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {listToRender.map((item, idx) => {
          const car = item.car || item;
          const id = car._id || item._id || idx;
          const title =
            [car.brand, car.model].filter(Boolean).join(" ") ||
            car.name ||
            car.title ||
            "Smart Car";
          const tag =
            item.reason ||
            item.matchReason ||
            item.tag ||
            (Number(car.averageRating) >= 4.5
              ? "Top Rated"
              : car.fuelType
              ? `${car.fuelType} Ready`
              : "Great Value");

          return (
            <div
              key={id}
              onClick={() => navigate(`/car-details/${id}`)}
              className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                <img
                  src={getCarImage(car)}
                  alt={title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-slate-900/85 px-2.5 py-1 text-[11px] font-medium text-white">
                  {tag}
                </span>
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    {title}
                  </h3>
                  <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    ★ {Number(car.averageRating || car.rating || 4.5).toFixed(1)}
                  </span>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  {[car.location, car.fuelType, car.transmission, car.seats && `${car.seats} seats`]
                    .filter(Boolean)
                    .join(" • ")}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <span className="text-base font-bold text-slate-900">
                      {currency}
                      {Number(getDailyPrice(car)).toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs text-slate-500"> / day</span>
                  </div>
                  <span className="text-xs font-semibold text-blue-600">
                    View details →
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default SmartRecommendations;