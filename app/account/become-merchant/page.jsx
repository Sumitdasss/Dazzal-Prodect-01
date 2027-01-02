/* eslint-disable react-hooks/static-components */

"use client";

import { useEffect, useRef, useState } from "react";
import axios from "axios";
import Link from "next/link";
import {
  Store,
  Upload,
  ImagePlus,
  X,
  MapPin,
  CreditCard,
  Building2,
  Mail,
  Phone,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Wallet,
  Landmark,
  FileText,
  ChevronRight,
} from "lucide-react";

const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/Merchant`;

const initialForm = {
  storeName: "",
  storeDescription: "",
  businessType: "individual",
  businessEmail: "",
  businessPhone: "",

  division: "",
  district: "",
  area: "",
  fullAddress: "",
  postalCode: "",

  paymentMethod: "",
  accountHolderName: "",
  accountNumber: "",
  accountType: "",
  bankName: "",
  branchName: "",
  routingNumber: "",
};

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 hover:border-gray-300 focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10";

const labelClass = "mb-2 block text-sm font-semibold text-gray-700";

export default function BecomeMerchantPage() {
  const logoInputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [applicationStatus, setApplicationStatus] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const [logo, setLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");

  const [form, setForm] = useState(initialForm);

  // ==========================================
  // CHECK APPLICATION
  // ==========================================

  useEffect(() => {
    let active = true;

    const checkApplication = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/my-application`,
          { withCredentials: true }
        );

        if (!active) return;

        if (response.data?.success) {
          const application =
            response.data.application ||
            response.data.data?.application;

          if (application) {
            setApplicationStatus(application.status || null);
            setRejectionReason(application.rejectionReason || "");
          }
        }
      } catch (err) {
        if (active && err.response?.status === 401) {
          setError("Please login to continue.");
        }
      } finally {
        if (active) setChecking(false);
      }
    };

    checkApplication();

    return () => {
      active = false;
    };
  }, []);

  // ==========================================
  // CLEANUP PREVIEW
  // ==========================================

  useEffect(() => {
    return () => {
      if (logoPreview) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  // ==========================================
  // INPUT HANDLER
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // ==========================================
  // PAYMENT METHOD CHANGE
  // ==========================================

  const handlePaymentMethodChange = (e) => {
    const paymentMethod = e.target.value;

    setForm((prev) => ({
      ...prev,
      paymentMethod,
      accountHolderName: "",
      accountNumber: "",
      accountType: "",
      bankName: "",
      branchName: "",
      routingNumber: "",
    }));

    setError("");
  };

  // ==========================================
  // LOGO UPLOAD
  // ==========================================

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Shop logo must be smaller than 2 MB.");
      e.target.value = "";
      return;
    }

    setError("");

    setLogo(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const removeLogo = () => {
    if (logoInputRef.current) {
      logoInputRef.current.value = "";
    }

    setLogo(null);
    setLogoPreview("");
  };

  // ==========================================
  // VALIDATION
  // ==========================================

  const validateForm = () => {
    if (!form.storeName.trim()) {
      return "Please enter your shop name.";
    }

    if (!logo) {
      return "Please upload your shop logo.";
    }

    if (!form.storeDescription.trim()) {
      return "Please enter your shop description.";
    }

    if (!form.businessEmail.trim()) {
      return "Please enter your business email.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.businessEmail)) {
      return "Please enter a valid business email.";
    }

    if (!form.businessPhone.trim()) {
      return "Please enter your business phone.";
    }

    if (!form.division.trim()) {
      return "Please enter your division.";
    }

    if (!form.district.trim()) {
      return "Please enter your district.";
    }

    if (!form.area.trim()) {
      return "Please enter your area.";
    }

    if (!form.fullAddress.trim()) {
      return "Please enter your full business address.";
    }

    if (form.paymentMethod) {
      if (!form.accountHolderName.trim()) {
        return "Please enter the account holder name.";
      }

      if (!form.accountNumber.trim()) {
        return "Please enter the account number.";
      }

      if (!form.accountType) {
        return "Please select the account type.";
      }

      if (
        ["bkash", "nagad"].includes(form.paymentMethod) &&
        !/^01[3-9]\d{8}$/.test(form.accountNumber.trim())
      ) {
        return "Please enter a valid 11-digit mobile banking number.";
      }

      if (form.paymentMethod === "bank") {
        if (!form.bankName.trim()) {
          return "Please enter your bank name.";
        }

        if (!form.branchName.trim()) {
          return "Please enter your bank branch.";
        }
      }
    }

    return "";
  };

  // ==========================================
  // BUILD PAYMENT INFORMATION
  // ==========================================

  const buildPaymentInformation = () => {
    if (!form.paymentMethod) return null;

    const common = {
      accountHolderName: form.accountHolderName.trim(),
      accountNumber: form.accountNumber.trim(),
      accountType: form.accountType,
    };

    if (form.paymentMethod === "bkash") {
      return {
        paymentMethod: "bkash",
        bkash: common,
      };
    }

    if (form.paymentMethod === "nagad") {
      return {
        paymentMethod: "nagad",
        nagad: common,
      };
    }

    if (form.paymentMethod === "bank") {
      return {
        paymentMethod: "bank",
        bank: {
          ...common,
          bankName: form.bankName.trim(),
          branchName: form.branchName.trim(),
          routingNumber: form.routingNumber.trim(),
        },
      };
    }

    return null;
  };

  // ==========================================
  // SUBMIT APPLICATION
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();

      formData.append("storeName", form.storeName.trim());
      formData.append("storeLogo", logo);

      formData.append(
        "storeDescription",
        form.storeDescription.trim()
      );

      formData.append("businessType", form.businessType);
      formData.append("businessEmail", form.businessEmail.trim());
      formData.append("businessPhone", form.businessPhone.trim());

      const businessAddress = {
        division: form.division.trim(),
        district: form.district.trim(),
        area: form.area.trim(),
        fullAddress: form.fullAddress.trim(),
        postalCode: form.postalCode.trim(),
      };

      formData.append(
        "businessAddress",
        JSON.stringify(businessAddress)
      );

      const paymentInformation = buildPaymentInformation();

      if (paymentInformation) {
        formData.append(
          "paymentInformation",
          JSON.stringify(paymentInformation)
        );
      }

      const response = await axios.post(
        `${API_URL}/apply`,
        formData,
        {
          withCredentials: true,
        }
      );

      if (response.data?.success) {
        setSuccess(
          response.data.message ||
            "Your merchant application has been submitted successfully."
        );

        setApplicationStatus("pending");

        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setError(
          response.data?.message ||
            "Application submission failed."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Something went wrong. Please try again."
      );

      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9f7]">
        <div className="text-center">
          <Loader2
            size={38}
            className="mx-auto animate-spin text-[#6b3b0a]"
          />
          <p className="mt-4 text-sm text-gray-500">
            Checking your merchant application...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // PENDING SCREEN
  // ==========================================

  if (applicationStatus === "pending") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9f7] px-4 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm md:p-10">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-50">
            <AlertCircle size={40} className="text-amber-700" />
          </div>

          <h1 className="mt-6 text-2xl font-bold text-gray-900">
            Application Under Review
          </h1>

          <p className="mt-3 text-sm leading-7 text-gray-500">
            Your merchant application has been submitted successfully.
            Our administration team will review your information.
          </p>

          <div className="mt-7 rounded-2xl border border-amber-100 bg-amber-50 p-4">
            <p className="font-semibold text-amber-800">
              Application Status: Pending
            </p>
          </div>

          <Link
            href="/account"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#6b3b0a] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#512b07]"
          >
            <ArrowLeft size={17} />
            Back to My Account
          </Link>
        </div>
      </div>
    );
  }

  // ==========================================
  // APPROVED SCREEN
  // ==========================================

  if (applicationStatus === "approved") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9f7] px-4 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-50">
            <CheckCircle2 size={44} className="text-green-600" />
          </div>

          <h1 className="mt-6 text-2xl font-bold text-gray-900">
            You are a Merchant!
          </h1>

          <p className="mt-3 text-sm text-gray-500">
            Congratulations! Your merchant application has been approved.
          </p>

          <Link
            href="/merchant"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#6b3b0a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#512b07]"
          >
            Go to Merchant Dashboard
            <ChevronRight size={18} />
          </Link>
        </div>
      </div>
    );
  }

  // ==========================================
  // REUSABLE SECTION HEADER
  // ==========================================

  const SectionHeader = ({ icon: Icon, title, subtitle }) => (
    <div className="mb-7 flex items-start gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f7efe6]">
        <Icon size={22} className="text-[#6b3b0a]" />
      </div>

      <div>
        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-xs leading-5 text-gray-500">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );

  // ==========================================
  // MAIN PAGE
  // ==========================================

  return (
    <div className="min-h-screen bg-[#faf9f7] px-4 py-8 md:px-8 md:py-12">
      <div className="mx-auto max-w-5xl">

        {/* BACK LINK */}

        <Link
          href="/account"
          className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#6b3b0a]"
        >
          <ArrowLeft size={17} />
          Back to My Account
        </Link>

        {/* PAGE HEADER */}

        <div className="relative mb-7 overflow-hidden rounded-3xl bg-[#6b3b0a] p-7 text-white md:p-10">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <Store size={30} />
            </div>

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200">
              Dazzle Partner Program
            </p>

            <h1 className="mt-3 text-3xl font-bold md:text-4xl">
              Become a Seller
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-amber-100">
              Start selling with Dazzle. Complete your shop information
              and submit your application for verification.
            </p>
          </div>

          <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full border-[35px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-28 right-24 h-64 w-64 rounded-full border-[30px] border-white/5" />
        </div>

        {/* ALERT */}

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-700">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
            <p className="text-sm">{success}</p>
          </div>
        )}

        {/* REJECTION MESSAGE */}

        {applicationStatus === "rejected" && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5">
            <div className="flex items-center gap-2 font-bold text-red-800">
              <AlertCircle size={19} />
              Previous Application Rejected
            </div>

            <p className="mt-2 text-sm leading-6 text-red-700">
              {rejectionReason ||
                "Please review your information and submit again."}
            </p>

            <p className="mt-2 text-xs text-red-600">
              Update your information and submit a new application.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* ======================================
              SHOP INFORMATION
          ====================================== */}

          <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-8">
            <SectionHeader
              icon={Store}
              title="Shop Information"
              subtitle="Provide your store identity and basic information."
            />

            <div className="grid gap-5 md:grid-cols-2">

              <div className="md:col-span-2">
                <label className={labelClass}>Shop Name *</label>

                <input
                  type="text"
                  name="storeName"
                  value={form.storeName}
                  onChange={handleChange}
                  placeholder="Enter your shop name"
                  className={inputClass}
                  maxLength={100}
                  required
                />
              </div>

              {/* LOGO UPLOAD */}

              <div className="md:col-span-2">
                <label className={labelClass}>Shop Logo *</label>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoChange}
                  className="hidden"
                />

                {logoPreview ? (
                  <div className="flex flex-col items-start gap-4 rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:flex-row sm:items-center">
                    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white">
                      <img
                        src={logoPreview}
                        alt="Shop logo preview"
                        className="h-full w-full object-contain p-2"
                      />

                      <button
                        type="button"
                        onClick={removeLogo}
                        className="absolute right-1 top-1 rounded-full bg-red-600 p-1.5 text-white transition hover:bg-red-700"
                        aria-label="Remove logo"
                      >
                        <X size={15} />
                      </button>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        Logo selected successfully
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {logo?.name}
                      </p>

                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="mt-3 text-xs font-semibold text-[#6b3b0a] hover:underline"
                      >
                        Change Logo
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 px-5 py-10 transition hover:border-[#6b3b0a] hover:bg-amber-50/30"
                  >
                    <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f7efe6]">
                      <ImagePlus size={28} className="text-[#6b3b0a]" />
                    </div>

                    <span className="text-sm font-semibold text-gray-700">
                      Upload Shop Logo
                    </span>

                    <span className="mt-2 text-xs text-gray-400">
                      JPG, PNG or WEBP · Maximum 2 MB
                    </span>
                  </button>
                )}
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>
                  Shop Description *
                </label>

                <textarea
                  name="storeDescription"
                  value={form.storeDescription}
                  onChange={handleChange}
                  rows={4}
                  maxLength={1000}
                  placeholder="Tell customers about your shop, products and services..."
                  className={`${inputClass} resize-none`}
                  required
                />

                <p className="mt-1 text-right text-xs text-gray-400">
                  {form.storeDescription.length}/1000
                </p>
              </div>

              <div>
                <label className={labelClass}>Business Type *</label>

                <select
                  name="businessType"
                  value={form.businessType}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="individual">Individual</option>
                  <option value="sole_proprietorship">
                    Sole Proprietorship
                  </option>
                  <option value="partnership">Partnership</option>
                  <option value="company">Company</option>
                  <option value="other">Other</option>
                </select>
              </div>

            </div>
          </section>

          {/* ======================================
              CONTACT INFORMATION
          ====================================== */}

          <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-8">
            <SectionHeader
              icon={Phone}
              title="Business Contact Information"
              subtitle="Contact information used for merchant communication."
            />

            <div className="grid gap-5 md:grid-cols-2">

              <div>
                <label className={labelClass}>Business Email *</label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-3.5 text-gray-400"
                  />

                  <input
                    type="email"
                    name="businessEmail"
                    value={form.businessEmail}
                    onChange={handleChange}
                    placeholder="business@example.com"
                    className={`${inputClass} pl-11`}
                    required
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Business Phone *</label>

                <div className="relative">
                  <Phone
                    size={18}
                    className="absolute left-4 top-3.5 text-gray-400"
                  />

                  <input
                    type="tel"
                    name="businessPhone"
                    value={form.businessPhone}
                    onChange={handleChange}
                    placeholder="01XXXXXXXXX"
                    className={`${inputClass} pl-11`}
                    required
                  />
                </div>
              </div>

            </div>
          </section>

          {/* ======================================
              BUSINESS ADDRESS
          ====================================== */}

          <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-8">
            <SectionHeader
              icon={MapPin}
              title="Business Address"
              subtitle="Enter your physical business location."
            />

            <div className="grid gap-5 md:grid-cols-2">

              {[
                {
                  name: "division",
                  label: "Division",
                  placeholder: "Enter division",
                  required: true,
                },
                {
                  name: "district",
                  label: "District",
                  placeholder: "Enter district",
                  required: true,
                },
                {
                  name: "area",
                  label: "Area",
                  placeholder: "Enter area",
                  required: true,
                },
                {
                  name: "postalCode",
                  label: "Postal Code",
                  placeholder: "Enter postal code",
                  required: false,
                },
              ].map((item) => (
                <div key={item.name}>
                  <label className={labelClass}>
                    {item.label} {item.required && "*"}
                  </label>

                  <input
                    type="text"
                    name={item.name}
                    value={form[item.name]}
                    onChange={handleChange}
                    placeholder={item.placeholder}
                    className={inputClass}
                    required={item.required}
                  />
                </div>
              ))}

              <div className="md:col-span-2">
                <label className={labelClass}>Full Address *</label>

                <textarea
                  name="fullAddress"
                  value={form.fullAddress}
                  onChange={handleChange}
                  rows={3}
                  placeholder="House, road, area and other address details..."
                  className={`${inputClass} resize-none`}
                  required
                />
              </div>

            </div>
          </section>

          {/* ======================================
              PAYMENT INFORMATION
          ====================================== */}

          <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-8">
            <SectionHeader
              icon={CreditCard}
              title="Payment Information"
              subtitle="Provide your payment account details for future merchant settlements."
            />

            <div className="mb-5 rounded-xl border border-amber-100 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  size={20}
                  className="mt-0.5 shrink-0 text-[#6b3b0a]"
                />

                <p className="text-xs leading-6 text-amber-900">
                  Make sure your payment account information is correct.
                  Your information will be used for merchant verification
                  and settlement purposes.
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">

              {/* PAYMENT METHOD */}

              <div className="md:col-span-2">
                <label className={labelClass}>Payment Method</label>

                <select
                  name="paymentMethod"
                  value={form.paymentMethod}
                  onChange={handlePaymentMethodChange}
                  className={inputClass}
                >
                  <option value="">Select payment method (Optional)</option>
                  <option value="bkash">bKash</option>
                  <option value="nagad">Nagad</option>
                  <option value="bank">Bank Account</option>
                </select>
              </div>

              {form.paymentMethod && (
                <>
                  {/* ACCOUNT HOLDER */}

                  <div>
                    <label className={labelClass}>
                      Account Holder Name *
                    </label>

                    <input
                      type="text"
                      name="accountHolderName"
                      value={form.accountHolderName}
                      onChange={handleChange}
                      placeholder="Enter account holder name"
                      className={inputClass}
                      required
                    />
                  </div>

                  {/* ACCOUNT NUMBER */}

                  <div>
                    <label className={labelClass}>
                      {form.paymentMethod === "bank"
                        ? "Bank Account Number *"
                        : "Mobile Account Number *"}
                    </label>

                    <input
                      type="text"
                      name="accountNumber"
                      value={form.accountNumber}
                      onChange={handleChange}
                      placeholder={
                        form.paymentMethod === "bank"
                          ? "Enter bank account number"
                          : "01XXXXXXXXX"
                      }
                      className={inputClass}
                      required
                    />
                  </div>

                  {/* ACCOUNT TYPE */}

                  <div>
                    <label className={labelClass}>Account Type *</label>

                    <select
                      name="accountType"
                      value={form.accountType}
                      onChange={handleChange}
                      className={inputClass}
                      required
                    >
                      <option value="">Select account type</option>

                      {form.paymentMethod === "bank" ? (
                        <>
                          <option value="savings">Savings</option>
                          <option value="current">Current</option>
                        </>
                      ) : (
                        <>
                          <option value="personal">Personal</option>
                          <option value="merchant">Merchant</option>
                        </>
                      )}
                    </select>
                  </div>

                  {/* BANK FIELDS */}

                  {form.paymentMethod === "bank" && (
                    <>
                      <div>
                        <label className={labelClass}>Bank Name *</label>

                        <input
                          type="text"
                          name="bankName"
                          value={form.bankName}
                          onChange={handleChange}
                          placeholder="Enter bank name"
                          className={inputClass}
                          required
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Branch Name *</label>

                        <input
                          type="text"
                          name="branchName"
                          value={form.branchName}
                          onChange={handleChange}
                          placeholder="Enter branch name"
                          className={inputClass}
                          required
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          Routing Number
                        </label>

                        <input
                          type="text"
                          name="routingNumber"
                          value={form.routingNumber}
                          onChange={handleChange}
                          placeholder="Enter routing number"
                          className={inputClass}
                        />
                      </div>
                    </>
                  )}
                </>
              )}

            </div>

            {!form.paymentMethod && (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
                <Wallet size={21} className="text-gray-400" />

                <p className="text-xs leading-5 text-gray-500">
                  You can leave this section empty if you do not
                  want to provide payment information right now.
                </p>
              </div>
            )}

            {form.paymentMethod === "bank" && (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
                <Landmark size={21} className="text-gray-500" />

                <p className="text-xs leading-5 text-gray-500">
                  Ensure that the bank account holder name matches
                  your submitted business information.
                </p>
              </div>
            )}
          </section>

          {/* ======================================
              AGREEMENT & SUBMIT
          ====================================== */}

          <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-8">

            <div className="mb-6 flex items-start gap-3">
              <input
                type="checkbox"
                id="agreement"
                required
                className="mt-1 h-4 w-4 accent-[#6b3b0a]"
              />

              <label
                htmlFor="agreement"
                className="cursor-pointer text-sm leading-6 text-gray-600"
              >
                I confirm that the information provided is accurate
                and I agree to follow Dazzle merchant policies.
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] px-6 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#512b07] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Submitting Application...
                </>
              ) : (
                <>
                  <Building2 size={20} />
                  Submit Merchant Application
                </>
              )}
            </button>

            <div className="mt-5 flex items-center justify-center gap-2 text-center">
              <ShieldCheck size={15} className="text-gray-400" />

              <p className="text-xs text-gray-400">
                Your application will be reviewed by the Dazzle administration team.
              </p>
            </div>
          </section>

        </form>

        {/* FOOTER */}

        <div className="py-8 text-center">
          <p className="text-xs text-gray-400">
            © {new Date().getFullYear()} Dazzle. Merchant Partner Program.
          </p>
        </div>

      </div>
    </div>
  );
}
