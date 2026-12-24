/* eslint-disable react-hooks/static-components */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  CalendarDays,
  Clock,
  Edit3,
  Loader2,
  ArrowLeft,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function MyProfilePage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch(`${API_URL}/auth/my-profile`, {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to load profile");
        }

        setUser(result.data);
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#6b3b0a]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <p className="text-red-600 mb-4">{error}</p>
        <Link href="/auth/login" className="text-[#6b3b0a] font-semibold">
          Login Again
        </Link>
      </div>
    );
  }

  if (!user) return null;

  const joinedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-BD", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "N/A";

  const InfoItem = ({ icon: Icon, label, value }) => (
    <div className="flex items-start gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100">
      <div className="w-10 h-10 rounded-lg bg-[#6b3b0a]/10 flex items-center justify-center shrink-0">
        <Icon size={19} className="text-[#6b3b0a]" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 mb-1">{label}</p>
        <p className="font-semibold text-gray-800 break-words">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-4xl mx-auto">

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#6b3b0a] mb-6"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

          {/* Profile Header */}
          <div className="bg-gradient-to-r from-[#241506] to-[#6b3b0a] px-6 py-9 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="w-20 h-20 rounded-full bg-white text-[#6b3b0a] flex items-center justify-center text-3xl font-bold shadow-lg">
                {user.fullName?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div className="flex-1">
                <h1 className="text-2xl font-bold text-white">
                  {user.fullName}
                </h1>
                <p className="text-white/70 mt-1">{user.email}</p>
                <span className="inline-block mt-3 px-3 py-1 rounded-full text-xs bg-white/15 text-white capitalize">
                  {user.role || "Customer"}
                </span>
              </div>

              <Link
                href="/Profile/update"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#6b3b0a] font-semibold hover:bg-gray-100 transition"
              >
                <Edit3 size={17} />
                Edit Profile
              </Link>
            </div>
          </div>

          {/* Profile Details */}
          <div className="p-6 sm:p-8">
            <h2 className="text-lg font-bold text-gray-900 mb-5">
              Personal Information
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <InfoItem
                icon={UserRound}
                label="Full Name"
                value={user.fullName}
              />

              <InfoItem
                icon={Mail}
                label="Email Address"
                value={user.email}
              />

              <InfoItem
                icon={Phone}
                label="Phone Number"
                value={user.phone}
              />

              <InfoItem
                icon={ShieldCheck}
                label="Account Status"
                value={user.status}
              />

              <InfoItem
                icon={Mail}
                label="Email Verification"
                value={user.isEmailVerified ? "Verified" : "Not Verified"}
              />

              <InfoItem
                icon={Phone}
                label="Phone Verification"
                value={user.isPhoneVerified ? "Verified" : "Not Verified"}
              />

              <InfoItem
                icon={CalendarDays}
                label="Member Since"
                value={joinedDate}
              />

              <InfoItem
                icon={Clock}
                label="Last Login"
                value={
                  user.lastLogin
                    ? new Date(user.lastLogin).toLocaleString()
                    : "Not available"
                }
              />
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}
