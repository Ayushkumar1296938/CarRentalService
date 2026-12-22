import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { useAppContext } from "../context/useAppContext";

const ReviewSection = ({ carId, onReviewSubmitted }) => {
  const { axios, token, user, setShowLogin } = useAppContext();

  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [bookingId, setBookingId] = useState("");

  const loadReviews = useCallback(async () => {
    if (!carId) return;
    setLoading(true);
    try {
      const { data } = await axios.get(`/api/reviews/${carId}`);
      if (data?.success) {
        const list = Array.isArray(data.reviews)
          ? data.reviews
          : Array.isArray(data.data)
          ? data.data
          : [];
        setReviews(list);
        setAverageRating(Number(data.averageRating ?? data.avgRating ?? 0));
      }
    } catch {
      // Safe fallback before review routes are mounted
    } finally {
      setLoading(false);
    }
  }, [axios, carId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setShowLogin(true);
      toast.error("Please log in to leave a review");
      return;
    }
    if (!carId) {
      toast.error("Vehicle information is missing");
      return;
    }
    if (!comment.trim()) {
      toast.error("Please write a short review comment");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        carId,
        rating: Number(rating),
        comment: comment.trim(),
        ...(bookingId.trim() ? { bookingId: bookingId.trim() } : {}),
      };
      const { data } = await axios.post("/api/reviews", payload);
      if (data?.success) {
        toast.success(data.message || "Review submitted");
        setComment("");
        setRating(5);
        setBookingId("");
        await loadReviews();
        if (typeof onReviewSubmitted === "function") {
          onReviewSubmitted();
        }
      } else {
        toast.error(data?.message || "Could not submit review");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Rider Reviews ({reviews.length})
          </h3>
          <p className="text-xs text-slate-500">
            Verified trip feedback and ratings
          </p>
        </div>
        <div className="rounded-lg bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800">
          ★ {Number(averageRating || 0).toFixed(1)} / 5.0
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-lg bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium text-slate-800">
            {user?.name ? `Review as ${user.name}` : "Write a Review"}
          </span>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <span>Rating:</span>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900"
            >
              <option value={5}>5 ★ (Excellent)</option>
              <option value={4}>4 ★ (Good)</option>
              <option value={3}>3 ★ (Average)</option>
              <option value={2}>2 ★ (Below Average)</option>
              <option value={1}>1 ★ (Poor)</option>
            </select>
          </label>
        </div>

        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share how the car drove, pickup experience, and cleanliness..."
          className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <input
            type="text"
            value={bookingId}
            onChange={(e) => setBookingId(e.target.value)}
            placeholder="Booking ID (optional)"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 sm:w-56"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </div>
      </form>

      <div className="mt-4 space-y-3">
        {loading ? (
          <p className="text-sm text-slate-500">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="text-sm text-slate-500">
            No reviews yet. Be the first to rate this car.
          </p>
        ) : (
          reviews.map((rev, idx) => (
            <div
              key={rev._id || idx}
              className="rounded-lg border border-slate-100 p-3.5 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">
                  {rev.user?.name || rev.userName || "Verified Renter"}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">
                  ★ {Number(rev.rating || 5).toFixed(1)}
                </span>
              </div>
              <p className="mt-1.5 text-slate-700">{rev.comment}</p>
              {rev.createdAt && (
                <p className="mt-1 text-xs text-slate-400">
                  {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ReviewSection;