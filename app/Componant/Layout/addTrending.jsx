
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  ExternalLink,
  ImagePlus,
  Layers3,
  Link as LinkIcon,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

const TRENDING_API = `${API_BASE}/trending`;
const PRODUCT_SEARCH_API = `${API_BASE}/products/search/smart`;

// ==========================================
// API FETCH HELPER
// ==========================================

const apiFetch = async (url, options = {}) => {
  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error(`Invalid server response (${response.status})`);
  }

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message || `Request failed (${response.status})`
    );
  }

  return result?.data ?? result;
};

// ==========================================
// CONSTANTS
// ==========================================

const TABS = [
  ["newest", "Newest"],
  ["bestSeller", "Best Seller"],
  ["bestValue", "Best Value"],
];

const BADGES = [
  ["none", "No badge"],
  ["hot", "🔥 Hot Product"],
  ["topSelling", "🛍️ Top Selling"],
  ["highDemand", "👍 High Demand"],
];

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-amber-700 focus:ring-4 focus:ring-amber-700/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#512c07] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50";

const card =
  "rounded-2xl border border-slate-200/80 bg-white shadow-sm";

const label =
  "mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500";

// ==========================================
// HELPERS
// ==========================================

const move = (list, from, to) => {
  const copy = [...list];

  if (
    from < 0 ||
    to < 0 ||
    from >= copy.length ||
    to >= copy.length
  ) {
    return copy;
  }

  const [row] = copy.splice(from, 1);
  copy.splice(to, 0, row);

  return copy;
};

const getProductId = (item) => {
  if (typeof item?.product === "object") {
    return item.product?._id;
  }

  return item?.product;
};

const formatPrice = (price) =>
  Number(price || 0).toLocaleString("en-BD");

const normalizeItems = (items = []) =>
  (Array.isArray(items) ? items : [])
    .filter(
      (item) =>
        item?.product &&
        typeof item.product === "object" &&
        item.product._id
    )
    .map((item) => ({
      ...item,
      tabs: Array.isArray(item.tabs) ? item.tabs : [],
      badge: item.badge || "none",
      isOfficial: Boolean(item.isOfficial),
    }));

const normalizeBanners = (banners = []) =>
  Array.isArray(banners) ? banners : [];

const getErrorMessage = (error) =>
  error?.message || "Something went wrong";

const getProductImage = (product) =>
  product?.image ||
  product?.images?.[0] ||
  product?.thumbnail ||
  "/placeholder.png";

const getBannerPosition = (position) =>
  position === "bottom" ? "Below Trending" : "Above Trending";

// ==========================================
// SMALL COMPONENTS
// ==========================================

