
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState } from "react";

import {
  Video,
  Plus,
  Search,
  Upload,
  Trash2,
  Edit3,
  Save,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Package,
  ShoppingBag,
  Image as ImageIcon,
  Film,
  Eye,
  EyeOff,
  X,
  Link2,
  Layers,
  Clapperboard,
  CirclePlay,
  FileVideo,
  ImagePlus,
  Check,
  GripVertical,
  Sparkles,
  SearchX,
  ArrowUpRight,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const RAW_API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api";

const API = RAW_API.replace(/\/+$/, "");

const BASE = API.endsWith("/api")
  ? `${API}/reel`
  : `${API}/api/reel`;

// ==========================================
// API REQUEST
// ==========================================

async function reelApi(path = "", options = {}) {
  const isForm =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: {
      ...(isForm || !options.body
        ? {}
        : { "Content-Type": "application/json" }),
      ...options.headers,
    },
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(json.message || "Request failed");
  }

  return json.data;
}

// ==========================================
// HELPERS
// ==========================================

const asList = (data) => {
  if (!Array.isArray(data)) {
    throw new Error(
      "সার্ভার থেকে reel list আসেনি। API path চেক করুন।"
    );
  }

  return data;
};

const asProducts = (data) => {
  const ok =
    Array.isArray(data) &&
    data.every(
      (p) =>
        Array.isArray(p.variants) &&
        Array.isArray(p.images)
    );

  if (!ok) {
    throw new Error(
      "ভুল search response। Route-এ searchReelProducts বসান।"
    );
  }

  return data;
};

const getMoney = (value) =>
  `৳${Number(value || 0).toLocaleString("en-IN")}`;

const tooBig = (file) =>
  file && file.size > 100 * 1024 * 1024;

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-amber-600 focus:ring-4 focus:ring-amber-600/10";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40";

const primaryClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#522b05] disabled:cursor-not-allowed disabled:opacity-50";

// ==========================================
// SMALL COMPONENTS
// ==========================================

function SectionHeading({
  icon: Icon,
  title,
  description,
  right,
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
          <Icon size={21} />
        </div>

        <div>
          <h2 className="text-base font-extrabold text-gray-900">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-xs leading-5 text-gray-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {right}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    purple: "bg-purple-50 text-purple-700",
  };

  return (
    <div className="group rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md md:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-gray-500">
            {label}
          </p>

          <p className="mt-2 text-2xl font-extrabold tracking-tight text-gray-900">
            {value}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
            colors[color]
          }`}
        >
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-gray-100 text-gray-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-gray-400"
        }`}
      />

      {active ? "Published" : "Hidden"}
    </span>
  );
}

