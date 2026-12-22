import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { useAppContext } from "../context/useAppContext";

const KycVerification = () => {
  const {
    axios,
    token,
    user,
    fetchUser,
    updateProfileAndPreferences,
    setShowLogin,
  } = useAppContext();

  const [phone, setPhone] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseFile, setLicenseFile] = useState(null);
  const [preferredCarType, setPreferredCarType] = useState("Sedan");
  const [tripStyle, setTripStyle] = useState("Highway");
  const [maxDailyBudget, setMaxDailyBudget] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setPhone(user.phone || "");
    setLicenseNumber(user.licenseNumber || user.drivingLicenseNumber || "");
    setPreferredCarType(user.preferences?.preferredCarType || "Sedan");
    setTripStyle(user.preferences?.tripStyle || "Highway");
    setMaxDailyBudget(
      user.preferences?.maxDailyBudget ? String(user.preferences.maxDailyBudget) : ""
    );
  }, [user]);

  const statusBadge = () => {
    const status = (user?.kycStatus || "pending").toLowerCase();
    if (status === "verified") {
      return (
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
          Verified
        </span>
      );
    }
    if (status === "rejected") {
      return (
        <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800">
          Rejected — Re-upload Required
        </span>
      );
    }
    return (
      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
        Pending Verification
      </span>
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setShowLogin(true);
      toast.error("Please log in to complete KYC");
      return;
    }

    setSubmitting(true);
    try {
      const preferences = {
        preferredCarType,
        tripStyle,
        ...(maxDailyBudget ? { maxDailyBudget: Number(maxDailyBudget) } : {}),
      };

      if (licenseFile) {
        const formData = new FormData();
        formData.append("license", licenseFile);
        formData.append("drivingLicense", licenseFile);
        if (phone.trim()) formData.append("phone", phone.trim());
        if (licenseNumber.trim())
          formData.append("licenseNumber", licenseNumber.trim());
        formData.append("preferences", JSON.stringify(preferences));

        let resData = null;
        try {
          const { data } = await axios.post("/api/user/kyc", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          resData = data;
        } catch (err) {
          if (err.response?.status === 404) {
            const { data } = await axios.post(
              "/api/user/update-profile",
              formData,
              { headers: { "Content-Type": "multipart/form-data" } }
            );
            resData = data;
          } else {
            throw err;
          }
        }

        if (resData?.success) {
          toast.success(resData.message || "KYC submitted for verification");
          setLicenseFile(null);
          await fetchUser();
        } else {
          toast.error(resData?.message || "Failed to submit KYC");
        }
      } else {
        const ok = await updateProfileAndPreferences({
          phone: phone.trim(),
          licenseNumber: licenseNumber.trim(),
          preferences,
        });
        if (ok) {
          await fetchUser();
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="mx-auto my-14 max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">KYC & Preferences</h1>
        <p className="mt-2 text-sm text-slate-600">
          Please sign in to upload your driving license and manage your trip preferences.
        </p>
        <button
          type="button"
          onClick={() => setShowLogin(true)}
          className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          Login to Continue
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto my-10 max-w-2xl px-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Driver KYC & Smart Preferences
            </h1>
            <p className="text-sm text-slate-500">
              Verify your driving license for faster self-drive bookings
            </p>
          </div>
          {statusBadge()}
        </div>

        {user?.drivingLicenseUrl && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-700">
              Uploaded Driving License
            </p>
            <a
              href={user.drivingLicenseUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-xs font-medium text-blue-600 hover:underline"
            >
              View uploaded document →
            </a>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Driving License Number
              </label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="e.g. DL-0420110149646"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Driving License Photo / PDF
            </label>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setLicenseFile(e.target.files?.[0] || null)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-slate-50 p-2 text-xs text-slate-700"
            />
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Smart Recommendation Preferences
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Preferred Car Type
                </label>
                <select
                  value={preferredCarType}
                  onChange={(e) => setPreferredCarType(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="Luxury">Luxury</option>
                  <option value="EV">EV</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Trip Style
                </label>
                <select
                  value={tripStyle}
                  onChange={(e) => setTripStyle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="City">City Commute</option>
                  <option value="Highway">Highway</option>
                  <option value="Hills">Hills & Roadtrip</option>
                  <option value="Business">Business</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Max Daily Budget
                </label>
                <input
                  type="number"
                  min="0"
                  value={maxDailyBudget}
                  onChange={(e) => setMaxDailyBudget(e.target.value)}
                  placeholder="e.g. 2500"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Save KYC & Preferences"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default KycVerification;