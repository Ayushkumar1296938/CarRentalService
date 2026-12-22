import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { useAppContext } from "../../context/useAppContext";

const PricingRules = () => {
  const { axios, token, currency = "₹", fetchCars } = useAppContext();

  const [cars, setCars] = useState([]);
  const [selectedCarId, setSelectedCarId] = useState("");
  const [loadingCars, setLoadingCars] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const [basePrice, setBasePrice] = useState("");
  const [weekendSurgePercent, setWeekendSurgePercent] = useState("15");
  const [longTripMinDays, setLongTripMinDays] = useState("5");
  const [longTripDiscountPercent, setLongTripDiscountPercent] = useState("10");
  const [securityDeposit, setSecurityDeposit] = useState("2000");

  // Preview simulator controls
  const [simDays, setSimDays] = useState(5);
  const [simWeekendDays, setSimWeekendDays] = useState(2);

  const applyCarPricingToForm = useCallback((car) => {
    if (!car) return;
    const rules = car.pricingRules || {};
    setBasePrice(
      car.basePrice ?? car.pricePerDay ?? car.price
        ? String(car.basePrice ?? car.pricePerDay ?? car.price)
        : ""
    );
    setWeekendSurgePercent(
      rules.weekendSurgePercent !== undefined
        ? String(rules.weekendSurgePercent)
        : rules.weekendMultiplier
        ? String(Math.round((Number(rules.weekendMultiplier) - 1) * 100))
        : "15"
    );
    setLongTripMinDays(
      rules.longTripMinDays !== undefined ? String(rules.longTripMinDays) : "5"
    );
    setLongTripDiscountPercent(
      rules.longTripDiscountPercent !== undefined
        ? String(rules.longTripDiscountPercent)
        : "10"
    );
    setSecurityDeposit(
      rules.securityDeposit !== undefined ? String(rules.securityDeposit) : "2000"
    );
    setHasChanges(false);
  }, []);

  const loadOwnerCars = useCallback(async () => {
    if (!token) return;
    setLoadingCars(true);
    try {
      const { data } = await axios.get("/api/owner/cars");
      if (data?.success) {
        const list = data.cars || [];
        setCars(list);
        if (list.length > 0) {
          setSelectedCarId((prev) => {
            const nextId = prev || list[0]._id;
            const found = list.find((c) => c._id === nextId) || list[0];
            applyCarPricingToForm(found);
            return found._id;
          });
        }
      }
    } catch {
      // Safe fallback before owner cars endpoint is active
    } finally {
      setLoadingCars(false);
    }
  }, [applyCarPricingToForm, axios, token]);

  useEffect(() => {
    loadOwnerCars();
  }, [loadOwnerCars]);

  const selectedCar = useMemo(
    () => cars.find((item) => item._id === selectedCarId) || null,
    [cars, selectedCarId]
  );

  const handleCarChange = (e) => {
    const id = e.target.value;
    setSelectedCarId(id);
    const car = cars.find((item) => item._id === id);
    applyCarPricingToForm(car);
  };

  const handleReset = () => {
    if (selectedCar) {
      applyCarPricingToForm(selectedCar);
      toast("Reverted to saved vehicle rules");
    }
  };

  const formatMoney = useCallback(
    (val) => {
      const num = Number(val || 0);
      return `${currency}${num.toLocaleString("en-IN", {
        maximumFractionDigits: 0,
      })}`;
    },
    [currency]
  );

  const simulation = useMemo(() => {
    const base = Math.max(0, Number(basePrice || 0));
    const surgePct = Math.max(0, Number(weekendSurgePercent || 0));
    const minDays = Math.max(1, Number(longTripMinDays || 1));
    const discountPct = Math.max(0, Number(longTripDiscountPercent || 0));
    const deposit = Math.max(0, Number(securityDeposit || 0));

    const days = Math.max(1, Number(simDays || 1));
    const weekendCount = Math.min(days, Math.max(0, Number(simWeekendDays || 0)));
    const weekdayCount = days - weekendCount;

    const weekdaySubtotal = weekdayCount * base;
    const weekendSubtotal = weekendCount * base * (1 + surgePct / 100);
    const grossFare = weekdaySubtotal + weekendSubtotal;

    const qualifiesDiscount = days >= minDays;
    const discountAmount = qualifiesDiscount ? grossFare * (discountPct / 100) : 0;
    const netFare = Math.max(0, grossFare - discountAmount);
    const effectiveDaily = netFare / days;

    return {
      base,
      surgePct,
      minDays,
      discountPct,
      deposit,
      days,
      weekendCount,
      weekdayCount,
      grossFare,
      qualifiesDiscount,
      discountAmount,
      netFare,
      effectiveDaily,
    };
  }, [
    basePrice,
    longTripDiscountPercent,
    longTripMinDays,
    securityDeposit,
    simDays,
    simWeekendDays,
    weekendSurgePercent,
  ]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedCarId) {
      toast.error("Please select a car first");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        carId: selectedCarId,
        basePrice: Number(basePrice || 0),
        pricingRules: {
          weekendSurgePercent: Number(weekendSurgePercent || 0),
          longTripMinDays: Number(longTripMinDays || 1),
          longTripDiscountPercent: Number(longTripDiscountPercent || 0),
          securityDeposit: Number(securityDeposit || 0),
        },
      };

      const { data } = await axios.post("/api/owner/pricing", payload);
      if (data?.success) {
        toast.success(data.message || "Pricing rules updated");
        await loadOwnerCars();
        if (typeof fetchCars === "function") {
          fetchCars();
        }
      } else {
        toast.error(data?.message || "Failed to update pricing rules");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setSaving(false);
    }
  };

  const selectedLabel = selectedCar
    ? [selectedCar.brand, selectedCar.model].filter(Boolean).join(" ") ||
      selectedCar.name ||
      selectedCar._id
    : "No vehicle selected";

  return (
    <section className="space-y-6 text-[var(--text-primary)]">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            Yield Management
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">
            Dynamic Pricing Rules
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            Tune daily base fares, weekend multipliers, long-rental discounts, and holds
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasChanges ? (
            <span className="badge-warning rounded-full px-3 py-1 text-xs font-semibold">
              Unsaved changes
            </span>
          ) : (
            <span className="badge-success rounded-full px-3 py-1 text-xs font-semibold">
              Synced
            </span>
          )}
          {hasChanges ? (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-elevated)]"
            >
              Reset
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Rule Configurator */}
        <form
          onSubmit={handleSave}
          className="agency-surface space-y-5 rounded-2xl p-6 xl:col-span-7"
        >
          <div>
            <label
              htmlFor="pricing-car-select"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Target Vehicle
            </label>
            {loadingCars && cars.length === 0 ? (
              <div className="skeleton-shimmer mt-2 h-11 w-full rounded-xl" />
            ) : (
              <select
                id="pricing-car-select"
                value={selectedCarId}
                onChange={handleCarChange}
                disabled={loadingCars || cars.length === 0}
                className="mt-2 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition focus:border-[var(--accent)] focus:outline-none"
              >
                {cars.length === 0 ? (
                  <option value="">No owner cars found</option>
                ) : (
                  cars.map((car) => {
                    const label =
                      [car.brand, car.model].filter(Boolean).join(" ") ||
                      car.name ||
                      car._id;
                    const rate = Number(
                      car.basePrice ?? car.pricePerDay ?? car.price ?? 0
                    );
                    return (
                      <option key={car._id} value={car._id}>
                        {label} — {formatMoney(rate)}/day
                      </option>
                    );
                  })
                )}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Base Price */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4">
              <label
                htmlFor="base-price"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Base Daily Rate ({currency})
              </label>
              <input
                id="base-price"
                type="number"
                min="0"
                value={basePrice}
                onChange={(e) => {
                  setBasePrice(e.target.value);
                  setHasChanges(true);
                }}
                placeholder="1800"
                className="mt-2 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold tabular-nums-lining focus:border-[var(--accent)] focus:outline-none"
              />
              <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                Weekday baseline before modifiers
              </p>
            </div>

            {/* Security Deposit */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4">
              <label
                htmlFor="security-deposit"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Refundable Deposit ({currency})
              </label>
              <input
                id="security-deposit"
                type="number"
                min="0"
                value={securityDeposit}
                onChange={(e) => {
                  setSecurityDeposit(e.target.value);
                  setHasChanges(true);
                }}
                placeholder="2000"
                className="mt-2 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold tabular-nums-lining focus:border-[var(--accent)] focus:outline-none"
              />
              <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                Auth-hold released post inspection
              </p>
            </div>

            {/* Weekend Surge */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="weekend-surge"
                  className="text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Weekend Surge
                </label>
                <span className="rounded-md bg-[var(--color-brand-soft)] px-2 py-0.5 text-xs font-bold text-[var(--accent)] tabular-nums-lining">
                  +{Number(weekendSurgePercent || 0)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="120"
                value={Number(weekendSurgePercent || 0)}
                onChange={(e) => {
                  setWeekendSurgePercent(e.target.value);
                  setHasChanges(true);
                }}
                className="mt-3 w-full accent-[var(--accent)]"
              />
              <input
                id="weekend-surge"
                type="number"
                min="0"
                max="200"
                value={weekendSurgePercent}
                onChange={(e) => {
                  setWeekendSurgePercent(e.target.value);
                  setHasChanges(true);
                }}
                className="mt-2 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm tabular-nums-lining focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            {/* Long-Trip Discount */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="long-trip-discount"
                  className="text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Long-Trip Discount
                </label>
                <span className="badge-success rounded-md px-2 py-0.5 text-xs font-bold tabular-nums-lining">
                  -{Number(longTripDiscountPercent || 0)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="60"
                value={Number(longTripDiscountPercent || 0)}
                onChange={(e) => {
                  setLongTripDiscountPercent(e.target.value);
                  setHasChanges(true);
                }}
                className="mt-3 w-full accent-[var(--accent)]"
              />
              <input
                id="long-trip-discount"
                type="number"
                min="0"
                max="80"
                value={longTripDiscountPercent}
                onChange={(e) => {
                  setLongTripDiscountPercent(e.target.value);
                  setHasChanges(true);
                }}
                className="mt-2 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm tabular-nums-lining focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            {/* Min Days */}
            <div className="sm:col-span-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <label
                    htmlFor="long-trip-min-days"
                    className="text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Long-Trip Threshold (Days)
                  </label>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Discount activates automatically on rentals of this length or longer
                  </p>
                </div>
                <input
                  id="long-trip-min-days"
                  type="number"
                  min="1"
                  max="90"
                  value={longTripMinDays}
                  onChange={(e) => {
                    setLongTripMinDays(e.target.value);
                    setHasChanges(true);
                  }}
                  className="w-24 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-right text-sm font-semibold tabular-nums-lining focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving || !selectedCarId}
              className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--color-brand-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving Rules..." : "Save Pricing Rules"}
            </button>
          </div>
        </form>

        {/* Live Price Preview */}
        <aside className="agency-surface flex flex-col justify-between rounded-2xl p-6 xl:col-span-5">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Live Rate Simulator
                </p>
                <h2 className="mt-1 text-lg font-bold">{selectedLabel}</h2>
              </div>
              <span className="rounded-lg bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs font-bold tabular-nums-lining">
                {formatMoney(simulation.effectiveDaily)}/day avg
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3">
                <label
                  htmlFor="sim-days"
                  className="block text-[11px] font-medium text-[var(--text-muted)]"
                >
                  Trip Length (days)
                </label>
                <input
                  id="sim-days"
                  type="number"
                  min="1"
                  max="60"
                  value={simDays}
                  onChange={(e) => setSimDays(Math.max(1, Number(e.target.value || 1)))}
                  className="mt-1 w-full bg-transparent text-base font-bold tabular-nums-lining focus:outline-none"
                />
              </div>

              <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-3">
                <label
                  htmlFor="sim-weekends"
                  className="block text-[11px] font-medium text-[var(--text-muted)]"
                >
                  Weekend Days
                </label>
                <input
                  id="sim-weekends"
                  type="number"
                  min="0"
                  max={simDays}
                  value={simWeekendDays}
                  onChange={(e) =>
                    setSimWeekendDays(
                      Math.min(simDays, Math.max(0, Number(e.target.value || 0)))
                    )
                  }
                  className="mt-1 w-full bg-transparent text-base font-bold tabular-nums-lining focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>
                  Weekdays ({simulation.weekdayCount} × {formatMoney(simulation.base)})
                </span>
                <span className="font-medium tabular-nums-lining">
                  {formatMoney(simulation.weekdayCount * simulation.base)}
                </span>
              </div>

              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>
                  Weekends ({simulation.weekendCount}d @ +{simulation.surgePct}%)
                </span>
                <span className="font-medium tabular-nums-lining">
                  {formatMoney(
                    simulation.weekendCount *
                      simulation.base *
                      (1 + simulation.surgePct / 100)
                  )}
                </span>
              </div>

              <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2.5">
                <span className="text-[var(--text-muted)]">Gross Rental Fare</span>
                <span className="font-semibold tabular-nums-lining">
                  {formatMoney(simulation.grossFare)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                  Long-Trip Discount
                  {simulation.qualifiesDiscount ? (
                    <span className="badge-success rounded px-1.5 py-0.5 text-[10px] font-semibold">
                      Applied
                    </span>
                  ) : (
                    <span className="text-[11px] text-[var(--text-muted)]">
                      ({simulation.minDays}d+ req)
                    </span>
                  )}
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums-lining">
                  -{formatMoney(simulation.discountAmount)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Estimated Fare
              </span>
              <span className="text-2xl font-bold tabular-nums-lining">
                {formatMoney(simulation.netFare)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Refundable Security Hold</span>
              <span className="font-medium tabular-nums-lining">
                {formatMoney(simulation.deposit)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};

export default PricingRules;