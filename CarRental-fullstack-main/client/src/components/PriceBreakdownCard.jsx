import React from "react";
import { useAppContext } from "../context/useAppContext";

const PriceBreakdownCard = ({
  breakdown = null,
  dailyRate = 0,
  days = 0,
  pickupDate = "",
  returnDate = "",
  isLoading = false,
}) => {
  const { currency = "₹" } = useAppContext();

  const formatMoney = (value) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return `${currency}0`;
    return `${currency}${num.toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;
  };

  const calculatedDays =
    days ||
    breakdown?.days ||
    breakdown?.totalDays ||
    (pickupDate && returnDate
      ? Math.max(
          1,
          Math.ceil(
            (new Date(returnDate) - new Date(pickupDate)) / (1000 * 60 * 60 * 24)
          )
        )
      : 1);

  const baseFare =
    breakdown?.baseFare ??
    breakdown?.baseAmount ??
    Number(dailyRate || 0) * calculatedDays;
  const surgeAmount = Number(breakdown?.surgeAmount ?? breakdown?.surge ?? 0);
  const discountAmount = Number(
    breakdown?.discountAmount ?? breakdown?.discount ?? 0
  );
  const taxAmount = Number(
    breakdown?.taxAmount ?? breakdown?.gst ?? breakdown?.tax ?? 0
  );
  const depositAmount = Number(
    breakdown?.depositAmount ?? breakdown?.securityDeposit ?? breakdown?.deposit ?? 0
  );

  const subtotalAfterDiscount = Math.max(
    0,
    Number(baseFare || 0) + surgeAmount - discountAmount
  );
  const rentalTotal = subtotalAfterDiscount + taxAmount;
  const totalPayable =
    breakdown?.totalAmount ?? breakdown?.totalPayable ?? rentalTotal + depositAmount;

  const hasDateRange = Boolean(pickupDate && returnDate);

  return (
    <aside
      aria-label="Rental price breakdown"
      className="agency-surface rounded-2xl p-5 text-[var(--text-primary)]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold tracking-tight">Price Breakdown</h3>
            <span className="rounded-md bg-[var(--bg-surface-elevated)] px-2 py-0.5 text-[11px] font-semibold tabular-nums-lining text-[var(--text-secondary)]">
              {calculatedDays} {calculatedDays === 1 ? "day" : "days"}
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {hasDateRange
              ? `${pickupDate} → ${returnDate}`
              : "Itemized fare & refundable deposit"}
          </p>
        </div>

        {isLoading ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-brand-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
            Recalculating
          </span>
        ) : (
          <span className="badge-success rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
            Transparent
          </span>
        )}
      </div>

      {/* Line Items */}
      <div className="mt-4 space-y-3 text-sm">
        <div className="flex items-center justify-between gap-3 text-[var(--text-secondary)]">
          <span>
            Base Fare{" "}
            {Number(dailyRate) > 0 ? (
              <span className="text-xs text-[var(--text-muted)] tabular-nums-lining">
                ({formatMoney(dailyRate)} × {calculatedDays})
              </span>
            ) : null}
          </span>
          {isLoading ? (
            <span className="skeleton-shimmer h-4 w-16 rounded" />
          ) : (
            <span className="font-semibold tabular-nums-lining text-[var(--text-primary)]">
              {formatMoney(baseFare)}
            </span>
          )}
        </div>

        {surgeAmount > 0 ? (
          <div className="flex items-center justify-between gap-3">
            <span className="badge-warning rounded-md px-2 py-0.5 text-xs font-medium">
              Peak / Surge Pricing
            </span>
            <span className="font-semibold tabular-nums-lining text-amber-600 dark:text-amber-400">
              +{formatMoney(surgeAmount)}
            </span>
          </div>
        ) : null}

        {discountAmount > 0 ? (
          <div className="flex items-center justify-between gap-3">
            <span className="badge-success rounded-md px-2 py-0.5 text-xs font-medium">
              Trip / Long-Duration Discount
            </span>
            <span className="font-semibold tabular-nums-lining text-emerald-600 dark:text-emerald-400">
              -{formatMoney(discountAmount)}
            </span>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3 text-[var(--text-secondary)]">
          <span>Taxes & GST</span>
          {isLoading ? (
            <span className="skeleton-shimmer h-4 w-14 rounded" />
          ) : (
            <span className="font-semibold tabular-nums-lining text-[var(--text-primary)]">
              {formatMoney(taxAmount)}
            </span>
          )}
        </div>

        {depositAmount > 0 ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-xs text-[var(--text-secondary)]">
            <span>Refundable Security Hold</span>
            <span className="font-semibold tabular-nums-lining text-[var(--text-primary)]">
              {formatMoney(depositAmount)}
            </span>
          </div>
        ) : null}

        {breakdown?.appliedRules?.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {breakdown.appliedRules.map((rule, idx) => (
              <span
                key={`${rule}-${idx}`}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
              >
                {rule}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Totals Footer */}
      <div className="mt-5 space-y-2 border-t border-[var(--border-subtle)] pt-4">
        {depositAmount > 0 ? (
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Rental + Tax Subtotal</span>
            <span className="font-medium tabular-nums-lining">
              {formatMoney(rentalTotal)}
            </span>
          </div>
        ) : null}

        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-sm font-bold">Total Payable</span>
            {depositAmount > 0 ? (
              <p className="text-[11px] text-[var(--text-muted)]">
                Includes refundable deposit
              </p>
            ) : null}
          </div>

          {isLoading ? (
            <span className="skeleton-shimmer h-6 w-24 rounded-lg" />
          ) : (
            <span className="text-xl font-bold tracking-tight tabular-nums-lining">
              {formatMoney(totalPayable)}
            </span>
          )}
        </div>
      </div>
    </aside>
  );
};

export default PriceBreakdownCard;