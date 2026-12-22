/**
 * Default fallback rules if a car doesn't have custom pricingRules set.
 */
const DEFAULT_PRICING_RULES = {
  weekendSurgeMultiplier: 1.2,  // 20% extra on Saturday & Sunday
  weeklyDiscountPercent: 10,    // 10% off for 7+ days
  monthlyDiscountPercent: 20,   // 20% off for 28+ days
  securityDeposit: 2000,        // Flat refundable deposit
  gstPercent: 18,               // 18% GST on rental subtotal
};

/**
 * Helper to count total rental days (minimum 1 day).
 */
export const calculateRentalDays = (pickupDate, returnDate) => {
  const start = new Date(pickupDate);
  const end = new Date(returnDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error("Invalid pickup or return date");
  }

  // Normalize to start of day (UTC-safe diff)
  const startUTC = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const endUTC = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());

  const diffDays = Math.ceil((endUTC - startUTC) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return 1; // Same-day pickup & return counts as 1 day
  }
  return diffDays;
};

/**
 * Counts how many weekend days (Saturday = 6, Sunday = 0) fall in the rental window.
 */
export const countWeekendDays = (pickupDate, days) => {
  const start = new Date(pickupDate);
  let weekendDays = 0;

  for (let i = 0; i < days; i++) {
    const current = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i)
    );
    const dayOfWeek = current.getUTCDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      weekendDays += 1;
    }
  }

  return weekendDays;
};

/**
 * Main dynamic pricing calculator.
 * Matches Booking.priceBreakdown schema exactly.
 */
export const calculateBookingPrice = (car, pickupDate, returnDate) => {
  if (!car || typeof car.pricePerDay !== "number") {
    throw new Error("Valid car object with pricePerDay is required");
  }

  const days = calculateRentalDays(pickupDate, returnDate);
  const rules = {
    weekendSurgeMultiplier:
      car.pricingRules?.weekendSurgeMultiplier ?? DEFAULT_PRICING_RULES.weekendSurgeMultiplier,
    weeklyDiscountPercent:
      car.pricingRules?.weeklyDiscountPercent ?? DEFAULT_PRICING_RULES.weeklyDiscountPercent,
    monthlyDiscountPercent:
      car.pricingRules?.monthlyDiscountPercent ?? DEFAULT_PRICING_RULES.monthlyDiscountPercent,
    securityDeposit:
      car.pricingRules?.securityDeposit ?? DEFAULT_PRICING_RULES.securityDeposit,
    gstPercent: DEFAULT_PRICING_RULES.gstPercent,
  };

  // 1. Base Amount
  const baseAmount = Math.round(car.pricePerDay * days);

  // 2. Weekend Surge Amount (extra over base rate for Sat/Sun days)
  const weekendDays = countWeekendDays(pickupDate, days);
  const extraMultiplier = Math.max(0, rules.weekendSurgeMultiplier - 1);
  const surgeAmount = Math.round(weekendDays * car.pricePerDay * extraMultiplier);

  const grossAmount = baseAmount + surgeAmount;

  // 3. Long-Duration Discount (monthly takes priority over weekly)
  let discountPercent = 0;
  if (days >= 28) {
    discountPercent = rules.monthlyDiscountPercent;
  } else if (days >= 7) {
    discountPercent = rules.weeklyDiscountPercent;
  }
  const discountAmount = Math.round((grossAmount * discountPercent) / 100);

  // 4. GST Tax (calculated on discounted rental subtotal, not on refundable deposit)
  const taxableAmount = Math.max(0, grossAmount - discountAmount);
  const taxAmount = Math.round((taxableAmount * rules.gstPercent) / 100);

  // 5. Security Deposit (refundable)
  const securityDeposit = Math.round(rules.securityDeposit);

  // 6. Total Payable
  const totalPayable = taxableAmount + taxAmount + securityDeposit;

  return {
    days,
    baseAmount,
    surgeAmount,
    discountAmount,
    taxAmount,
    securityDeposit,
    refundableAmount: securityDeposit,
    totalPayable,
    // Helpful extra metadata for frontend UI breakdown
    meta: {
      weekendDays,
      discountPercent,
      gstPercent: rules.gstPercent,
      pricePerDay: car.pricePerDay,
    },
  };
};

/**
 * Refund policy calculator for cancellations.
 * - 48+ hours before pickup: 100% refund
 * - 24 to 48 hours before pickup: 50% of rental amount + 100% security deposit
 * - Less than 24 hours: 0% of rental amount + 100% security deposit
 */
export const calculateRefundAmount = (booking, cancelledBy = "user") => {
  if (!booking) return 0;

  const totalPaid = Number(booking.priceBreakdown?.totalPayable ?? booking.price ?? 0);
  const deposit = Number(booking.priceBreakdown?.securityDeposit ?? 0);

  // If owner or admin cancels, always issue a full refund
  if (cancelledBy === "owner" || cancelledBy === "admin") {
    return Math.round(totalPaid);
  }

  const now = Date.now();
  const pickupTime = new Date(booking.pickupDate).getTime();
  const hoursUntilPickup = (pickupTime - now) / (1000 * 60 * 60);

  if (hoursUntilPickup >= 48) {
    return Math.round(totalPaid);
  }

  const rentalPortion = Math.max(0, totalPaid - deposit);

  if (hoursUntilPickup >= 24) {
    return Math.round(rentalPortion * 0.5 + deposit);
  }

  // Less than 24 hours: only refundable security deposit is returned
  return Math.round(deposit);
};