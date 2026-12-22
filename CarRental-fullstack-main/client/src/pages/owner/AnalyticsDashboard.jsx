import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAppContext } from "../../context/useAppContext";

const PERIODS = [
  ["7d", "7 days"],
  ["30d", "30 days"],
  ["90d", "90 days"],
  ["ytd", "This year"],
];

const display = { fontFamily: "'Barlow Condensed', sans-serif" };
const panel = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6";
const muted = "text-[var(--text-muted)]";
const revenueOf = (row) => Number(row.revenue ?? row.amount ?? 0);
const earningOf = (e) => Number(e.revenue ?? e.totalEarnings ?? (e.car || e).revenue ?? 0);

const Delta = ({ value }) => {
  if (value == null || Number.isNaN(Number(value))) return null;
  const up = Number(value) >= 0;
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${up ? "badge-success" : "badge-danger"}`}>
      {up ? "↑" : "↓"} {Math.abs(Number(value)).toFixed(1)}%
    </span>
  );
};

const AnalyticsDashboard = () => {
  const { axios, token, currency = "₹", cars = [] } = useAppContext();

  const [period, setPeriod] = useState("30d");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!token) return;
    const id = ++requestId.current;
    setLoading(true);
    setFailed(false);
    setSelected(null);
    try {
      const { data } = await axios.get("/api/owner/analytics", { params: { period } });
      if (id !== requestId.current) return; // ignore an older period's response
      if (data?.success) {
        setResult({ period, data: data.analytics || data.data || data, at: new Date() });
      } else {
        setFailed(true);
      }
    } catch {
      if (id === requestId.current) setFailed(true);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [axios, period, token]);

  useEffect(() => {
    load();
  }, [load]);

  const current = result?.period === period ? result : null;
  const a = current?.data;
  const money = (v) => `${currency}${Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

  const revenue = a?.totalRevenue ?? a?.revenue ?? 0;
  const bookings = a?.totalBookings ?? a?.bookingsCount ?? 0;
  const occupancy = Math.min(100, Math.max(0, Number(a?.occupancyRate ?? a?.utilizationRate ?? 0)));
  const fleetSize = a?.totalCars ?? cars.length;
  const trend = a?.monthlyRevenue || a?.revenueTrend || [];
  const topCars = a?.topCars || a?.popularCars || [];
  const maxTrend = Math.max(1, ...trend.map(revenueOf));
  const maxEarning = Math.max(1, ...topCars.map(earningOf));
  const labelOf = (row, i) => row.label || row.month || `Period ${i + 1}`;
  const active = selected ?? trend.length - 1;
  const activeRow = trend[active];
  const trips = activeRow?.bookingsCount ?? activeRow?.trips;

  const exportCsv = () => {
    const rows = [
      ["Metric", "Value"],
      ["Period", period.toUpperCase()],
      ["Total Revenue", revenue],
      ["Total Bookings", bookings],
      ["Occupancy Rate (%)", occupancy.toFixed(1)],
      ["Fleet Vehicles", fleetSize],
      [],
      ["Period Label", "Revenue"],
      ...trend.map((row, i) => [labelOf(row, i), revenueOf(row)]),
    ];
    const csv = rows
      .map((cols) => cols.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `fleet-analytics-${period}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const stats = [
    { label: "Trips, completed and active", value: a ? Number(bookings).toLocaleString("en-IN") : "—", delta: a?.bookingsDelta ?? a?.bookingsGrowth },
    { label: "Fleet occupancy (target 75%)", value: a ? `${occupancy.toFixed(1)}%` : "—", progress: a ? occupancy : 0 },
    { label: "Cars in fleet", value: Number(fleetSize).toLocaleString("en-IN") },
  ];

  const empty = (text) => (
    <p className={`mt-6 rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center text-sm ${muted}`}>
      {loading ? "Loading…" : text}
    </p>
  );

  return (
    <section className="space-y-5 text-[var(--text-primary)]" style={{ fontFamily: "'Barlow', sans-serif" }}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Condensed:wght@700&display=swap"
      />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-5xl" style={display}>Fleet analytics</h1>
          <p className={`text-sm ${muted}`}>
            {current
              ? `Updated ${current.at.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`
              : "Revenue, bookings and fleet use"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div role="group" aria-label="Time period" className="flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {PERIODS.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={period === id} onClick={() => setPeriod(id)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${period === id ? "bg-[var(--accent)] text-white" : muted}`}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={exportCsv} disabled={!a} className="rounded-full border border-[var(--border-strong)] px-4 text-sm font-semibold disabled:opacity-50">
            Export CSV
          </button>
          <button type="button" onClick={load} disabled={loading} className="rounded-full bg-[var(--text-primary)] px-4 py-2 text-sm font-semibold text-[var(--bg-surface)] disabled:opacity-60">
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </header>

      {failed && (
        <p role="alert" className="badge-danger rounded-xl px-4 py-3 text-sm">
          Analytics could not be loaded. Press Refresh to try again.
        </p>
      )}

      {/* Revenue panel with column chart */}
      <div className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className={`text-sm ${muted}`}>Gross fleet revenue</p>
            <div className="flex items-center gap-3">
              <p className="text-6xl sm:text-7xl" style={display}>{a ? money(revenue) : "—"}</p>
              <Delta value={a?.revenueDelta ?? a?.revenueGrowth} />
            </div>
          </div>
          {activeRow && (
            <p className="text-right text-sm">
              <span className={muted}>{labelOf(activeRow, active)}</span>
              <strong className="block text-2xl">{money(revenueOf(activeRow))}</strong>
              {typeof trips === "number" && <span className={muted}>{trips} trips</span>}
            </p>
          )}
        </div>

        {trend.length === 0 ? (
          empty("No revenue trend yet. It appears after bookings are completed.")
        ) : (
          <div className="mt-6 overflow-x-auto">
            <div className="flex h-56 items-stretch gap-2">
              {trend.map((row, i) => (
                <button key={`${labelOf(row, i)}-${i}`} type="button"
                  onClick={() => setSelected(i)} onMouseEnter={() => setSelected(i)} onFocus={() => setSelected(i)}
                  aria-label={`${labelOf(row, i)}: ${money(revenueOf(row))}`}
                  className="flex min-w-8 flex-1 flex-col items-center justify-end gap-2">
                  <span className={`w-full max-w-14 rounded-t-lg bg-[var(--accent)] ${i === active ? "" : "opacity-40"}`}
                    style={{ height: `${Math.max(2, (revenueOf(row) / maxTrend) * 85)}%` }} />
                  <span className={`whitespace-nowrap text-xs ${muted}`}>{labelOf(row, i)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className={panel}>
            <p className={`text-sm ${muted}`}>{s.label}</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-4xl" style={display}>{s.value}</p>
              <Delta value={s.delta} />
            </div>
            {s.progress !== undefined && (
              <div className="relative mt-3 h-2 rounded-full bg-[var(--bg-surface-elevated)]">
                <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${s.progress}%` }} />
                <span aria-hidden="true" className="absolute -top-1 left-3/4 h-4 w-0.5 bg-[var(--text-primary)]" />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className={panel}>
        <h2 className="text-3xl" style={display}>Top earning cars</h2>
        {topCars.length === 0 ? (
          empty("No rankings yet. Top cars appear after trips are completed.")
        ) : (
          <ol className="mt-3 divide-y divide-[var(--border-subtle)]">
            {topCars.map((entry, i) => {
              const car = entry.car || entry;
              const name = [car.brand, car.model].filter(Boolean).join(" ") || car.name || `Vehicle ${i + 1}`;
              const rating = Number(car.averageRating);
              return (
                <li key={car._id || i} className="flex items-center gap-4 py-4">
                  <span className={`w-8 text-3xl ${muted}`} style={display}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3">
                      <p className="truncate font-semibold">{name}</p>
                      <p className="font-semibold">{money(earningOf(entry))}</p>
                    </div>
                    <div className="my-1.5 h-1.5 rounded-full bg-[var(--bg-surface-elevated)]">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(earningOf(entry) / maxEarning) * 100}%` }} />
                    </div>
                    <p className={`text-xs ${muted}`}>
                      {entry.bookingsCount ?? entry.trips ?? 0} trips{rating > 0 && `, rated ★ ${rating.toFixed(1)}`}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
};

export default AnalyticsDashboard;