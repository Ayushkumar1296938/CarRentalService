import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import CarCard from "../components/CarCard";
import { useAppContext } from "../context/useAppContext";

const Cars = () => {
  const { cars: rawCars = [], fetchCars, currency } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get("q") || "";
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [fuelType, setFuelType] = useState("all");
  const [transmission, setTransmission] = useState("all");
  const [seats, setSeats] = useState("all");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("best-match");

  const cars = useMemo(
    () => (Array.isArray(rawCars) ? rawCars.filter(Boolean) : []),
    [rawCars]
  );

  useEffect(() => {
    const qFromUrl = searchParams.get("q") || "";
    setSearchQuery(qFromUrl);
  }, [searchParams]);

  useEffect(() => {
    if (typeof fetchCars === "function") {
      fetchCars();
    }
  }, [fetchCars]);

  const getDailyPrice = (car) =>
    Number(car?.pricePerDay ?? car?.basePrice ?? car?.dailyRate ?? car?.price ?? 0);

  const getSeatCount = (car) =>
    Number(car?.seating_capacity ?? car?.seats ?? 0);

  const getFuelValue = (car) =>
    String(car?.fuel_type ?? car?.fuelType ?? "");

  const filteredCars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = cars.filter((car) => {
      if (!car || typeof car !== "object") return false;

      if (q) {
        const hay = [
          car.brand,
          car.model,
          car.name,
          car.title,
          car.location,
          getFuelValue(car),
          car.transmission,
          car.category,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!hay.includes(q)) return false;
      }

      if (fuelType !== "all") {
        if (getFuelValue(car).toLowerCase() !== fuelType.toLowerCase()) {
          return false;
        }
      }

      if (transmission !== "all") {
        if (
          String(car.transmission || "").toLowerCase() !==
          transmission.toLowerCase()
        ) {
          return false;
        }
      }

      if (seats !== "all") {
        if (getSeatCount(car) < Number(seats)) {
          return false;
        }
      }

      if (maxPrice !== "" && Number(maxPrice) > 0) {
        if (getDailyPrice(car) > Number(maxPrice)) {
          return false;
        }
      }

      return true;
    });

    const sorted = [...matched];
    if (sortBy === "price-low") {
      sorted.sort((a, b) => getDailyPrice(a) - getDailyPrice(b));
    } else if (sortBy === "price-high") {
      sorted.sort((a, b) => getDailyPrice(b) - getDailyPrice(a));
    } else if (sortBy === "rating") {
      sorted.sort(
        (a, b) =>
          Number(b?.averageRating ?? b?.rating ?? 0) -
          Number(a?.averageRating ?? a?.rating ?? 0)
      );
    }

    return sorted;
  }, [cars, searchQuery, fuelType, transmission, seats, maxPrice, sortBy]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setFuelType("all");
    setTransmission("all");
    setSeats("all");
    setMaxPrice("");
    setSortBy("best-match");
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Available Cars</h1>
          <p className="text-sm text-slate-500">
            Showing {filteredCars.length} of {cars.length} vehicles
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetFilters}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Reset Filters
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search model, city..."
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 lg:col-span-2"
        />

        <select
          value={fuelType}
          onChange={(e) => setFuelType(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value="all">All Fuel Types</option>
          <option value="Petrol">Petrol</option>
          <option value="Diesel">Diesel</option>
          <option value="Electric">Electric</option>
          <option value="EV">EV</option>
          <option value="Hybrid">Hybrid</option>
        </select>

        <select
          value={transmission}
          onChange={(e) => setTransmission(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value="all">All Transmissions</option>
          <option value="Automatic">Automatic</option>
          <option value="Manual">Manual</option>
        </select>

        <select
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value="all">Any Seats</option>
          <option value="4">4+ Seats</option>
          <option value="5">5+ Seats</option>
          <option value="7">7+ Seats</option>
        </select>

        <input
          type="number"
          min="0"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder={`Max ${currency || "₹"}/day`}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
        />
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-slate-500">
          {searchQuery ? `Search: "${searchQuery}"` : "All locations"}
        </span>

        <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <span>Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
          >
            <option value="best-match">Best Match</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </label>
      </div>

      {filteredCars.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No cars match your current filters
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing search or increasing your max daily budget.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            Show All Cars
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCars.map((car, idx) => {
            if (!car || typeof car !== "object") return null;
            return <CarCard key={car._id ?? `car-${idx}`} car={car} />;
          })}
        </div>
      )}
    </div>
  );
};

export default Cars;