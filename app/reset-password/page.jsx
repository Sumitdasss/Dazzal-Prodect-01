
"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

import {
  LuLock,
  LuEye,
  LuEyeOff,
  LuLoaderCircle,
  LuCheck,
  LuCircleAlert,
  LuArrowLeft,
  LuShieldCheck,
} from "react-icons/lu";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api";

// ==========================================
// RESET PASSWORD FORM
// ==========================================

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // RESET PASSWORD
  // ==========================================

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Reset token is missing.");
      return;
    }

    if (password.length < 8 || password.length > 128) {
      setError("Password must be between 8 and 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/reset-password/reset-pass`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            newPassword: password,
          }),
        }
      );

      // Safely handle JSON and HTML responses
      const contentType = response.headers.get("content-type");

      let data;

      if (contentType?.includes("application/json")) {
        data = await response.json();
      } else {
        const responseText = await response.text();

        console.error("Non-JSON API response:", responseText);

        throw new Error(
          `Server returned an invalid response (${response.status}). Check API URL and Backend routes.`
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Password reset failed."
        );
      }

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        router.push("/auth/login");
      }, 2500);

    } catch (err) {
      console.error("Reset Password Error:", err);

      setError(
        err.message || "Something went wrong. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f7f5] px-4 py-10">

      <div className="w-full max-w-md">

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#6b3b0a] mb-8 transition"
        >
          <LuArrowLeft size={17} />
          Back to Home
        </Link>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-7 sm:p-9">

          {/* HEADER */}

          <div className="text-center mb-8">

            <h1 className="text-3xl font-extrabold tracking-[3px] text-[#6b3b0a]">
              DAZZLE
            </h1>

            <div className="flex justify-center mt-5">

              <div className="w-16 h-16 rounded-full bg-[#6b3b0a]/10 flex items-center justify-center">

                {success ? (
                  <LuCheck
                    size={32}
                    className="text-green-600"
                  />
                ) : (
                  <LuShieldCheck
                    size={32}
                    className="text-[#6b3b0a]"
                  />
                )}

              </div>

            </div>

            <h2 className="text-2xl font-bold text-gray-900 mt-5">
              {success
                ? "Password Updated!"
                : "Create New Password"}
            </h2>

            <p className="text-sm text-gray-500 mt-2">
              {success
                ? "Your password has been successfully changed."
                : "Enter your new password below to secure your account."}
            </p>

          </div>

          {/* SUCCESS */}

          {success ? (

            <div className="text-center">

              <div className="bg-green-50 border border-green-200 rounded-xl p-4">

                <LuCheck
                  size={28}
                  className="text-green-600 mx-auto mb-2"
                />

                <p className="text-green-700 text-sm font-medium">
                  Your password has been reset successfully.
                </p>

                <p className="text-green-600 text-xs mt-2">
                  Redirecting to login page...
                </p>

              </div>

              <Link
                href="/auth/login"
                className="block w-full mt-6 bg-[#6b3b0a] hover:bg-[#512b07] text-white py-3 rounded-xl font-semibold transition"
              >
                Go to Login
              </Link>

            </div>

          ) : !token ? (

            /* INVALID TOKEN */

            <div className="text-center">

              <div className="bg-red-50 border border-red-200 rounded-xl p-4">

                <LuCircleAlert
                  className="text-red-500 mx-auto mb-2"
                  size={28}
                />

                <p className="text-red-600 font-semibold">
                  Invalid Reset Link
                </p>

                <p className="text-sm text-gray-500 mt-2">
                  Your reset link is missing or invalid.
                  Please request a new password reset link.
                </p>

              </div>

              <Link
                href="/auth/forgot-password"
                className="block w-full mt-6 bg-[#6b3b0a] hover:bg-[#512b07] text-white py-3 rounded-xl font-semibold transition"
              >
                Request New Link
              </Link>

            </div>

          ) : (

            /* RESET FORM */

            <form
              onSubmit={handleResetPassword}
              className="space-y-5"
            >

              {/* NEW PASSWORD */}

              <div>

                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  New Password
                </label>

                <div className="relative">

                  <LuLock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    className="w-full border border-gray-200 rounded-xl pl-11 pr-12 py-3.5 outline-none focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10 transition text-gray-800"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  >
                    {showPassword ? (
                      <LuEyeOff size={19} />
                    ) : (
                      <LuEye size={19} />
                    )}
                  </button>

                </div>

              </div>

              {/* CONFIRM PASSWORD */}

              <div>

                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Confirm New Password
                </label>

                <div className="relative">

                  <LuLock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type={
                      showConfirmPassword ? "text" : "password"
                    }
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    placeholder="Confirm new password"
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    className="w-full border border-gray-200 rounded-xl pl-11 pr-12 py-3.5 outline-none focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10 transition text-gray-800"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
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
                Password must contain 8–128 characters.
              </p>

              {/* ERROR */}

              {error && (

                <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3">

                  <LuCircleAlert
                    className="text-red-500 shrink-0 mt-0.5"
                    size={17}
                  />

                  <p className="text-sm text-red-600">
                    {error}
                  </p>

                </div>

              )}

              {/* SUBMIT */}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-[#6b3b0a] hover:bg-[#512b07] disabled:opacity-60 disabled:cursor-not-allowed text-white py-3.5 rounded-xl font-semibold transition shadow-md"
              >

                {loading ? (
                  <>
                    <LuLoaderCircle
                      size={19}
                      className="animate-spin"
                    />
                    Updating Password...
                  </>
                ) : (
                  "Reset Password"
                )}

              </button>

            </form>

          )}

          {/* FOOTER */}

          <div className="mt-8 pt-6 border-t border-gray-100 text-center">

            <p className="text-xs text-gray-400">
              © {new Date().getFullYear()} DAZZLE. All rights reserved.
            </p>

            <p className="text-xs text-gray-400 mt-1">
              Secure Account Protection
            </p>

          </div>

        </div>

      </div>

    </div>
  );
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8f7f5]">
          <LuLoaderCircle
            className="animate-spin text-[#6b3b0a]"
            size={35}
          />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
