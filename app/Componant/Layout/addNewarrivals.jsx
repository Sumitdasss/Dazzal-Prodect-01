/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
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
  Upload,
  X,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

const NEW_ARRIVALS_API = `${API_BASE}/newArrival`;
const PRODUCT_SEARCH_API = `${API_BASE}/products/search/smart`;

// ==========================================
// API HELPER
// ==========================================

const apiFetch = async (url, options = {}) => {
  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...options.headers,
    },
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

const BADGES = [
  ["none", "No badge"],
  ["new", "✨ New Arrival"],
  ["hot", "🔥 Hot"],
  ["exclusive", "⭐ Exclusive"],
];

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-amber-700 focus:ring-4 focus:ring-amber-700/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#512c07] disabled:cursor-not-allowed disabled:opacity-50";

const card = "rounded-2xl border border-slate-200/80 bg-white shadow-sm";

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

  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);

  return copy;
};

const getProductId = (item) =>
  typeof item?.product === "object"
    ? item.product?._id
    : item?.product;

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
      badge: item.badge || "new",
      isOfficial: Boolean(item.isOfficial),
    }));

const normalizeBanners = (banners = []) =>
  Array.isArray(banners) ? banners : [];

const getProductImage = (product) =>
  product?.image ||
  product?.images?.[0] ||
  product?.thumbnail ||
  "/placeholder.png";

const formatPrice = (price) =>
  Number(price || 0).toLocaleString("en-BD");

const getErrorMessage = (error) =>
  error?.message || "Something went wrong";

// ==========================================
// STAT CARD
// ==========================================