function EmptyState({
  icon: Icon = SearchX,
  title,
  description,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-5 py-12 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-gray-400 shadow-sm">
        <Icon size={28} />
      </div>

      <h3 className="text-sm font-bold text-gray-800">
        {title}
      </h3>

      {description && (
        <p className="mt-1 max-w-sm text-xs leading-5 text-gray-500">
          {description}
        </p>
      )}
    </div>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function AdminReelsPage() {
  // ==========================================
  // STATES
  // ==========================================

  const [reels, setReels] = useState([]);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);

  const [product, setProduct] = useState(null);
  const [variantId, setVariantId] = useState("");
  const [productImage, setProductImage] = useState("");

  const [video, setVideo] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);

  const [formKey, setFormKey] = useState(0);

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  // ==========================================
  // NOTIFICATION
  // ==========================================

  const notify = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  // ==========================================
  // LOAD REELS
  // ==========================================

  const loadReels = async () => {
    try {
      setLoading(true);

      const data = await reelApi("/admin/getAdminReels");

      setReels(asList(data));
      setMessage("");
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReels();
  }, []);

  // ==========================================
  // PRODUCT SEARCH
  // ==========================================

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    let stale = false;

    const timer = setTimeout(() => {
      reelApi(
        `/admin/search?q=${encodeURIComponent(query.trim())}`
      )
        .then((data) => {
          if (!stale) {
            setResults(asProducts(data));
          }
        })
        .catch((error) => {
          if (stale) return;

          setResults([]);
          notify(error.message, "error");
        });
    }, 350);

    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query]);

  // ==========================================
  // SELECTED VARIANT
  // ==========================================

  const variant = useMemo(
    () =>
      product?.variants?.find(
        (item) => item._id === variantId
      ),
    [product, variantId]
  );

  const preview =
    productImage ||
    variant?.image ||
    product?.image ||
    product?.images?.[0] ||
    "";

  // ==========================================
  // SELECT PRODUCT
  // ==========================================

  const pickProduct = (item) => {
    setProduct(item);
    setVariantId("");
    setProductImage("");
    setQuery("");
    setResults([]);
  };

  // ==========================================
  // RUN TASK
  // ==========================================

  const run = async (
    task,
    success,
    working = "Please wait..."
  ) => {
    if (busy) return;

    setBusy(true);
    notify(working, "loading");

    try {
      await task();
      notify(success, "success");
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setBusy(false);
    }
  };

  // ==========================================
  // ADD REEL
  // ==========================================

  const addReel = (event) => {
    event.preventDefault();

    if (!product) {
      return notify(
        "আগে একটি Product Select করুন।",
        "error"
      );
    }

    if (!video) {
      return notify(
        "একটি Video নির্বাচন করুন।",
        "error"
      );
    }

    if (!video.type.startsWith("video/")) {
      return notify(
        "সঠিক Video File নির্বাচন করুন।",
        "error"
      );
    }

    if (tooBig(video)) {
      return notify(
        "ভিডিও 100MB-এর কম হতে হবে।",
        "error"
      );
    }

    run(
      async () => {
        const form = new FormData();

        form.append("product", product._id);
        form.append("variantId", variantId);
        form.append("productImage", productImage);
        form.append("video", video);

        if (thumbnail) {
          form.append("thumbnail", thumbnail);
        }

        const data = await reelApi(
          "/admin/addReel",
          {
            method: "POST",
            body: form,
          }
        );

        setReels(asList(data));

        setProduct(null);
        setVariantId("");
        setProductImage("");
        setVideo(null);
        setThumbnail(null);
        setQuery("");
        setResults([]);

        setFormKey((key) => key + 1);
      },
      "Reel সফলভাবে Add হয়েছে ✓",
      "Video Upload হচ্ছে... পেজ বন্ধ করবেন না।"
    );
  };

  // ==========================================
  // UPDATE REEL
  // ==========================================

  const updateReel = (id, fields) => {
    if (tooBig(fields.video)) {
      return notify(
        "ভিডিও 100MB-এর কম হতে হবে।",
        "error"
      );
    }

    run(
      async () => {
        const form = new FormData();

        Object.entries(fields).forEach(([key, value]) => {
          form.append(key, value);
        });

        const data = await reelApi(
          `/updateReel/${id}`,
          {
            method: "PUT",
            body: form,
          }
        );

        setReels(asList(data));
      },
      "Reel successfully updated ✓",
      "Updating..."
    );
  };

  // ==========================================
  // MOVE REEL
  // ==========================================

  const moveReel = (from, to) => {
    if (to < 0 || to >= reels.length) return;

    run(
      async () => {
        const ids = reels.map((item) => item._id);

        [ids[from], ids[to]] = [
          ids[to],
          ids[from],
        ];

        const data = await reelApi(
          "/admin/order",
          {
            method: "PUT",
            body: JSON.stringify({ ids }),
          }
        );

        setReels(asList(data));
      },
      "Reel order updated ✓",
      "Updating order..."
    );
  };

  // ==========================================
  // DELETE REEL
  // ==========================================

  const deleteReel = (id) => {
    if (!window.confirm("এই রিলটি মুছে ফেলবেন?")) {
      return;
    }

    run(
      async () => {
        const data = await reelApi(
          `/deleteReel/${id}`,
          {
            method: "DELETE",
          }
        );

        setReels(asList(data));
      },
      "Reel deleted successfully."
    );
  };

  // ==========================================
  // FILE BUTTON
  // ==========================================

  const fileButton = (label, accept, onPick, icon = Upload) => {
    const Icon = icon;

    return (
      <label
        className={`${buttonClass} cursor-pointer`}
      >
        <Icon size={14} />
        {label}

        <input
          type="file"
          hidden
          accept={accept}
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];

            if (file) onPick(file);

            event.target.value = "";
          }}
        />
      </label>
    );
  };

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f7f9]">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <Loader2
              size={30}
              className="animate-spin"
            />
          </div>

          <h2 className="text-sm font-extrabold text-gray-900">
            Loading Clip to Cart
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            Please wait while we load your reels...
          </p>
        </div>
      </main>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#f7f7f9] text-gray-900">

      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-7">

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6b3b0a] text-white shadow-lg shadow-amber-900/10">
              <Clapperboard size={24} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-gray-950">
                  Clip to Cart
                </h1>

                <span className="rounded-md bg-amber-50 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-amber-800">
                  Admin
                </span>
              </div>

              <p className="text-[11px] text-gray-500">
                Dazzle · Reel Management System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadReels}
              disabled={busy}
              className={buttonClass}
            >
              <RefreshCw size={15} />
              <span className="hidden sm:inline">
                Refresh
              </span>
            </button>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className={buttonClass}
            >
              <Eye size={15} />
              <span className="hidden sm:inline">
                View Store
              </span>
              <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] space-y-7 px-4 py-6 md:px-7 md:py-8">

        {/* PAGE INTRO */}

        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-gray-400">
              <ShoppingBag size={14} />
              Dashboard
              <span>/</span>
              <span className="text-amber-800">
                Reel Management
              </span>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-gray-950 md:text-3xl">
              Reel Management
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
              Create shoppable product videos, manage reel
              visibility and organize your video collection.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs font-semibold text-gray-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Reel System Active
          </div>
        </section>

        {/* NOTIFICATION */}

        {message && (
          <div
            className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
              messageType === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : messageType === "loading"
                  ? "border-blue-200 bg-blue-50 text-blue-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {messageType === "error" ? (
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
            ) : messageType === "loading" ? (
              <Loader2 size={19} className="mt-0.5 shrink-0 animate-spin" />
            ) : (
              <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            )}

            <p className="flex-1 font-medium">
              {message}
            </p>

            <button
              type="button"
              onClick={() => setMessage("")}
              className="opacity-60 hover:opacity-100"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard
            icon={Video}
            label="Total Reels"
            value={reels.length}
            color="amber"
          />

          <StatCard
            icon={Eye}
            label="Published Reels"
            value={reels.filter((r) => r.isActive !== false).length}
            color="green"
          />

          <StatCard
            icon={EyeOff}
            label="Hidden Reels"
            value={reels.filter((r) => r.isActive === false).length}
            color="blue"
          />

          <StatCard
            icon={Package}
            label="Linked Products"
            value={reels.filter((r) => r.product?._id).length}
            color="purple"
          />
        </section>

        {/* ADD REEL FORM */}

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

          <div className="border-b border-gray-100 bg-gradient-to-r from-amber-50/80 to-white px-5 py-5 md:px-6">
            <SectionHeading
              icon={Plus}
              title="Create New Reel"
              description="Select a product, choose a video and publish your shoppable reel."
              right={
                <span className="hidden items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[10px] font-bold text-amber-800 shadow-sm sm:flex">
                  <Sparkles size={13} />
                  New Content
                </span>
              }
            />
          </div>

          <form
            onSubmit={addReel}
            className="space-y-6 p-5 md:p-6"
          >

            {/* PRODUCT SELECTION */}

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                    <ShoppingBag size={17} className="text-amber-700" />
                    Select Product
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    Choose the product connected to this reel.
                  </p>
                </div>

                {product && (
                  <StatusBadge active={true} />
                )}
              </div>

              {product ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white p-2">
                      {preview ? (
                        <img
                          src={preview}
                          alt={product.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Package size={28} className="text-gray-300" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                        Selected Product
                      </p>

                      <h4 className="mt-1 text-sm font-extrabold text-gray-900">
                        {product.name}
                      </h4>

                      <p className="mt-2 text-lg font-extrabold text-amber-800">
                        {getMoney(variant?.price ?? product.price)}
                      </p>

                      <p className="mt-1 text-[11px] text-gray-500">
                        SKU: {product.sku || "N/A"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => pickProduct(null)}
                      className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 transition hover:bg-gray-100"
                    >
                      <X size={14} />
                      Change Product
                    </button>
                  </div>

                  {/* VARIANT */}

                  {product.variants?.length > 0 && (
                    <div className="mt-5 border-t border-amber-200/70 pt-4">
                      <label className="mb-2 block text-xs font-bold text-gray-700">
                        Select Product Variant
                      </label>

                      <select
                        className={inputClass}
                        value={variantId}
                        onChange={(event) => {
                          setVariantId(event.target.value);
                          setProductImage("");
                        }}
                      >
                        <option value="">
                          পুরো প্রোডাক্ট (নির্দিষ্ট নয়)
                        </option>

                        {product.variants.map((item, index) => (
                          <option
                            key={item._id}
                            value={item._id}
                          >
                            {item.label || `Variant ${index + 1}`}
                            {" - "}
                            {getMoney(item.price)}
                            {item.stock > 0 ? "" : " (Out of stock)"}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* PRODUCT IMAGES */}

                  {product.images?.length > 1 && (
                    <div className="mt-4 border-t border-amber-200/70 pt-4">
                      <p className="mb-3 text-xs font-bold text-gray-700">
                        Choose Product Image
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {product.images.map((src, index) => (
                          <button
                            type="button"
                            key={`${src}-${index}`}
                            onClick={() => setProductImage(src)}
                            aria-pressed={preview === src}
                            className={`relative flex h-16 w-16 items-center justify-center rounded-xl border-2 bg-white p-1 transition ${
                              preview === src
                                ? "border-amber-600 shadow-sm"
                                : "border-gray-200 hover:border-amber-300"
                            }`}
                          >
                            <img
                              src={src}
                              alt=""
                              className="h-full w-full object-contain"
                            />

                            {preview === src && (
                              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-700 text-white">
                                <Check size={11} />
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50/70 p-4">
                  <div className="relative">
                    <Search
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      className={`${inputClass} pl-11`}
                      placeholder="প্রোডাক্টের নাম বা SKU দিয়ে সার্চ করুন..."
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </div>

                  {query.trim() && (
                    <div className="mt-3 overflow-hidden rounded-xl border border-gray-200 bg-white">
                      {results.length > 0 ? (
                        <div className="max-h-72 divide-y divide-gray-100 overflow-y-auto">
                          {results.map((item) => (
                            <button
                              type="button"
                              key={item._id}
                              onClick={() => pickProduct(item)}
                              className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-amber-50"
                            >
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-white p-1">
                                <img
                                  src={item.image || item.images?.[0] || ""}
                                  alt=""
                                  className="h-full w-full object-contain"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-gray-800">
                                  {item.name}
                                </p>

                                <p className="mt-1 text-[10px] text-gray-400">
                                  SKU: {item.sku || "N/A"}
                                </p>
                              </div>

                              <p className="text-xs font-extrabold text-amber-800">
                                {getMoney(item.price)}
                              </p>

                              <Plus size={17} className="text-amber-700" />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="p-6 text-center">
                          <SearchX
                            size={24}
                            className="mx-auto mb-2 text-gray-300"
                          />

                          <p className="text-xs font-bold text-gray-600">
                            No products found
                          </p>

                          <p className="mt-1 text-[10px] text-gray-400">
                            অন্য নাম বা SKU দিয়ে সার্চ করুন।
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {!query.trim() && (
                    <div className="py-7 text-center">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-gray-400 shadow-sm">
                        <Package size={23} />
                      </div>

                      <p className="text-xs font-bold text-gray-700">
                        No product selected
                      </p>

                      <p className="mt-1 text-[11px] text-gray-400">
                        Search for a product to connect with this reel.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* FILE UPLOAD */}

            <div className="grid gap-5 lg:grid-cols-2">

              {/* VIDEO */}

              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900">
                  <Film size={17} className="text-amber-700" />
                  Reel Video
                </h3>

                <label className="group flex min-h-[230px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-5 text-center transition hover:border-amber-500 hover:bg-amber-50/40">
                  {video ? (
                    <div className="w-full">
                      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                        <FileVideo size={28} />
                      </div>

                      <p className="break-all text-sm font-bold text-gray-800">
                        {video.name}
                      </p>

                      <p className="mt-2 text-xs text-emerald-700">
                        <CheckCircle2 size={13} className="mr-1 inline" />
                        {(video.size / (1024 * 1024)).toFixed(2)} MB selected
                      </p>

                      <span className="mt-3 inline-flex items-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-bold text-amber-800 shadow-sm">
                        <Upload size={13} />
                        Change Video
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-amber-700 shadow-sm transition group-hover:scale-105">
                        <Upload size={28} />
                      </div>

                      <p className="text-sm font-extrabold text-gray-800">
                        Click to upload video
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        MP4, WEBM or MOV · Maximum 100MB
                      </p>

                      <p className="mt-4 rounded-lg bg-white px-3 py-2 text-[10px] font-bold text-gray-500 shadow-sm">
                        Recommended: 9:16 Portrait
                      </p>
                    </>
                  )}

                  <input
                    key={`video-${formKey}`}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    disabled={busy}
                    onChange={(event) => {
                      const file = event.target.files?.[0];

                      if (!file) return;

                      if (!file.type.startsWith("video/")) {
                        notify("সঠিক ভিডিও নির্বাচন করুন।", "error");
                        return;
                      }

                      if (tooBig(file)) {
                        notify("ভিডিও 100MB-এর কম হতে হবে।", "error");
                        return;
                      }

                      setVideo(file);
                      setMessage("");
                    }}
                  />
                </label>
              </div>

              {/* THUMBNAIL */}

              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900">
                  <ImageIcon size={17} className="text-amber-700" />
                  Cover Image
                </h3>

                <label className="group flex min-h-[230px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-5 text-center transition hover:border-amber-500 hover:bg-amber-50/40">
                  {thumbnail ? (
                    <div>
                      <img
                        src={URL.createObjectURL(thumbnail)}
                        alt="Cover preview"
                        className="mx-auto h-32 w-32 rounded-xl border border-gray-200 bg-white object-contain p-1"
                      />

                      <p className="mt-3 max-w-xs truncate text-xs font-bold text-gray-800">
                        {thumbnail.name}
                      </p>

                      <p className="mt-1 text-[10px] text-emerald-700">
                        Cover image selected
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-amber-700 shadow-sm transition group-hover:scale-105">
                        <ImagePlus size={28} />
                      </div>

                      <p className="text-sm font-extrabold text-gray-800">
                        Upload cover image
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        JPG, PNG or WEBP
                      </p>

                      <p className="mt-4 rounded-lg bg-white px-3 py-2 text-[10px] font-bold text-gray-500 shadow-sm">
                        Optional · Auto generated if empty
                      </p>
                    </>
                  )}

                  <input
                    key={`thumbnail-${formKey}`}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={busy}
                    onChange={(event) => {
                      const file = event.target.files?.[0];

                      if (file) {
                        setThumbnail(file);
                        setMessage("");
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            {/* SUBMIT */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5">
              <div>
                <p className="text-xs font-bold text-gray-800">
                  Ready to publish?
                </p>

                <p className="mt-1 text-[11px] text-gray-400">
                  Product এবং Video দুটোই নির্বাচন করতে হবে।
                </p>
              </div>

              <button
                type="submit"
                disabled={busy || !product || !video}
                className={primaryClass}
              >
                {busy ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Plus size={17} />
                )}

                {busy ? "Uploading..." : "Publish Reel"}
              </button>
            </div>
          </form>
        </section>

        {/* ALL REELS */}

        <section className="space-y-5">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionHeading
              icon={Layers}
              title="All Reels"
              description="Manage your published and unpublished product videos."
              right={
                <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-extrabold text-amber-800">
                  {reels.length} Total
                </span>
              }
            />
          </div>

          {reels.length === 0 ? (
            <EmptyState
              icon={Clapperboard}
              title="No reels available"
              description="Create your first shoppable reel using the form above."
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

              {reels.map((reel, index) => (
                <article
                  key={reel._id}
                  className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg"
                >

                  {/* VIDEO PREVIEW */}

                  <div className="relative overflow-hidden bg-black">
                    <video
                      key={reel.video}
                      src={reel.video}
                      poster={reel.thumbnail}
                      controls
                      preload="none"
                      playsInline
                      className="aspect-[9/16] max-h-[390px] w-full bg-black object-contain"
                    />

                    <div className="absolute left-3 top-3 pointer-events-none">
                      <span className="rounded-lg bg-black/65 px-3 py-1.5 text-[10px] font-bold text-white backdrop-blur">
                        REEL #{index + 1}
                      </span>
                    </div>

                    <div className="absolute right-3 top-3 pointer-events-none">
                      <StatusBadge active={reel.isActive !== false} />
                    </div>
                  </div>

                  {/* DETAILS */}

                  <div className="space-y-3 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                        {reel.product?.image ? (
                          <img
                            src={reel.product.image}
                            alt=""
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Package size={19} className="text-gray-300" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-xs font-extrabold leading-5 text-gray-900">
                          {reel.product?.name || "Product deleted"}
                        </h3>

                        {reel.product?.variantLabel && (
                          <p className="mt-1 truncate text-[10px] text-gray-500">
                            {reel.product.variantLabel}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* ACTIONS */}

                    <div className="grid grid-cols-2 gap-2 border-t border-gray-100 pt-3">

                      {fileButton(
                        "Video",
                        "video/mp4,video/webm,video/quicktime",
                        (file) =>
                          updateReel(reel._id, { video: file }),
                        Film
                      )}

                      {fileButton(
                        "Cover",
                        "image/jpeg,image/png,image/webp",
                        (file) =>
                          updateReel(reel._id, { thumbnail: file }),
                        ImageIcon
                      )}

                      <button
                        type="button"
                        className={buttonClass}
                        disabled={busy}
                        onClick={() =>
                          updateReel(reel._id, {
                            isActive: !reel.isActive,
                          })
                        }
                      >
                        {reel.isActive ? (
                          <>
                            <EyeOff size={14} />
                            Hide
                          </>
                        ) : (
                          <>
                            <Eye size={14} />
                            Show
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className={buttonClass}
                        disabled={busy || index === 0}
                        onClick={() => moveReel(index, index - 1)}
                      >
                        <ChevronLeft size={15} />
                        Move Up
                      </button>

                      <button
                        type="button"
                        className={buttonClass}
                        disabled={busy || index === reels.length - 1}
                        onClick={() => moveReel(index, index + 1)}
                      >
                        <ChevronRight size={15} />
                        Move Down
                      </button>

                      <button
                        type="button"
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-40"
                        disabled={busy}
                        onClick={() => deleteReel(reel._id)}
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}

            </div>
          )}
        </section>

        {/* FOOTER */}

        <footer className="border-t border-gray-200 pb-5 pt-5 text-center">
          <p className="text-[11px] font-medium text-gray-400">
            Dazzle Admin Panel · Clip to Cart Reel Management
          </p>
        </footer>
      </div>
    </main>
  );
}
