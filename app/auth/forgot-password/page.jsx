
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LuArrowLeft,
  LuEye,
  LuEyeOff,
  LuMail,
  LuLock,
  LuShieldCheck,
  LuKeyRound,
  LuLoaderCircle,
  LuCheckCircle,
} from "react-icons/lu";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const request = async (endpoint, body) => {
    const response = await fetch(`${API_URL}/auth/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  };

  // =====================================
  // STEP 1: SEND OTP
  // =====================================

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      const data = await request("forgot-password", {
        email: email.trim().toLowerCase(),
      });

      setSuccess(data.message || "Verification code sent.");
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // STEP 2: VERIFY OTP
  // =====================================

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const data = await request("verify-reset-otp", {
        email: email.trim().toLowerCase(),
        otp,
      });

      if (!data.resetToken) {
        throw new Error("Reset token was not received.");
      }

      setResetToken(data.resetToken);
      setSuccess("OTP verified successfully.");
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // STEP 3: RESET PASSWORD
  // =====================================

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (newPassword.length > 128) {
      setError("Password cannot exceed 128 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const data = await request("reset-password", {
        resetToken,
        newPassword,
      });

      setSuccess(
        data.message || "Password changed successfully."
      );

      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");

      setStep(4);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { number: 1, label: "Email" },
    { number: 2, label: "Verify" },
    { number: 3, label: "Password" },
  ];

  return (
    <main className="min-h-screen bg-[#f8f9fb] px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-[460px]">

        {/* LOGO / BACK */}

        <div className="mb-8">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-[#6b3b0a] transition"
          >
            <LuArrowLeft size={17} />
            Back to Login
          </Link>

          <div className="mt-7 text-center">
            <Link
              href="/"
              className="text-3xl font-extrabold tracking-tight text-[#6b3b0a]"
            >
              DAZZLE
            </Link>

            <p className="mt-2 text-sm text-gray-500">
              Secure your account and reset your password.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-[0_10px_50px_rgba(0,0,0,0.05)] sm:p-9">

          {/* PROGRESS */}

          {step !== 4 && (
            <div className="mb-9">
              <div className="flex items-center justify-between">
                {steps.map((item, index) => (
                  <div
                    key={item.number}
                    className="flex flex-1 items-center"
                  >
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition ${
                          step >= item.number
                            ? "bg-[#6b3b0a] text-white"
                            : "bg-gray-100 text-gray-400"
                        }`}
                      >
                        {step > item.number ? (
                          <LuCheckCircle size={18} />
                        ) : (
                          item.number
                        )}
                      </div>

                      <span
                        className={`mt-2 text-xs font-medium ${
                          step >= item.number
                            ? "text-[#6b3b0a]"
                            : "text-gray-400"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>

                    {index !== steps.length - 1 && (
                      <div
                        className={`mx-2 mb-5 h-[2px] flex-1 ${
                          step > item.number
                            ? "bg-[#6b3b0a]"
                            : "bg-gray-100"
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 1 */}

          {step === 1 && (
            <>
              <div className="mb-7 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6b3b0a]/10 text-[#6b3b0a]">
                  <LuMail size={25} />
                </div>

                <h1 className="text-2xl font-bold text-gray-900">
                  Forgot Password?
                </h1>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Enter your registered email address. We will send
                  you a verification code.
                </p>
              </div>

              <form onSubmit={handleSendOTP} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Email Address
                  </label>

                  <div className="relative">
                    <LuMail
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                      size={19}
                    />

                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your registered email"
                      className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-12 pr-4 text-sm outline-none transition focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] text-sm font-semibold text-white transition hover:bg-[#512c08] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <LuLoaderCircle className="animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Send Verification Code"
                  )}
                </button>
              </form>
            </>
          )}

          {/* STEP 2 */}

          {step === 2 && (
            <>
              <div className="mb-7 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6b3b0a]/10 text-[#6b3b0a]">
                  <LuShieldCheck size={27} />
                </div>

                <h1 className="text-2xl font-bold text-gray-900">
                  Verify Your Email
                </h1>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Enter the 6-digit verification code sent to
                  <span className="block font-semibold text-gray-700">
                    {email}
                  </span>
                </p>
              </div>

              <form onSubmit={handleVerifyOTP} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Verification Code
                  </label>

                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="000000"
                    className="h-14 w-full rounded-xl border border-gray-200 text-center text-2xl font-bold tracking-[12px] outline-none transition focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] text-sm font-semibold text-white transition hover:bg-[#512c08] disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <LuLoaderCircle className="animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    "Verify Code"
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setOtp("");
                    setError("");
                    setSuccess("");
                  }}
                  className="w-full text-sm font-semibold text-gray-500 hover:text-[#6b3b0a]"
                >
                  Change Email Address
                </button>
              </form>
            </>
          )}

          {/* STEP 3 */}

          {step === 3 && (
            <>
              <div className="mb-7 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6b3b0a]/10 text-[#6b3b0a]">
                  <LuKeyRound size={26} />
                </div>

                <h1 className="text-2xl font-bold text-gray-900">
                  Create New Password
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                  Choose a strong password for your Dazzle account.
                </p>
              </div>

              <form
                onSubmit={handleResetPassword}
                className="space-y-5"
              >
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    New Password
                  </label>

                  <div className="relative">
                    <LuLock
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                      size={18}
                    />

                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      maxLength={128}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="h-12 w-full rounded-xl border border-gray-200 pl-12 pr-12 text-sm outline-none transition focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showPassword ? (
                        <LuEyeOff size={19} />
                      ) : (
                        <LuEye size={19} />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Confirm New Password
                  </label>

                  <div className="relative">
                    <LuLock
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                      size={18}
                    />

                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={8}
                      maxLength={128}
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      placeholder="Confirm new password"
                      className="h-12 w-full rounded-xl border border-gray-200 pl-12 pr-12 text-sm outline-none transition focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showConfirmPassword ? (
                        <LuEyeOff size={19} />
                      ) : (
                        <LuEye size={19} />
                      )}
                    </button>
                  </div>
                </div>

                <p className="text-xs text-gray-400">
                  Password must be between 8 and 128 characters.
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] text-sm font-semibold text-white transition hover:bg-[#512c08] disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <LuLoaderCircle className="animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Reset Password"
                  )}
                </button>
              </form>
            </>
          )}

          {/* STEP 4 */}

          {step === 4 && (
            <div className="py-5 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-green-600">
                <LuCheckCircle size={36} />
              </div>

              <h1 className="text-2xl font-bold text-gray-900">
                Password Reset Successful!
              </h1>

              <p className="mt-3 text-sm leading-6 text-gray-500">
                Your password has been changed successfully.
                Please login again with your new password.
              </p>

              <Link
                href="/login"
                className="mt-7 flex h-12 w-full items-center justify-center rounded-xl bg-[#6b3b0a] text-sm font-semibold text-white transition hover:bg-[#512c08]"
              >
                Continue to Login
              </Link>
            </div>
          )}

          {/* ERROR / SUCCESS */}

          {error && (
            <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {success && step !== 4 && (
            <div className="mt-5 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}
        </div>

        <p className="mt-7 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} Dazzle. All rights reserved.
        </p>
      </div>
    </main>
  );
}
