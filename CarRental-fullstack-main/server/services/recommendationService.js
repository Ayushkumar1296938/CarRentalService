/**
 * Smart car recommendation engine.
 * Scores active, bookable cars against user preferences, budget, city,
 * trip style, rating, and popularity.
 */

const normalizeStr = (val) => (typeof val === "string" ? val.trim().toLowerCase() : "");

/**
 * Calculates a match score (0 to 100+) and human-readable match reasons
 * for a single car relative to a user profile or query overrides.
 */
export const scoreCarForUser = (car, user = null, options = {}) => {
  if (!car) {
    return { score: 0, reasons: [] };
  }

  const prefs = user?.preferences || {};

  const preferredCategory = normalizeStr(options.category || prefs.preferredCategory);
  const preferredFuel = normalizeStr(options.fuel_type || prefs.preferredFuel);
  const preferredTransmission = normalizeStr(
    options.transmission || prefs.transmission || prefs.preferredTransmission
  );
  const preferredCity = normalizeStr(options.location || prefs.preferredCity);
  const maxDailyBudget =
    options.maxDailyBudget !== undefined && options.maxDailyBudget !== null
      ? Number(options.maxDailyBudget)
      : prefs.maxDailyBudget !== undefined && prefs.maxDailyBudget !== null
      ? Number(prefs.maxDailyBudget)
      : null;

  // Support both `tripStyle` (User schema) and `preferredTripType` (optional override)
  const rawTripStyles = Array.isArray(options.tripStyle)
    ? options.tripStyle
    : Array.isArray(prefs.tripStyle)
    ? prefs.tripStyle
    : options.preferredTripType
    ? [options.preferredTripType]
    : [];

  const userTripStyles = rawTripStyles.map(normalizeStr).filter(Boolean);
  const carIdealFor = Array.isArray(car.idealFor) ? car.idealFor.map(normalizeStr) : [];

  let score = 0;
  const reasons = [];

  // 1. Availability & Active Fleet Bonus (20 pts)
  const isActive =
    car.maintenanceStatus !== "under_maintenance" && car.maintenanceStatus !== "retired";
  if (car.isAvaliable && isActive) {
    score += 20;
    reasons.push("Available now");
  }

  // 2. City / Location Match (20 pts)
  if (preferredCity && normalizeStr(car.location).includes(preferredCity)) {
    score += 20;
    reasons.push(`Available in ${car.location}`);
  }

  // 3. Budget Match (20 pts)
  if (maxDailyBudget && Number.isFinite(maxDailyBudget) && maxDailyBudget > 0) {
    if (Number(car.pricePerDay) <= maxDailyBudget) {
      score += 20;
      reasons.push("Within daily budget");
    } else {
      // Slight penalty if above budget
      score -= 10;
    }
  }

  // 4. Category Match (15 pts)
  if (preferredCategory && normalizeStr(car.category) === preferredCategory) {
    score += 15;
    reasons.push(`Matches ${car.category} preference`);
  }

  // 5. Trip Style / Ideal-For Match (15 pts)
  if (userTripStyles.length > 0 && carIdealFor.length > 0) {
    const matchedTags = carIdealFor.filter((tag) =>
      userTripStyles.some((style) => tag.includes(style) || style.includes(tag))
    );
    if (matchedTags.length > 0) {
      score += 15;
      reasons.push(`Great for ${matchedTags[0]}`);
    }
  }

  // 6. Fuel & Transmission Preferences (5 pts each = up to 10 pts)
  if (preferredFuel && normalizeStr(car.fuel_type) === preferredFuel) {
    score += 5;
    reasons.push(`${car.fuel_type} fuel`);
  }

  if (preferredTransmission && normalizeStr(car.transmission) === preferredTransmission) {
    score += 5;
    reasons.push(`${car.transmission} gearbox`);
  }

  // 7. Rating & Popularity Tie-Breaker (up to ~15 pts)
  const rating = Number(car.averageRating || 0);
  if (rating > 0) {
    score += Math.min(10, rating * 2);
    if (rating >= 4.5) {
      reasons.push(`Top rated (${rating.toFixed(1)}★)`);
    }
  }

  const bookingsCount = Number(car.totalBookings || 0);
  if (bookingsCount > 0) {
    score += Math.min(5, Math.log10(bookingsCount + 1) * 4);
  }

  return {
    score: Math.round(score * 10) / 10,
    reasons: reasons.slice(0, 3), // Keep top 3 concise badges/reasons
  };
};

/**
 * Ranks a list of cars for a given user/options and returns top N recommendations.
 * Filters out cars in maintenance/retired state by default.
 */
export const getRecommendedCars = (cars = [], user = null, options = {}) => {
  const limit = Number(options.limit) || 6;
  const includeUnavailable = Boolean(options.includeUnavailable);

  const eligibleCars = (Array.isArray(cars) ? cars : []).filter((car) => {
    if (!car) return false;
    const isActive =
      car.maintenanceStatus !== "under_maintenance" && car.maintenanceStatus !== "retired";
    if (!isActive) return false;
    if (!includeUnavailable && car.isAvaliable === false) return false;
    return true;
  });

  const scored = eligibleCars.map((car) => {
    const plainCar = typeof car.toObject === "function" ? car.toObject() : { ...car };
    const { score, reasons } = scoreCarForUser(plainCar, user, options);
    return {
      ...plainCar,
      recommendationScore: score,
      matchReasons: reasons,
    };
  });

  scored.sort((a, b) => {
    if (b.recommendationScore !== a.recommendationScore) {
      return b.recommendationScore - a.recommendationScore;
    }
    return Number(b.averageRating || 0) - Number(a.averageRating || 0);
  });

  return scored.slice(0, limit);
};