/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";

import {
  Store,
  Clock3,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  CalendarDays,
  Mail,
  Phone,
  MapPin,
  FileText,
  MessageSquare,
  Loader2,
  Building2,
} from "lucide-react";

const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/Merchant`;

const getDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const statusConfig = {
  pending: {
    title: "Application Under Review",
    description:
      "Your merchant application has been submitted. Our administration team is reviewing your information.",
    color: "amber",
    icon: Clock3,
    label: "Pending Review",
  },
  approved: {
    title: "Congratulations! You Are a Merchant",
    description:
      "Your merchant application has been approved. You can now access your merchant dashboard.",
    color: "green",
    icon: CheckCircle2,
    label: "Approved",
  },
  rejected: {
    title: "Application Not Approved",
    description:
      "Your merchant application was not approved. Please review the administration feedback below.",
    color: "red",
    icon: XCircle,
    label: "Rejected",
  },
};

export default function MerchantApplicationStatusPage() {
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // FETCH APPLICATION
  // ==========================================

  const fetchApplication = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await axios.get(
        `${API_URL}/my-application`,
        {
          withCredentials: true,
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to load application."
        );
      }

      const data =
        response.data.application ||
        response.data.data?.application ||
        response.data.data ||
        null;

      if (!data || !data.status) {
        setApplication(null);
        return;
      }

      setApplication(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchApplication();
  }, [fetchApplication]);

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9f7]">
        <div className="text-center">
          <Loader2
            size={40}
            className="mx-auto animate-spin text-[#6b3b0a]"
          />
          <p className="mt-4 text-sm text-gray-500">
            Loading your application status...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // ERROR
  // ==========================================

  if (error && !application) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9f7] px-4">
        <div className="w-full max-w-md rounded-3xl border bg-white p-8 text-center shadow-sm">
          <AlertCircle
            size={45}
            className="mx-auto text-red-500"
          />

          <h1 className="mt-5 text-xl font-bold text-gray-900">
            Unable to Load Application
          </h1>

          <p className="mt-3 text-sm text-gray-500">
            {error}
          </p>

          <button
            onClick={() => fetchApplication()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#6b3b0a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#512b07]"
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // NO APPLICATION
  // ==========================================

  if (!application) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9f7] px-4">
        <div className="w-full max-w-lg rounded-3xl border bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-amber-50">
            <Store size={38} className="text-[#6b3b0a]" />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-gray-900">
            No Merchant Application Found
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-500">
            You have not submitted a merchant application yet.
            Start your application to become a Dazzle merchant.
          </p>

          <Link
            href="/become-merchant"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#6b3b0a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#512b07]"
          >
            Apply Now
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    );
  }

  const status = application.status?.toLowerCase();
  const config = statusConfig[status];

  // ==========================================
  // UNKNOWN STATUS
  // ==========================================

  if (!config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9f7] px-4">
        <div className="max-w-md rounded-2xl border bg-white p-8 text-center">
          <AlertCircle className="mx-auto text-amber-600" size={40} />

          <h2 className="mt-4 text-xl font-bold">
            Unknown Application Status
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Please contact Dazzle administration for assistance.
          </p>

          <button
            onClick={() => fetchApplication(true)}
            className="mt-5 rounded-xl bg-[#6b3b0a] px-5 py-3 text-sm font-semibold text-white"
          >
            Refresh Status
          </button>
        </div>
      </div>
    );
  }

  const StatusIcon = config.icon;

  const address = application.businessAddress || {};

  // ==========================================
  // MAIN PAGE
  // ==========================================

  return (
    <div className="min-h-screen bg-[#faf9f7] px-4 py-8 md:px-8 md:py-12">
      <div className="mx-auto max-w-5xl">

        {/* TOP NAVIGATION */}

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/account"
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-[#6b3b0a]"
          >
            <ArrowLeft size={17} />
            My Account
          </Link>

          <button
            onClick={() => fetchApplication(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-[#6b3b0a] hover:text-[#6b3b0a] disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh Status"}
          </button>
        </div>

        {/* PAGE HEADER */}

        <div className="mb-6 rounded-3xl bg-[#6b3b0a] p-7 text-white md:p-9">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
              <Store size={25} />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-200">
                Dazzle Merchant Program
              </p>

              <h1 className="mt-1 text-2xl font-bold md:text-3xl">
                Application Status
              </h1>
            </div>
          </div>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-amber-100">
            Track your merchant application and see the latest
            decision from the Dazzle administration team.
          </p>
        </div>

        {/* ERROR ON REFRESH */}

        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        {/* STATUS CARD */}

        <div className="mb-6 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">

          <div className="p-6 md:p-9">

            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">

              <div
                className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl ${
                  status === "pending"
                    ? "bg-amber-50 text-amber-600"
                    : status === "approved"
                    ? "bg-green-50 text-green-600"
                    : "bg-red-50 text-red-600"
                }`}
              >
                <StatusIcon size={42} />
              </div>

              <div className="flex-1">
                <div
                  className={`mb-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                    status === "pending"
                      ? "bg-amber-100 text-amber-800"
                      : status === "approved"
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {config.label}
                </div>

                <h2 className="text-xl font-bold text-gray-900 md:text-2xl">
                  {config.title}
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                  {config.description}
                </p>
              </div>

            </div>

            {/* APPLICATION TIMELINE */}

            <div className="mt-9 border-t border-gray-100 pt-7">

              <h3 className="mb-6 font-bold text-gray-900">
                Application Progress
              </h3>

              <div className="grid gap-5 sm:grid-cols-3">

                {/* SUBMITTED */}

                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
                    <CheckCircle2 size={19} />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-gray-800">
                      Submitted
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {getDate(application.submittedAt)}
                    </p>
                  </div>
                </div>

                {/* REVIEW */}

                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      status === "pending"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {status === "pending" ? (
                      <Clock3 size={19} />
                    ) : (
                      <CheckCircle2 size={19} />
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-bold text-gray-800">
                      Administration Review
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {status === "pending"
                        ? "Waiting for review"
                        : "Review completed"}
                    </p>
                  </div>
                </div>

                {/* DECISION */}

                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      status === "pending"
                        ? "bg-gray-100 text-gray-400"
                        : status === "approved"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {status === "pending" ? (
                      <Clock3 size={19} />
                    ) : status === "approved" ? (
                      <CheckCircle2 size={19} />
                    ) : (
                      <XCircle size={19} />
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-bold text-gray-800">
                      Final Decision
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {status === "pending"
                        ? "Awaiting decision"
                        : status === "approved"
                        ? "Application approved"
                        : "Application rejected"}
                    </p>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* ADMIN FEEDBACK */}

          {status === "rejected" && (
            <div className="border-t border-red-100 bg-red-50 p-6 md:p-8">

              <div className="flex items-center gap-2 font-bold text-red-800">
                <MessageSquare size={20} />
                Administration Feedback
              </div>

              <div className="mt-4 rounded-xl border border-red-100 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Rejection Reason
                </p>

                <p className="mt-2 text-sm leading-7 text-gray-700">
                  {application.rejectionReason ||
                    "No rejection reason was provided."}
                </p>
              </div>

              {application.adminNote && (
                <div className="mt-3 rounded-xl border border-red-100 bg-white p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Admin Note
                  </p>

                  <p className="mt-2 text-sm leading-7 text-gray-700">
                    {application.adminNote}
                  </p>
                </div>
              )}

              <Link
                href="/become-merchant"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#6b3b0a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#512b07]"
              >
                Update & Apply Again
                <ArrowRight size={17} />
              </Link>
            </div>
          )}

          {/* APPROVED MESSAGE */}

          {status === "approved" && (
            <div className="border-t border-green-100 bg-green-50 p-6 md:p-8">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  size={25}
                  className="shrink-0 text-green-700"
                />

                <div>
                  <h3 className="font-bold text-green-900">
                    Your Merchant Account Is Approved
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-green-800">
                    You can now continue to your merchant dashboard
                    and manage your store.
                  </p>

                  {application.adminNote && (
                    <p className="mt-3 rounded-xl border border-green-100 bg-white p-3 text-sm text-gray-700">
                      Admin Note: {application.adminNote}
                    </p>
                  )}

                  <Link
                    href="/merchant"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800"
                  >
                    Open Merchant Dashboard
                    <ArrowRight size={17} />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* PENDING MESSAGE */}

          {status === "pending" && (
            <div className="border-t border-amber-100 bg-amber-50 p-6 md:p-8">
              <div className="flex items-start gap-3">
                <Clock3
                  size={24}
                  className="shrink-0 text-amber-700"
                />

                <div>
                  <h3 className="font-bold text-amber-900">
                    Please Wait for Administration Review
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-amber-800">
                    Your application is in the review queue.
                    You can refresh this page to check whether
                    the administration team has updated your status.
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* APPLICATION INFORMATION */}

        <div className="mb-6 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm md:p-8">

          <h2 className="mb-6 flex items-center gap-3 text-lg font-bold text-gray-900">
            <FileText className="text-[#6b3b0a]" size={22} />
            Application Information
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">

            <InfoItem
              icon={Store}
              label="Shop Name"
              value={application.storeName}
            />

            <InfoItem
              icon={Building2}
              label="Business Type"
              value={application.businessType?.replaceAll("_", " ")}
            />

            <InfoItem
              icon={Mail}
              label="Business Email"
              value={application.businessEmail}
            />

            <InfoItem
              icon={Phone}
              label="Business Phone"
              value={application.businessPhone}
            />

            <InfoItem
              icon={CalendarDays}
              label="Submitted At"
              value={getDate(application.submittedAt)}
            />

            <InfoItem
              icon={CalendarDays}
              label="Reviewed At"
              value={getDate(application.reviewedAt)}
            />

            <div className="sm:col-span-2">
              <InfoItem
                icon={MapPin}
                label="Business Address"
                value={[
                  address.fullAddress,
                  address.area,
                  address.district,
                  address.division,
                  address.postalCode,
                ]
                  .filter(Boolean)
                  .join(", ") || "Not provided"}
              />
            </div>

          </div>
        </div>

        {/* FOOTER */}

        <div className="pb-8 text-center">
          <p className="text-xs text-gray-400">
            Dazzle Merchant Partner Program · Application Status
          </p>
        </div>

      </div>
    </div>
  );
}

// ==========================================
// INFORMATION ITEM
// ==========================================

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f7efe6]">
        <Icon size={18} className="text-[#6b3b0a]" />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-400">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold capitalize text-gray-800">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}