function StatCard({ icon: Icon, title, value, color }) {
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
          <p className="text-xs font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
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

// ==========================================
// SECTION HEADING
// ==========================================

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
// MAIN ADMIN PAGE
// ==========================================

export default function AdminNewArrivalsPage() {
  const [settings, setSettings] = useState({
    title: "New Arrivals",
    seeAllLink: "/new-arrivals",
    isActive: true,
  });

  const [items, setItems] = useState([]);
  const [banners, setBanners] = useState([]);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [draft, setDraft] = useState({
    file: null,
    link: "",
    alt: "",
    position: "top",
  });

  const [fileKey, setFileKey] = useState(0);
  const [preview, setPreview] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);

  const showMessage = (text, isError = false) => {
    setMessage(text);
    setError(isError);
  };

  // ========================================
  // LOAD ADMIN DATA
  // ========================================

  const loadNewArrivals = useCallback(async () => {
    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/getAdminNewArrivals`
      );

      setSettings({
        title: data?.title || "New Arrivals",
        seeAllLink: data?.seeAllLink || "/new-arrivals",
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
    loadNewArrivals();
  }, [loadNewArrivals]);

  // ========================================
  // PRODUCT SEARCH
  // ========================================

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

        const formatted = products.map((product) => {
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

        if (!cancelled) setResults(formatted);
      } catch (err) {
        if (err.name !== "AbortError" && !cancelled) {
          setResults([]);
          showMessage(err.message, true);
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // ========================================
  // COMMON ACTION
  // ========================================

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

  // ========================================
  // SECTION SETTINGS
  // ========================================

  const changeSettings = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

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

  // ========================================
  // SAVE NEW ARRIVALS
  // ========================================

  const saveSection = () =>
    run(async () => {
      const payload = {
        title: settings.title,
        seeAllLink: settings.seeAllLink,
        isActive: settings.isActive,
        items: items.map((item) => ({
          product: getProductId(item),
          badge: item.badge,
          isOfficial: item.isOfficial,
        })),
      };

      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/updateNewArrivals`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );

      setItems(normalizeItems(data?.items ?? items));

      setSettings({
        title: data?.title ?? settings.title,
        seeAllLink: data?.seeAllLink ?? settings.seeAllLink,
        isActive: data?.isActive ?? settings.isActive,
      });

      setDirty(false);
    }, "New Arrivals saved successfully ✓");

  // ========================================
  // ADD BANNER
  // ========================================

  const addBanner = (event) => {
    event.preventDefault();

    if (busy) return;

    const file = draft.file;

    if (!(file instanceof File)) {
      showMessage("Please select a valid image.", true);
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

      formData.append("image", file);
      formData.append("link", draft.link.trim());
      formData.append("alt", draft.alt.trim());
      formData.append("position", draft.position);

      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/admin/addBanner`,
        {
          method: "POST",
          body: formData,
        }
      );

      setBanners(
        normalizeBanners(
          Array.isArray(data) ? data : data?.banners || []
        )
      );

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

  // ========================================
  // UPDATE BANNER
  // ========================================

  const updateBanner = (id, fields) =>
    run(async () => {
      const formData = new FormData();

      Object.entries(fields).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, value);
        }
      });

      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/admin/updateBanner/${id}`,
        {
          method: "PUT",
          body: formData,
        }
      );

      setBanners(
        normalizeBanners(
          Array.isArray(data) ? data : data?.banners || []
        )
      );
    }, "Banner updated successfully ✓");

  // ========================================
  // REORDER BANNERS
  // ========================================

  const reorderBanner = (from, to) =>
    run(async () => {
      const reordered = move(banners, from, to);

      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/admin/banners/order`,
        {
          method: "PUT",
          body: JSON.stringify({
            ids: reordered.map((banner) => banner._id),
          }),
        }
      );

      setBanners(
        normalizeBanners(
          Array.isArray(data) ? data : data?.banners || []
        )
      );
    }, "Banner order updated ✓");

  // ========================================
  // DELETE BANNER
  // ========================================

  const deleteBanner = (id) => {
    if (busy) return;

    if (!window.confirm("Are you sure you want to delete this banner?")) {
      return;
    }

    run(async () => {
      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/admin/deleteBanner/${id}`,
        { method: "DELETE" }
      );

      setBanners(
        normalizeBanners(
          Array.isArray(data) ? data : data?.banners || []
        )
      );
    }, "Banner deleted successfully ✓");
  };

  // ========================================
  // PRODUCTS
  // ========================================

  const added = useMemo(
    () => new Set(items.map(getProductId)),
    [items]
  );

  const activeBanners = useMemo(
    () => banners.filter((banner) => banner.isActive).length,
    [banners]
  );

  const addProduct = (product) => {
    if (!product?._id || added.has(product._id)) return;

    changeItems([
      ...items,
      {
        product,
        badge: "new",
        isOfficial: false,
      },
    ]);
  };

  const removeProduct = (index) => {
    changeItems(items.filter((_, i) => i !== index));
  };

  const reorderProduct = (from, to) => {
    changeItems(move(items, from, to));
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <div className="mx-auto max-w-[1450px] space-y-6 p-4 md:p-6 lg:p-8">

        <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-[#6b3b0a] p-3.5 text-white shadow-lg">
              <Sparkles size={27} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">
                  New Arrivals Management
                </h1>

                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-800">
                  Admin Panel
                </span>
              </div>

              <p className="mt-1.5 text-sm text-slate-500">
                Manage new arrival products, banners and section settings.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadNewArrivals}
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

        {message && (
          <div
            className={`flex items-start gap-3 rounded-xl border p-3.5 ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {error ? (
              <AlertCircle size={19} />
            ) : (
              <CheckCircle2 size={19} />
            )}

            <p className="flex-1 text-sm font-medium">{message}</p>

            <button type="button" onClick={() => setMessage("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {!loaded && (
          <div className={`${card} flex flex-col items-center justify-center p-12 text-center`}>
            {error ? (
              <>
                <AlertCircle size={30} className="text-red-600" />
                <h3 className="mt-4 font-bold text-slate-900">
                  Unable to load New Arrivals
                </h3>
                <p className="mt-1 text-sm text-slate-500">{message}</p>
                <button
                  type="button"
                  className={`${primary} mt-5`}
                  onClick={loadNewArrivals}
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
                <p className="mt-4 text-sm text-slate-500">
                  Loading New Arrivals...
                </p>
              </>
            )}
          </div>
        )}

        {loaded && (
          <>
            {/* STATISTICS */}

            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard
                icon={ShoppingBag}
                title="New Arrival Products"
                value={items.length}
                color="amber"
              />

              <StatCard
                icon={ImagePlus}
                title="Total Banners"
                value={banners.length}
                color="blue"
              />

              <StatCard
                icon={Eye}
                title="Active Banners"
                value={activeBanners}
                color="green"
              />

              <StatCard
                icon={EyeOff}
                title="Hidden Banners"
                value={banners.length - activeBanners}
                color="red"
              />
            </section>

            {/* SECTION SETTINGS */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Settings2}
                  title="Section Settings"
                  description="Configure the New Arrivals section."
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
                    placeholder="New Arrivals"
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
                      placeholder="/new-arrivals"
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
                    className={`flex w-full items-center justify-between rounded-xl border p-3 ${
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
                      {settings.isActive ? "Visible on Storefront" : "Hidden"}
                    </span>

                    <span
                      className={`h-5 w-9 rounded-full p-0.5 ${
                        settings.isActive
                          ? "bg-emerald-500"
                          : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-white shadow ${
                          settings.isActive ? "translate-x-4" : ""
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                <p className="text-xs text-slate-500">
                  Save Changes to update these settings.
                </p>

                {dirty && (
                  <span className="text-xs font-semibold text-amber-700">
                    Unsaved changes
                  </span>
                )}
              </div>
            </section>

            {/* BANNERS */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={ImagePlus}
                  title="New Arrivals Banners"
                  description="Upload and manage promotional banners."
                  count={`${banners.length} banners`}
                />
              </div>

              {/* ADD BANNER */}

              <div className="border-b border-slate-100 bg-slate-50/60 p-5">
                <h3 className="mb-4 text-sm font-bold text-slate-800">
                  Add New Banner
                </h3>

                <form
                  onSubmit={addBanner}
                  className="grid gap-4 md:grid-cols-2"
                >
                  <div className="md:col-span-2">
                    <span className={label}>Banner Image</span>

                    <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4 hover:border-amber-600">
                      {preview ? (
                        <img
                          src={preview}
                          alt="Banner preview"
                          className="max-h-52 w-full rounded-xl object-contain"
                        />
                      ) : (
                        <>
                          <Upload size={25} className="text-amber-700" />
                          <p className="mt-3 text-sm font-semibold text-slate-700">
                            Click to upload banner
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            JPG, PNG or WebP · Maximum 5MB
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

                          setDraft((prev) => ({ ...prev, file }));

                          setPreview(
                            file ? URL.createObjectURL(file) : ""
                          );
                        }}
                      />
                    </label>

                    {draft.file && (
                      <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                        <span className="truncate">{draft.file.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setDraft((prev) => ({ ...prev, file: null }));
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
                      <option value="top">Above New Arrivals</option>
                      <option value="bottom">Below New Arrivals</option>
                    </select>
                  </label>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className={`${primary} w-full`}
                      disabled={busy}
                    >
                      <Plus size={17} />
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
                  </div>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {banners.map((banner, index) => (
                      <div
                        key={banner._id}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                      >
                        <div className="relative bg-slate-100">
                          <img
                            src={banner.image || "/placeholder.png"}
                            alt={banner.alt || "New Arrivals banner"}
                            className="aspect-[20/11] w-full object-cover"
                          />

                          <span
                            className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-bold text-white ${
                              banner.isActive
                                ? "bg-emerald-500"
                                : "bg-slate-800"
                            }`}
                          >
                            {banner.isActive ? "Active" : "Hidden"}
                          </span>

                          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[10px] font-semibold text-white">
                            #{index + 1}
                          </span>
                        </div>

                        <div className="space-y-3 p-4">
                          <label className="block">
                            <span className={label}>Banner Link</span>
                            <input
                              className={input}
                              defaultValue={banner.link || ""}
                              disabled={busy}
                              onBlur={(e) => {
                                if (e.target.value !== (banner.link || "")) {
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
                              disabled={busy}
                              onBlur={(e) => {
                                if (e.target.value !== (banner.alt || "")) {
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
                              <option value="top">Above New Arrivals</option>
                              <option value="bottom">Below New Arrivals</option>
                            </select>
                          </label>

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
                            >
                              <ArrowUp size={14} />
                            </button>

                            <button
                              type="button"
                              className={btn}
                              disabled={busy || index === banners.length - 1}
                              onClick={() =>
                                reorderBanner(index, index + 1)
                              }
                            >
                              <ArrowDown size={14} />
                            </button>

                            <button
                              type="button"
                              className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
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

            {/* PRODUCT SEARCH */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Search}
                  title="Add New Arrival Products"
                  description="Search products by name, slug or variant SKU."
                />
              </div>

              <div className="p-5">
                <input
                  className={`${input} h-12`}
                  placeholder="Search product name, slug or SKU..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />

                <div className="mt-4 flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    {query.trim()
                      ? `${results.length} products found`
                      : "Start typing to search products"}
                  </p>

                  {searching && (
                    <span className="flex items-center gap-2 text-xs text-amber-700">
                      <Loader2 size={14} className="animate-spin" />
                      Searching...
                    </span>
                  )}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {results.map((product) => {
                    const isAdded = added.has(product._id);

                    return (
                      <div
                        key={product._id}
                        className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 p-3"
                      >
                        <img
                          src={product.image}
                          alt={product.name || "Product"}
                          className="h-16 w-16 shrink-0 rounded-xl bg-slate-50 object-contain p-1"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-xs font-bold text-slate-800">
                            {product.name}
                          </p>

                          <p className="mt-1 text-sm font-bold text-amber-800">
                            ৳ {formatPrice(product.price)}
                          </p>

                          <span
                            className={`text-[10px] font-semibold ${
                              product.inStock
                                ? "text-emerald-600"
                                : "text-red-500"
                            }`}
                          >
                            {product.inStock ? "In Stock" : "Out of Stock"}
                          </span>
                        </div>

                        <button
                          type="button"
                          className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold ${
                            isAdded
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-[#6b3b0a] text-white"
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
                  </div>
                )}
              </div>
            </section>

            {/* SELECTED PRODUCTS */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Layers3}
                  title="New Arrival Products"
                  description="Manage badge, official status and product display order."
                  count={`${items.length} selected`}
                />
              </div>

              <div className="space-y-4 p-5">
                {items.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 py-14 text-center">
                    <ShoppingBag
                      size={30}
                      className="mx-auto text-slate-300"
                    />
                    <h3 className="mt-4 text-sm font-bold text-slate-700">
                      No New Arrival Products
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Search and add products above.
                    </p>
                  </div>
                ) : (
                  items.map((item, index) => (
                    <div
                      key={getProductId(item)}
                      className="overflow-hidden rounded-2xl border border-slate-200"
                    >
                      <div className="flex flex-wrap items-center gap-3 bg-slate-50/70 p-4">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6b3b0a] text-xs font-bold text-white">
                          {index + 1}
                        </div>

                        <img
                          src={getProductImage(item.product)}
                          alt={item.product.name || "Product"}
                          className="h-16 w-16 rounded-xl border border-slate-100 bg-white object-contain p-1"
                        />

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
                          >
                            <ArrowUp size={15} />
                          </button>

                          <button
                            type="button"
                            className={btn}
                            disabled={index === items.length - 1}
                            onClick={() =>
                              reorderProduct(index, index + 1)
                            }
                          >
                            <ArrowDown size={15} />
                          </button>

                          <button
                            type="button"
                            className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-600"
                            onClick={() => removeProduct(index)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-5 p-4 md:grid-cols-2">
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
                            {BADGES.map(([value, text]) => (
                              <option key={value} value={value}>
                                {text}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <p className={label}>
                            <span className="flex items-center gap-1.5">
                              <BadgeCheck size={13} />
                              Official Product
                            </span>
                          </p>

                          <label
                            className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 ${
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
                  ))
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Activity size={15} />
                  {items.length} products configured
                  {dirty && (
                    <span className="rounded-full bg-amber-100 px-2 py-1 font-semibold text-amber-800">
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
                  <CheckCircle2 size={16} />
                  Save New Arrivals
                </button>
              </div>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-3 pb-6">
              <p className="text-xs text-slate-400">
                New Arrivals Management · Dazzle Admin
              </p>

              <p className="text-xs text-slate-400">
                {settings.isActive
                  ? "New Arrivals section is enabled"
                  : "New Arrivals section is disabled"}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
