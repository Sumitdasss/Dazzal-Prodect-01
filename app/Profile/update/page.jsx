
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UserRound,
  Phone,
  Save,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  LockKeyhole,
  Eye,
  EyeOff,
  KeyRound,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export default function UpdateProfilePage() {
  const router = useRouter();

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  // =====================================
  // FETCH PROFILE
  // =====================================

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch(
          `${API_URL}/auth/my-profile`,
          {
            credentials: "include",
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to load profile");
        }

        const user = result.data?.user || result.data;

        setForm({
          fullName: user?.fullName || "",
          phone: user?.phone || "",
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // =====================================
  // PROFILE INPUT
  // =====================================

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // =====================================
  // PASSWORD INPUT
  // =====================================

  const handlePasswordChange = (e) => {
    setPasswordForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // =====================================
  // UPDATE PROFILE
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (form.fullName.trim().length < 2) {
      return setError("Full name must contain at least 2 characters.");
    }

    if (!form.phone.trim()) {
      return setError("Phone number is required.");
    }

    try {
      setSaving(true);

      const response = await fetch(
        `${API_URL}/auth/update-my-profile`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Profile update failed");
      }

      setSuccess("Your profile has been updated successfully.");

      setTimeout(() => {
        router.push("/Profile");
        router.refresh();
      }, 1200);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // CHANGE PASSWORD
  // =====================================

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = passwordForm;

    if (!currentPassword) {
      return setPasswordError("Current password is required.");
    }

    if (newPassword.length < 8) {
      return setPasswordError(
        "New password must be at least 8 characters."
      );
    }

    if (newPassword.length > 128) {
      return setPasswordError(
        "Password cannot exceed 128 characters."
      );
    }

    if (newPassword !== confirmPassword) {
      return setPasswordError("New passwords do not match.");
    }

    if (currentPassword === newPassword) {
      return setPasswordError(
        "New password must be different from current password."
      );
    }

    try {
      setChangingPassword(true);

      const response = await fetch(
        `${API_URL}/reset-password/change-password`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Password change failed."
        );
      }

      setPasswordSuccess(
        result.message ||
          "Password changed successfully. Please login again."
      );

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      // Backend may destroy the current session after password change.
      setTimeout(() => {
        router.push("/login");
        router.refresh();
      }, 1800);
    } catch (err) {
      setPasswordError(
        err.message || "Something went wrong."
      );
    } finally {
      setChangingPassword(false);
    }
  };

  // =====================================
  // SHOW / HIDE PASSWORD
  // =====================================

  const togglePassword = (field) => {
    setShowPassword((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#6b3b0a]" />
      </div>
    );
  }

  // =====================================
  // PASSWORD INPUT COMPONENT
  // =====================================

  const passwordInput = (
    label,
    name,
    placeholder,
    visibilityKey
  ) => (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        {label}
      </label>

      <div className="relative">
        <LockKeyhole
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          size={18}
        />

        <input
          type={showPassword[visibilityKey] ? "text" : "password"}
          name={name}
          value={passwordForm[name]}
          onChange={handlePasswordChange}
          required
          minLength={name === "currentPassword" ? undefined : 8}
          maxLength={128}
          autoComplete={
            name === "currentPassword"
              ? "current-password"
              : "new-password"
          }
          placeholder={placeholder}
          className="w-full border border-gray-200 rounded-xl py-3 pl-12 pr-12 outline-none focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10"
        />

        <button
          type="button"
          onClick={() => togglePassword(visibilityKey)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#6b3b0a]"
          aria-label={
            showPassword[visibilityKey]
              ? "Hide password"
              : "Show password"
          }
        >
          {showPassword[visibilityKey] ? (
            <EyeOff size={19} />
          ) : (
            <Eye size={19} />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">

        <Link
          href="/Profile"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#6b3b0a] mb-6"
        >
          <ArrowLeft size={17} />
          Back to Profile
        </Link>

        {/* ================================= */}
        {/* UPDATE PROFILE */}
        {/* ================================= */}

        <div className="bg-white border border-gray-100 shadow-sm rounded-2xl overflow-hidden">

          <div className="bg-gradient-to-r from-[#241506] to-[#6b3b0a] p-7 sm:p-8">
            <h1 className="text-2xl font-bold text-white">
              Update My Profile
            </h1>

            <p className="text-white/70 mt-2 text-sm">
              Keep your personal information up to date.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-8 space-y-6"
          >
            {error && (
              <div className="p-4 rounded-xl bg-red-50 text-red-600 text-sm border border-red-100">
                {error}
              </div>
            )}

            {success && (
              <div className="p-4 rounded-xl bg-green-50 text-green-700 text-sm border border-green-100 flex gap-2 items-center">
                <CheckCircle2 size={18} />
                {success}
              </div>
            )}

            {/* FULL NAME */}

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Full Name
              </label>

              <div className="relative">
                <UserRound
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  size={19}
                />

                <input
                  type="text"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Enter your full name"
                  className="w-full border border-gray-200 rounded-xl py-3 pl-12 pr-4 outline-none focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10"
                />
              </div>
            </div>

            {/* PHONE */}

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Phone Number
              </label>

              <div className="relative">
                <Phone
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  size={19}
                />

                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  placeholder="Enter your phone number"
                  className="w-full border border-gray-200 rounded-xl py-3 pl-12 pr-4 outline-none focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10"
                />
              </div>
            </div>

            {/* PROFILE BUTTONS */}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 bg-[#6b3b0a] hover:bg-[#4d2907] text-white font-semibold py-3 rounded-xl transition disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    Save Changes
                  </>
                )}
              </button>

              <Link
                href="/Profile"
                className="px-7 py-3 rounded-xl border border-gray-200 text-gray-600 text-center font-semibold hover:bg-gray-50"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>

        {/* ================================= */}
        {/* CHANGE PASSWORD */}
        {/* ================================= */}

        <div className="mt-7 bg-white border border-gray-100 shadow-sm rounded-2xl overflow-hidden">

          <div className="p-6 sm:p-8 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#6b3b0a]/10 text-[#6b3b0a] flex items-center justify-center">
                <KeyRound size={22} />
              </div>

              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Change Password
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  Update your account password securely.
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="p-6 sm:p-8 space-y-5"
          >
            {passwordError && (
              <div className="p-4 rounded-xl bg-red-50 text-red-600 text-sm border border-red-100">
                {passwordError}
              </div>
            )}

            {passwordSuccess && (
              <div className="p-4 rounded-xl bg-green-50 text-green-700 text-sm border border-green-100 flex gap-2 items-center">
                <CheckCircle2 size={18} />
                {passwordSuccess}
              </div>
            )}

            {passwordInput(
              "Current Password",
              "currentPassword",
              "Enter current password",
              "current"
            )}

            {passwordInput(
              "New Password",
              "newPassword",
              "Enter new password",
              "new"
            )}

            {passwordInput(
              "Confirm New Password",
              "confirmPassword",
              "Confirm new password",
              "confirm"
            )}

            <p className="text-xs text-gray-400">
              Use a password between 8 and 128 characters.
            </p>

            <button
              type="submit"
              disabled={changingPassword}
              className="w-full flex items-center justify-center gap-2 bg-[#6b3b0a] hover:bg-[#4d2907] text-white font-semibold py-3 rounded-xl transition disabled:opacity-60"
            >
              {changingPassword ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Updating Password...
                </>
              ) : (
                <>
                  <LockKeyhole size={18} />
                  Update Password
                </>
              )}
            </button>
          </form>
        </div>

      </div>
    </main>
  );
}
