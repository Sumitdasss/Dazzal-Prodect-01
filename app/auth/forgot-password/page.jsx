
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LuArrowLeft,
  LuMail,
  LuLoaderCircle,
  LuCheck,
} from "react-icons/lu";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess(false);

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/reset-password/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to process your request."
        );
      }

      setSuccess(true);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f8f9fb] px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-[460px]">
        <div className="mb-8">
          <Link
            href="/auth/login"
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
          {!success ? (
            <>
              <div className="mb-7 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6b3b0a]/10 text-[#6b3b0a]">
                  <LuMail size={25} />
                </div>

                <h1 className="text-2xl font-bold text-gray-900">
                  Forgot Password?
                </h1>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Enter your registered email address. We will
                  send you a secure password reset link.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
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
                      <LuLoaderCircle
                        className="animate-spin"
                        size={19}
                      />
                      Sending Link...
                    </>
                  ) : (
                    "Send Reset Link"
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="py-5 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-green-600">
                <LuCheck size={36} />
              </div>

              <h1 className="text-2xl font-bold text-gray-900">
                Check Your Email
              </h1>

              <p className="mt-3 text-sm leading-6 text-gray-500">
                If an account exists with this email address,
                you will receive a password reset link.
              </p>

              <p className="mt-3 break-all text-sm font-semibold text-gray-700">
                {email}
              </p>

              <button
                type="button"
                onClick={() => {
                  setSuccess(false);
                  setError("");
                }}
                className="mt-6 text-sm font-semibold text-[#6b3b0a] hover:underline"
              >
                Try Another Email
              </button>
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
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