function StatCard({ icon: Icon, label: title, value, color }) {
  const colors = {
    amber: "bg-amber-50 text-amber-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-rose-50 text-rose-700",
    blue: "bg-blue-50 text-blue-700",
  };

  return (
    <div className={`${card} p-4`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${colors[color]}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ icon: Icon, title, description, count }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-amber-50 p-2.5 text-amber-800">
          <Icon size={20} />
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-xs text-slate-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {count !== undefined && (
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
          {count}
        </span>
      )}
    </div>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function AdminTrendingPage() {
  // SECTION SETTINGS

  const [settings, setSettings] = useState({
    title: "Trending",
    seeAllLink: "",
    isActive: true,
  });

  // PRODUCTS & BANNERS

  const [items, setItems] = useState([]);
  const [banners, setBanners] = useState([]);

  // PRODUCT SEARCH

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // BANNER FORM

  const [draft, setDraft] = useState({
    file: null,
    link: "",
    alt: "",
    position: "top",
  });

  const [fileKey, setFileKey] = useState(0);
  const [preview, setPreview] = useState("");

  // UI STATES

  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);

  // ==========================================
  // MESSAGE HANDLER
  // ==========================================

  const showMessage = (text, isError = false) => {
    setMessage(text);
    setError(isError);
  };

  // ==========================================
  // LOAD TRENDING DATA
  // ==========================================

  const loadTrending = useCallback(async () => {
    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const data = await apiFetch(
        `${TRENDING_API}/admin/getTrending`
      );

      setSettings({
        title: data?.title || "",
        seeAllLink: data?.seeAllLink || "",
        isActive: data?.isActive ?? true,
      });

      setItems(normalizeItems(data?.items));
      setBanners(normalizeBanners(data?.banners));

      setDirty(false);
      setLoaded(true);
    } catch (err) {
      showMessage(getErrorMessage(err), true);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    loadTrending();
  }, [loadTrending]);

  // ==========================================
  // SMART PRODUCT SEARCH
  // ==========================================

  useEffect(() => {
    const searchText = query.trim();

    if (!searchText) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setSearching(true);

        const response = await fetch(
          `${PRODUCT_SEARCH_API}?q=${encodeURIComponent(searchText)}`,
          {
            method: "GET",
            credentials: "include",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok || result?.success === false) {
          throw new Error(
            result?.message || `Search failed (${response.status})`
          );
        }

        const products = Array.isArray(result.products)
          ? result.products
          : [];

        const formattedProducts = products.map((product) => {
          const price = Number(product.price || 0);
          const discountPrice = Number(product.discountPrice || 0);

          const hasDiscount =
            discountPrice > 0 && discountPrice < price;

          const variants = Array.isArray(product.variants)
            ? product.variants
            : [];

          const stock = variants.length
            ? variants.reduce(
                (total, variant) =>
                  total + Number(variant.stock || 0),
                0
              )
            : Number(product.stock || 0);

          return {
            ...product,
            image: getProductImage(product),
            price: hasDiscount ? discountPrice : price,
            oldPrice: hasDiscount ? price : 0,
            inStock: stock > 0,
          };
        });

        if (!cancelled) {
          setResults(formattedProducts);
        }
      } catch (err) {
        if (err.name !== "AbortError" && !cancelled) {
          setResults([]);
          showMessage(err.message, true);
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // ==========================================
  // COMMON ACTION HANDLER
  // ==========================================

  const run = async (task, successMessage) => {
    if (busy) return;

    setBusy(true);
    setMessage("");
    setError(false);

    try {
      await task();
      showMessage(successMessage);
    } catch (err) {
      showMessage(getErrorMessage(err), true);
    } finally {
      setBusy(false);
    }
  };

  // ==========================================
  // CHANGE SETTINGS
  // ==========================================

  const changeSettings = (patch) => {
    setSettings((prev) => ({
      ...prev,
      ...patch,
    }));

    setDirty(true);
  };

  // ==========================================
  // CHANGE TRENDING PRODUCTS
  // ==========================================

  const changeItems = (nextItems) => {
    setItems(nextItems);
    setDirty(true);
  };

  const patchItem = (index, patch) => {
    changeItems(
      items.map((item, i) =>
        i === index ? { ...item, ...patch } : item
      )
    );
  };

  // ==========================================
  // SAVE TRENDING SECTION
  // ==========================================

  const saveSection = () =>
    run(async () => {
      const payload = {
        title: settings.title,
        seeAllLink: settings.seeAllLink,
        isActive: settings.isActive,

        items: items.map((item) => ({
          product: getProductId(item),
          tabs: item.tabs,
          badge: item.badge,
          isOfficial: item.isOfficial,
        })),
      };

      const data = await apiFetch(
        `${TRENDING_API}/admin/updateTrending`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );

      setItems(normalizeItems(data?.items));

      setSettings({
        title: data?.title ?? settings.title,
        seeAllLink: data?.seeAllLink ?? settings.seeAllLink,
        isActive: data?.isActive ?? settings.isActive,
      });

      setDirty(false);
    }, "Trending section saved successfully ✓");

  // ==========================================
  // ADD BANNER
  // ==========================================

  const addBanner = (e) => {
    e.preventDefault();

    if (busy) return;

    const file = draft.file;

    if (!(file instanceof File)) {
      showMessage("Please select a valid image.", true);
      return;
    }

    if (file.size === 0) {
      showMessage("Selected image is empty.", true);
      return;
    }

    if (!file.type.startsWith("image/")) {
      showMessage("Only image files are allowed.", true);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage("Image size must be less than 5MB.", true);
      return;
    }

    run(async () => {
      const formData = new FormData();

      formData.append("image", file, file.name);
      formData.append("link", draft.link.trim());
      formData.append("alt", draft.alt.trim());
      formData.append("position", draft.position);

      const data = await apiFetch(
        `${TRENDING_API}/admin/banners`,
        {
          method: "POST",
          body: formData,
        }
      );

      const nextBanners = Array.isArray(data)
        ? data
        : data?.banners || [];

      setBanners(normalizeBanners(nextBanners));

      setDraft({
        file: null,
        link: "",
        alt: "",
        position: "top",
      });

      setPreview("");
      setFileKey((prev) => prev + 1);
    }, "Banner added successfully ✓");
  };

  // ==========================================
  // UPDATE BANNER
  // ==========================================

  const updateBanner = (id, fields) =>
    run(async () => {
      const formData = new FormData();

      Object.entries(fields).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, value);
        }
      });

      const data = await apiFetch(
        `${TRENDING_API}/admin/banners/${id}`,
        {
          method: "PUT",
          body: formData,
        }
      );

      setBanners(normalizeBanners(data));
    }, "Banner updated successfully ✓");

  // ==========================================
  // REORDER BANNERS
  // ==========================================

  const reorderBanner = (from, to) =>
    run(async () => {
      const reordered = move(banners, from, to);
      const ids = reordered.map((banner) => banner._id);

      const data = await apiFetch(
        `${TRENDING_API}/admin/banners/order`,
        {
          method: "PUT",
          body: JSON.stringify({ ids }),
        }
      );

      setBanners(normalizeBanners(data));
    }, "Banner order updated ✓");

  // ==========================================
  // DELETE BANNER
  // ==========================================

  const deleteBanner = (id) => {
    if (busy) return;

    if (
      !window.confirm("Are you sure you want to delete this banner?")
    ) {
      return;
    }

    run(async () => {
      const data = await apiFetch(
        `${TRENDING_API}/admin/banners/${id}`,
        {
          method: "DELETE",
        }
      );

      setBanners(normalizeBanners(data));
    }, "Banner deleted successfully ✓");
  };

  // ==========================================
  // SELECTED PRODUCT IDS
  // ==========================================

  const added = useMemo(
    () => new Set(items.map(getProductId)),
    [items]
  );

  const activeBanners = useMemo(
    () => banners.filter((banner) => banner.isActive).length,
    [banners]
  );

  // ==========================================
  // ADD PRODUCT
  // ==========================================

  const addProduct = (product) => {
    if (!product?._id || added.has(product._id)) return;

    changeItems([
      ...items,
      {
        product,
        tabs: ["newest"],
        badge: "none",
        isOfficial: false,
      },
    ]);
  };

  // ==========================================
  // REMOVE PRODUCT
  // ==========================================

  const removeProduct = (index) => {
    changeItems(items.filter((_, i) => i !== index));
  };

  // ==========================================
  // REORDER PRODUCTS
  // ==========================================

  const reorderProduct = (from, to) => {
    changeItems(move(items, from, to));
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <div className="mx-auto max-w-[1450px] space-y-6 p-4 md:p-6 lg:p-8">

        {/* ================================== */}
        {/* HEADER */}
        {/* ================================== */}

        <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-[#6b3b0a] p-3.5 text-white shadow-lg shadow-amber-900/15">
              <TrendingUp size={27} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">
                  Trending Management
                </h1>

                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Admin Panel
                </span>
              </div>

              <p className="mt-1.5 text-sm text-slate-500">
                Manage trending products, promotional banners and section settings.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadTrending}
              disabled={busy}
              className={btn}
            >
              <RefreshCw
                size={15}
                className={busy ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              className={primary}
              disabled={busy || !loaded || !dirty}
              onClick={saveSection}
            >
              {busy ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Check size={16} />
              )}
              Save Changes
            </button>
          </div>
        </header>

        {/* ================================== */}
        {/* NOTIFICATION */}
        {/* ================================== */}

        {message && (
          <div
            className={`flex items-start gap-3 rounded-xl border p-3.5 ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {error ? (
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            )}

            <p className="flex-1 text-sm font-medium">
              {message}
            </p>

            <button
              type="button"
              onClick={() => setMessage("")}
              className="opacity-60 transition hover:opacity-100"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* ================================== */}
        {/* LOADING */}
        {/* ================================== */}

        {!loaded && (
          <div className={`${card} flex flex-col items-center justify-center p-12 text-center`}>
            {error ? (
              <>
                <div className="rounded-2xl bg-red-50 p-4 text-red-600">
                  <AlertCircle size={30} />
                </div>

                <h3 className="mt-4 font-bold text-slate-900">
                  Unable to load Trending
                </h3>

                <p className="mt-1 max-w-md text-sm text-slate-500">
                  {message || "Something went wrong while loading data."}
                </p>

                <button
                  type="button"
                  className={`${primary} mt-5`}
                  onClick={loadTrending}
                  disabled={busy}
                >
                  <RefreshCw size={16} />
                  Try Again
                </button>
              </>
            ) : (
              <>
                <Loader2
                  size={32}
                  className="animate-spin text-amber-700"
                />
                <p className="mt-4 text-sm font-medium text-slate-500">
                  Loading trending management...
                </p>
              </>
            )}
          </div>
        )}

        {loaded && (
          <>
            {/* ================================== */}
            {/* STATISTICS */}
            {/* ================================== */}

            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard
                icon={ShoppingBag}
                label="Trending Products"
                value={items.length}
                color="amber"
              />

              <StatCard
                icon={ImagePlus}
                label="Total Banners"
                value={banners.length}
                color="blue"
              />

              <StatCard
                icon={Eye}
                label="Active Banners"
                value={activeBanners}
                color="green"
              />

              <StatCard
                icon={Activity}
                label="Hidden Banners"
                value={banners.length - activeBanners}
                color="red"
              />
            </section>

            {/* ================================== */}
            {/* SECTION SETTINGS */}
            {/* ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Settings2}
                  title="Section Settings"
                  description="Configure your Trending section appearance and visibility."
                />
              </div>

              <div className="grid gap-5 p-5 md:grid-cols-2 lg:grid-cols-3">
                <label>
                  <span className={label}>Section Title</span>

                  <input
                    className={input}
                    value={settings.title}
                    onChange={(e) =>
                      changeSettings({ title: e.target.value })
                    }
                    placeholder="Trending"
                  />
                </label>

                <label>
                  <span className={label}>See All Link</span>

                  <div className="relative">
                    <LinkIcon
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      className={`${input} pl-9`}
                      value={settings.seeAllLink}
                      onChange={(e) =>
                        changeSettings({ seeAllLink: e.target.value })
                      }
                      placeholder="/trending"
                    />
                  </div>
                </label>

                <div>
                  <span className={label}>Section Visibility</span>

                  <button
                    type="button"
                    onClick={() =>
                      changeSettings({
                        isActive: !settings.isActive,
                      })
                    }
                    className={`flex w-full items-center justify-between rounded-xl border p-3 transition ${
                      settings.isActive
                        ? "border-emerald-200 bg-emerald-50"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      {settings.isActive ? (
                        <Eye size={17} className="text-emerald-600" />
                      ) : (
                        <EyeOff size={17} className="text-slate-400" />
                      )}

                      {settings.isActive
                        ? "Visible on Storefront"
                        : "Hidden from Storefront"}
                    </span>

                    <span
                      className={`h-5 w-9 rounded-full p-0.5 transition ${
                        settings.isActive
                          ? "bg-emerald-500"
                          : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-white shadow transition ${
                          settings.isActive ? "translate-x-4" : ""
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                <p className="text-xs text-slate-500">
                  Changes to section settings are saved with the Save Changes button.
                </p>

                {dirty && (
                  <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-amber-700">
                    <AlertCircle size={14} />
                    Unsaved
                  </span>
                )}
              </div>
            </section>

            {/* ================================== */}
            {/* BANNERS */}
            {/* ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={ImagePlus}
                  title="Trending Banners"
                  description="Upload and manage promotional banners for your Trending section."
                  count={`${banners.length} banners`}
                />
              </div>

              {/* ADD BANNER FORM */}

              <div className="border-b border-slate-100 bg-slate-50/60 p-5">
                <div className="mb-4 flex items-center gap-2">
                  <div className="rounded-lg bg-white p-2 text-amber-700 shadow-sm">
                    <Plus size={17} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      Add New Banner
                    </h3>

                    <p className="text-xs text-slate-500">
                      Recommended size: 1300 × 715 pixels · Maximum 5MB
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={addBanner}
                  className="grid gap-4 md:grid-cols-2"
                >
                  <div className="md:col-span-2">
                    <span className={label}>Banner Image</span>

                    <label className="group flex min-h-36 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4 transition hover:border-amber-600 hover:bg-amber-50/30">
                      {preview ? (
                        <img
                          src={preview}
                          alt="Banner preview"
                          className="max-h-52 w-full rounded-xl object-contain"
                        />
                      ) : (
                        <>
                          <div className="rounded-2xl bg-amber-50 p-3 text-amber-700 transition group-hover:scale-105">
                            <Upload size={25} />
                          </div>

                          <p className="mt-3 text-sm font-semibold text-slate-700">
                            Click to upload banner
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            JPG, PNG or WebP
                          </p>
                        </>
                      )}

                      <input
                        key={fileKey}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={busy}
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;

                          setDraft((prev) => ({
                            ...prev,
                            file,
                          }));

                          setPreview(
                            file ? URL.createObjectURL(file) : ""
                          );
                        }}
                      />
                    </label>

                    {draft.file && (
                      <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                        <span className="flex items-center gap-2 truncate">
                          <CheckCircle2 size={15} />
                          {draft.file.name}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setDraft((prev) => ({
                              ...prev,
                              file: null,
                            }));
                            setPreview("");
                            setFileKey((prev) => prev + 1);
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}
                  </div>

                  <label>
                    <span className={label}>Banner Link</span>

                    <input
                      className={input}
                      placeholder="/products/iphone"
                      value={draft.link}
                      disabled={busy}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          link: e.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    <span className={label}>Alt Text</span>

                    <input
                      className={input}
                      placeholder="Banner description"
                      value={draft.alt}
                      disabled={busy}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          alt: e.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    <span className={label}>Banner Position</span>

                    <select
                      className={input}
                      value={draft.position}
                      disabled={busy}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          position: e.target.value,
                        }))
                      }
                    >
                      <option value="top">Above Trending</option>
                      <option value="bottom">Below Trending</option>
                    </select>
                  </label>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className={`${primary} w-full`}
                      disabled={busy}
                    >
                      {busy ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Plus size={17} />
                      )}
                      Add Banner
                    </button>
                  </div>
                </form>
              </div>

              {/* BANNER LIST */}

              <div className="p-5">
                {banners.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center">
                    <ImagePlus
                      size={35}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-3 text-sm font-semibold text-slate-600">
                      No banners added yet
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Upload your first promotional banner above.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {banners.map((banner, index) => (
                      <div
                        key={banner._id}
                        className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-amber-200 hover:shadow-md"
                      >
                        {/* IMAGE */}

                        <div className="relative overflow-hidden bg-slate-100">
                          <img
                            src={banner.image || "/placeholder.png"}
                            alt={banner.alt || "Trending banner"}
                            className="aspect-[20/11] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                          />

                          <div className="absolute left-3 top-3">
                            <span
                              className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide shadow-sm ${
                                banner.isActive
                                  ? "bg-emerald-500 text-white"
                                  : "bg-slate-800 text-white"
                              }`}
                            >
                              {banner.isActive ? "Active" : "Hidden"}
                            </span>
                          </div>

                          <div className="absolute right-3 top-3">
                            <span className="rounded-full bg-black/60 px-3 py-1 text-[10px] font-semibold text-white backdrop-blur">
                              #{index + 1}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-3 p-4">
                          <div className="flex items-center justify-between gap-3">
                            <h3 className="text-sm font-bold text-slate-800">
                              Banner {index + 1}
                            </h3>

                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
                              {getBannerPosition(banner.position)}
                            </span>
                          </div>

                          <label className="block">
                            <span className={label}>Banner Link</span>

                            <input
                              className={input}
                              defaultValue={banner.link || ""}
                              placeholder="Banner link"
                              disabled={busy}
                              onBlur={(e) => {
                                if (
                                  e.target.value !== (banner.link || "")
                                ) {
                                  updateBanner(banner._id, {
                                    link: e.target.value,
                                  });
                                }
                              }}
                            />
                          </label>

                          <label className="block">
                            <span className={label}>Alt Text</span>

                            <input
                              className={input}
                              defaultValue={banner.alt || ""}
                              placeholder="Banner alt text"
                              disabled={busy}
                              onBlur={(e) => {
                                if (
                                  e.target.value !== (banner.alt || "")
                                ) {
                                  updateBanner(banner._id, {
                                    alt: e.target.value,
                                  });
                                }
                              }}
                            />
                          </label>

                          <label className="block">
                            <span className={label}>Position</span>

                            <select
                              className={input}
                              value={banner.position || "top"}
                              disabled={busy}
                              onChange={(e) =>
                                updateBanner(banner._id, {
                                  position: e.target.value,
                                })
                              }
                            >
                              <option value="top">Above Trending</option>
                              <option value="bottom">Below Trending</option>
                            </select>
                          </label>

                          {/* ACTIONS */}

                          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                            <label className={`${btn} cursor-pointer`}>
                              <Upload size={14} />
                              Change Image

                              <input
                                type="file"
                                hidden
                                accept="image/jpeg,image/png,image/webp"
                                disabled={busy}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];

                                  if (file) {
                                    if (file.size > 5 * 1024 * 1024) {
                                      showMessage(
                                        "Image size must be less than 5MB.",
                                        true
                                      );
                                    } else if (!file.type.startsWith("image/")) {
                                      showMessage(
                                        "Only image files are allowed.",
                                        true
                                      );
                                    } else {
                                      updateBanner(banner._id, {
                                        image: file,
                                      });
                                    }
                                  }

                                  e.target.value = "";
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              className={btn}
                              disabled={busy}
                              onClick={() =>
                                updateBanner(banner._id, {
                                  isActive: !banner.isActive,
                                })
                              }
                            >
                              {banner.isActive ? (
                                <EyeOff size={14} />
                              ) : (
                                <Eye size={14} />
                              )}

                              {banner.isActive ? "Hide" : "Show"}
                            </button>

                            <button
                              type="button"
                              className={btn}
                              disabled={busy || index === 0}
                              onClick={() =>
                                reorderBanner(index, index - 1)
                              }
                              title="Move up"
                            >
                              <ArrowUp size={14} />
                            </button>

                            <button
                              type="button"
                              className={btn}
                              disabled={
                                busy || index === banners.length - 1
                              }
                              onClick={() =>
                                reorderBanner(index, index + 1)
                              }
                              title="Move down"
                            >
                              <ArrowDown size={14} />
                            </button>

                            <button
                              type="button"
                              className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-40"
                              disabled={busy}
                              onClick={() => deleteBanner(banner._id)}
                            >
                              <Trash2 size={14} />
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* ================================== */}
            {/* PRODUCT SEARCH */}
            {/* ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Search}
                  title="Add Trending Products"
                  description="Search products by name, slug or variant SKU."
                />
              </div>

              <div className="p-5">
                <div className="relative">
                  <Search
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    className={`${input} h-12 pl-11 pr-12`}
                    placeholder="Search product name, slug or SKU..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />

                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>

                {/* SEARCH STATUS */}

                <div className="mt-4 flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    {query.trim()
                      ? `${results.length} products found`
                      : "Start typing to search products"}
                  </p>

                  {searching && (
                    <span className="flex items-center gap-2 text-xs font-medium text-amber-700">
                      <Loader2 size={14} className="animate-spin" />
                      Searching...
                    </span>
                  )}
                </div>

                {/* SEARCH RESULTS */}

                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {results.map((product) => {
                    const isAdded = added.has(product._id);

                    return (
                      <div
                        key={product._id}
                        className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 p-3 transition hover:border-amber-200 hover:bg-amber-50/20"
                      >
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-50">
                          <img
                            src={product.image}
                            alt={product.name || "Product"}
                            className="h-full w-full object-contain p-1"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-xs font-bold text-slate-800">
                            {product.name}
                          </p>

                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold text-amber-800">
                              ৳ {formatPrice(product.price)}
                            </span>

                            {product.oldPrice > 0 && (
                              <span className="text-[10px] text-slate-400 line-through">
                                ৳ {formatPrice(product.oldPrice)}
                              </span>
                            )}
                          </div>

                          <span
                            className={`mt-1 inline-flex items-center gap-1 text-[10px] font-semibold ${
                              product.inStock
                                ? "text-emerald-600"
                                : "text-red-500"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                product.inStock
                                  ? "bg-emerald-500"
                                  : "bg-red-500"
                              }`}
                            />
                            {product.inStock ? "In Stock" : "Out of Stock"}
                          </span>
                        </div>

                        <button
                          type="button"
                          className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition ${
                            isAdded
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-[#6b3b0a] text-white hover:bg-[#512c07]"
                          }`}
                          disabled={isAdded}
                          onClick={() => addProduct(product)}
                        >
                          {isAdded ? (
                            <span className="flex items-center gap-1">
                              <Check size={13} />
                              Added
                            </span>
                          ) : (
                            <span className="flex items-center gap-1">
                              <Plus size={13} />
                              Add
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {query.trim() && !searching && results.length === 0 && (
                  <div className="mt-4 rounded-2xl border border-dashed border-slate-200 py-10 text-center">
                    <Package
                      size={30}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-3 text-sm font-semibold text-slate-600">
                      No products found
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Try searching with another product name or SKU.
                    </p>
                  </div>
                )}

                {!query.trim() && (
                  <div className="mt-4 rounded-2xl bg-slate-50 py-8 text-center">
                    <Search
                      size={28}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-2 text-sm font-medium text-slate-500">
                      Search products to add them to Trending.
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* ================================== */}
            {/* SELECTED TRENDING PRODUCTS */}
            {/* ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Layers3}
                  title="Trending Products"
                  description="Configure product tabs, badges, official status and display order."
                  count={`${items.length} selected`}
                />
              </div>

              <div className="p-5">
                {items.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 py-14 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                      <ShoppingBag size={26} />
                    </div>

                    <h3 className="mt-4 text-sm font-bold text-slate-700">
                      No Trending Products
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Search and add products from the section above.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {items.map((item, index) => (
                      <div
                        key={getProductId(item)}
                        className="overflow-hidden rounded-2xl border border-slate-200 transition hover:border-amber-200 hover:shadow-sm"
                      >
                        {/* PRODUCT HEADER */}

                        <div className="flex flex-wrap items-center gap-3 bg-slate-50/70 p-4">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6b3b0a] text-xs font-bold text-white">
                            {index + 1}
                          </div>

                          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white">
                            <img
                              src={getProductImage(item.product)}
                              alt={item.product.name || "Product"}
                              className="h-full w-full object-contain p-1"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-slate-800">
                              {item.product.name}
                            </h3>

                            <p className="mt-1 text-sm font-semibold text-amber-800">
                              ৳ {formatPrice(item.product.price)}
                            </p>

                            <p className="mt-1 text-[10px] text-slate-400">
                              Display order: {index + 1}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              className={btn}
                              disabled={index === 0}
                              onClick={() =>
                                reorderProduct(index, index - 1)
                              }
                              title="Move up"
                            >
                              <ChevronUp size={16} />
                            </button>

                            <button
                              type="button"
                              className={btn}
                              disabled={index === items.length - 1}
                              onClick={() =>
                                reorderProduct(index, index + 1)
                              }
                              title="Move down"
                            >
                              <ChevronDown size={16} />
                            </button>

                            <button
                              type="button"
                              className="inline-flex items-center justify-center rounded-xl border border-red-100 bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                              onClick={() => removeProduct(index)}
                              title="Remove product"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        {/* PRODUCT CONFIGURATION */}

                        <div className="grid gap-5 p-4 lg:grid-cols-3">
                          {/* TABS */}

                          <div>
                            <p className={label}>
                              <span className="flex items-center gap-1.5">
                                <Layers3 size={13} />
                                Product Tabs
                              </span>
                            </p>

                            <div className="flex flex-wrap gap-2">
                              {TABS.map(([key, tabLabel]) => {
                                const checked = item.tabs.includes(key);

                                return (
                                  <label
                                    key={key}
                                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                                      checked
                                        ? "border-amber-200 bg-amber-50 text-amber-800"
                                        : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      className="accent-amber-800"
                                      checked={checked}
                                      onChange={(e) => {
                                        const nextTabs = e.target.checked
                                          ? [...item.tabs, key]
                                          : item.tabs.filter(
                                              (tab) => tab !== key
                                            );

                                        patchItem(index, {
                                          tabs: nextTabs,
                                        });
                                      }}
                                    />

                                    {tabLabel}
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          {/* BADGE */}

                          <div>
                            <p className={label}>
                              <span className="flex items-center gap-1.5">
                                <Sparkles size={13} />
                                Product Badge
                              </span>
                            </p>

                            <select
                              className={input}
                              value={item.badge}
                              onChange={(e) =>
                                patchItem(index, {
                                  badge: e.target.value,
                                })
                              }
                            >
                              {BADGES.map(([value, badgeLabel]) => (
                                <option key={value} value={value}>
                                  {badgeLabel}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* OFFICIAL */}

                          <div>
                            <p className={label}>
                              <span className="flex items-center gap-1.5">
                                <BadgeCheck size={13} />
                                Official Product
                              </span>
                            </p>

                            <label
                              className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                                item.isOfficial
                                  ? "border-emerald-200 bg-emerald-50"
                                  : "border-slate-200 bg-white"
                              }`}
                            >
                              <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                <BadgeCheck
                                  size={16}
                                  className={
                                    item.isOfficial
                                      ? "text-emerald-600"
                                      : "text-slate-400"
                                  }
                                />

                                {item.isOfficial
                                  ? "Official Verified"
                                  : "Not Official"}
                              </span>

                              <input
                                type="checkbox"
                                className="h-4 w-4 accent-emerald-600"
                                checked={item.isOfficial}
                                onChange={(e) =>
                                  patchItem(index, {
                                    isOfficial: e.target.checked,
                                  })
                                }
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* BOTTOM SUMMARY */}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <BarChart3 size={15} />

                  <span>
                    {items.length} products configured
                  </span>

                  {dirty && (
                    <span className="ml-1 rounded-full bg-amber-100 px-2 py-1 font-semibold text-amber-800">
                      Unsaved changes
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  className={primary}
                  disabled={busy || !dirty}
                  onClick={saveSection}
                >
                  {busy ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}

                  Save Trending Changes
                </button>
              </div>
            </section>

            {/* ================================== */}
            {/* FOOTER */}
            {/* ================================== */}

            <div className="flex flex-wrap items-center justify-between gap-3 pb-6">
              <p className="text-xs text-slate-400">
                Trending Management · Dazzle Admin
              </p>

              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Activity size={14} />
                <span>
                  {settings.isActive
                    ? "Trending section is enabled"
                    : "Trending section is disabled"}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
