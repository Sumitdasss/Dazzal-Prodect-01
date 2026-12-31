
/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowUp,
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
  Save,
  LayoutPanelTop,
  PanelBottom,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

const MOST_POPULAR_API = `${API_BASE}/MostPopuler`;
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
      ...(isFormData
        ? {}
        : { "Content-Type": "application/json" }),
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
  ["none", "No Badge"],
  ["hot", "🔥 Hot"],
  ["popular", "⭐ Popular"],
  ["trending", "📈 Trending"],
];

const emptyBanner = (index) => ({
  alt: `Most Popular Banner ${index + 1}`,
  image: "",
  imagePublicId: "",
  link: "",
  isActive: true,
});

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

const getProductId = (item) => {
  const product = item?.product ?? item;

  return typeof product === "object"
    ? product?._id
    : product;
};

const getProductImage = (product) => {
  const image =
    product?.image ||
    product?.images?.[0] ||
    product?.thumbnail ||
    "";

  if (typeof image === "string") return image;

  return image?.url || image?.secure_url || "";
};

const normalizeItems = (items = []) =>
  (Array.isArray(items) ? items : [])
    .filter((item) => item?.product?._id)
    .map((item) => ({
      ...item,
      badge: item.badge || "hot",
    }));

const normalizeBanners = (banners = []) =>
  [0, 1, 2].map((index) => ({
    ...emptyBanner(index),
    ...(Array.isArray(banners) ? banners[index] : {}),
  }));

const formatPrice = (price) =>
  Number(price || 0).toLocaleString("en-BD");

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

const getProductStock = (product) => {
  const variants = Array.isArray(product?.variants)
    ? product.variants
    : [];

  if (variants.length) {
    return variants.reduce(
      (total, variant) =>
        total + Number(variant.stock || 0),
      0
    );
  }

  return Number(product?.stock || 0);
};

const getProductPrice = (product) => {
  const price = Number(product?.price || 0);
  const discountPrice = Number(product?.discountPrice || 0);

  return discountPrice > 0 && discountPrice < price
    ? discountPrice
    : price;
};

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
          <p className="text-xs font-medium text-slate-500">
            {title}
          </p>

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

function SectionHeading({
  icon: Icon,
  title,
  description,
  count,
}) {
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
// IMAGE POSITION OPTION
// ==========================================

function ImagePositionOption({
  selected,
  value,
  title,
  description,
  icon: Icon,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border-2 p-4 text-left transition ${
        selected
          ? "border-[#6b3b0a] bg-amber-50/70 ring-4 ring-amber-700/5"
          : "border-slate-200 bg-white hover:border-amber-300"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`flex items-center gap-2 text-sm font-bold ${
            selected
              ? "text-[#6b3b0a]"
              : "text-slate-700"
          }`}
        >
          <Icon size={18} />
          {title}
        </span>

        {selected && (
          <CheckCircle2
            size={18}
            className="text-emerald-600"
          />
        )}
      </div>

      <p className="mt-1 text-xs text-slate-500">
        {description}
      </p>

      {/* POSITION PREVIEW */}

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-2">
        {value === "top" ? (
          <div className="space-y-2">
            <div className="flex h-7 items-center justify-center rounded-md bg-amber-100 text-[10px] font-bold text-amber-800">
              IMAGE
            </div>

            <div className="flex h-5 items-center justify-center rounded-md bg-slate-100 text-[9px] text-slate-500">
              PRODUCTS
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex h-5 items-center justify-center rounded-md bg-slate-100 text-[9px] text-slate-500">
              PRODUCTS
            </div>

            <div className="flex h-7 items-center justify-center rounded-md bg-amber-100 text-[10px] font-bold text-amber-800">
              IMAGE
            </div>
          </div>
        )}
      </div>
    </button>
  );
}

// ==========================================
// MAIN ADMIN PAGE
// ==========================================

export default function MostPopularAdminPage() {
  // ========================================
  // SETTINGS
  // ========================================

  const [settings, setSettings] = useState({
    title: "Most Popular",
    seeAllLink: "/most-popular",
    isActive: true,
    imagePosition: "top",
  });

  const [items, setItems] = useState([]);

  const [banners, setBanners] = useState(
    normalizeBanners([])
  );

  // ========================================
  // SEARCH
  // ========================================

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // ========================================
  // UI STATES
  // ========================================

  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const [busy, setBusy] = useState(false);
  const [bannerBusy, setBannerBusy] = useState(null);

  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [bannerDirty, setBannerDirty] = useState([]);

  const showMessage = (text, isError = false) => {
    setMessage(text);
    setError(isError);
  };

  // ========================================
  // LOAD MOST POPULAR
  // ========================================

  const loadMostPopular = useCallback(async () => {
    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const data = await apiFetch(
        `${MOST_POPULAR_API}/getAdminMostPopular`
      );

      setSettings({
        title: data?.title || "Most Popular",
        seeAllLink: data?.seeAllLink || "/most-popular",
        isActive: data?.isActive ?? true,
        imagePosition: data?.imagePosition || "top",
      });

      setItems(normalizeItems(data?.items));
      setBanners(normalizeBanners(data?.banners));

      setDirty(false);
      setBannerDirty([]);
      setLoaded(true);
    } catch (err) {
      showMessage(err.message, true);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    loadMostPopular();
  }, [loadMostPopular]);

  // ========================================
  // REFRESH ONLY BANNERS
  // Does not overwrite unsaved section changes.
  // ========================================

  const refreshBanners = async () => {
    const data = await apiFetch(
      `${MOST_POPULAR_API}/getAdminMostPopular`
    );

    setBanners(normalizeBanners(data?.banners));
  };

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
          `${PRODUCT_SEARCH_API}?q=${encodeURIComponent(
            searchText
          )}&limit=20`,
          {
            credentials: "include",
            signal: controller.signal,
          }
        );

        let result;

        try {
          result = await response.json();
        } catch {
          throw new Error("Invalid product search response.");
        }

        if (!response.ok || result?.success === false) {
          throw new Error(
            result?.message || "Product search failed"
          );
        }

        const products =
          result?.products ||
          result?.data?.products ||
          result?.data ||
          [];

        const formatted = (
          Array.isArray(products) ? products : []
        ).map((product) => ({
          ...product,
          image: getProductImage(product),
          inStock: getProductStock(product) > 0,
        }));

        if (!cancelled) {
          setResults(formatted);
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

  // ========================================
  // SECTION SETTINGS
  // ========================================

  const changeSettings = (patch) => {
    setSettings((previous) => ({
      ...previous,
      ...patch,
    }));

    setDirty(true);
  };

  const changeItems = (nextItems) => {
    setItems(nextItems);
    setDirty(true);
  };

  const patchItem = (index, patch) => {
    changeItems(
      items.map((item, i) =>
        i === index
          ? { ...item, ...patch }
          : item
      )
    );
  };

  // ========================================
  // SAVE SECTION
  // ========================================

  const saveSection = async () => {
    if (busy || !loaded) return;

    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const payload = {
        title: settings.title,
        seeAllLink: settings.seeAllLink,
        isActive: settings.isActive,

        // IMAGE POSITION
        imagePosition: settings.imagePosition || "top",

        items: items.map((item) => ({
          product: getProductId(item),
          badge: item.badge || "hot",
        })),
      };

      const data = await apiFetch(
        `${MOST_POPULAR_API}/admin/updateMostPopular`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );

      if (data?.items) {
        setItems(normalizeItems(data.items));
      }

      setDirty(false);
      showMessage("Most Popular saved successfully ✓");
    } catch (err) {
      showMessage(err.message, true);
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // BANNER FIELD UPDATE
  // ========================================

  const changeBanner = (index, patch) => {
    setBanners((previous) =>
      previous.map((banner, i) =>
        i === index
          ? { ...banner, ...patch }
          : banner
      )
    );

    setBannerDirty((previous) =>
      previous.includes(index)
        ? previous
        : [...previous, index]
    );
  };

  // ========================================
  // SAVE BANNER
  // ========================================

  const saveBanner = async (index, file = null) => {
    if (bannerBusy !== null || busy) return;

    const banner = banners[index];

    try {
      setBannerBusy(index);
      setMessage("");
      setError(false);

      const formData = new FormData();

      if (file) {
        if (!file.type.startsWith("image/")) {
          throw new Error("Only image files are allowed.");
        }

        if (file.size > 5 * 1024 * 1024) {
          throw new Error("Image size must be less than 5MB.");
        }

        formData.append("image", file);
      }

      formData.append("link", banner.link || "");
      formData.append("alt", banner.alt || "");
      formData.append("isActive", String(banner.isActive));

      await apiFetch(
        `${MOST_POPULAR_API}/admin/updateMostPopularBanner/${index}`,
        {
          method: "PUT",
          body: formData,
        }
      );

      setBannerDirty((previous) =>
        previous.filter((value) => value !== index)
      );

      await refreshBanners();

      showMessage(
        `Banner ${index + 1} saved successfully ✓`
      );
    } catch (err) {
      showMessage(err.message, true);
    } finally {
      setBannerBusy(null);
    }
  };

  // ========================================
  // DELETE BANNER IMAGE
  // ========================================

  const deleteBanner = async (index) => {
    if (!banners[index]?.image) return;

    if (
      !window.confirm(
        `Are you sure you want to delete Banner ${index + 1} image?`
      )
    ) {
      return;
    }

    try {
      setBannerBusy(index);
      setMessage("");
      setError(false);

      await apiFetch(
        `${MOST_POPULAR_API}/admin/deleteMostPopularBanner/${index}`,
        {
          method: "DELETE",
        }
      );

      await refreshBanners();

      setBannerDirty((previous) =>
        previous.filter((value) => value !== index)
      );

      showMessage(
        `Banner ${index + 1} image deleted ✓`
      );
    } catch (err) {
      showMessage(err.message, true);
    } finally {
      setBannerBusy(null);
    }
  };

  // ========================================
  // PRODUCTS
  // ========================================

  const added = useMemo(
    () => new Set(items.map(getProductId)),
    [items]
  );

  const activeBanners = useMemo(
    () =>
      banners.filter(
        (banner) => banner.isActive && banner.image
      ).length,
    [banners]
  );

  const addProduct = (product) => {
    if (!product?._id || added.has(product._id)) return;

    changeItems([
      ...items,
      {
        product,
        badge: "hot",
      },
    ]);
  };

  const removeProduct = (index) => {
    changeItems(
      items.filter((_, i) => i !== index)
    );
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

        {/* HEADER */}

        <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-[#6b3b0a] p-3.5 text-white shadow-lg">
              <Sparkles size={27} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">
                  Most Popular Management
                </h1>

                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-800">
                  Admin Panel
                </span>
              </div>

              <p className="mt-1.5 text-sm text-slate-500">
                Manage popular products, homepage banners and section settings.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadMostPopular}
              disabled={busy || bannerBusy !== null}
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
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Save size={16} />
              )}
              Save Changes
            </button>
          </div>
        </header>

        {/* MESSAGE */}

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

            <p className="flex-1 text-sm font-medium">
              {message}
            </p>

            <button
              type="button"
              onClick={() => setMessage("")}
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* LOADING / ERROR */}

        {!loaded && (
          <div
            className={`${card} flex flex-col items-center justify-center p-12 text-center`}
          >
            {error ? (
              <>
                <AlertCircle
                  size={30}
                  className="text-red-600"
                />

                <h3 className="mt-4 font-bold text-slate-900">
                  Unable to load Most Popular
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {message}
                </p>

                <button
                  type="button"
                  className={`${primary} mt-5`}
                  onClick={loadMostPopular}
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
                  Loading Most Popular...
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
                title="Popular Products"
                value={items.length}
                color="amber"
              />

              <StatCard
                icon={ImagePlus}
                title="Total Banner Slots"
                value={3}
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
                title="Hidden / Empty Banners"
                value={3 - activeBanners}
                color="red"
              />
            </section>

            {/* SECTION SETTINGS */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Settings2}
                  title="Section Settings"
                  description="Configure the Most Popular homepage section."
                />
              </div>

              <div className="grid gap-5 p-5 md:grid-cols-2 lg:grid-cols-3">

                {/* SECTION TITLE */}

                <label>
                  <span className={label}>
                    Section Title
                  </span>

                  <input
                    className={input}
                    value={settings.title}
                    onChange={(e) =>
                      changeSettings({
                        title: e.target.value,
                      })
                    }
                    placeholder="Most Popular"
                  />
                </label>

                {/* SEE ALL LINK */}

                <label>
                  <span className={label}>
                    See All Link
                  </span>

                  <div className="relative">
                    <LinkIcon
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      className={`${input} pl-9`}
                      value={settings.seeAllLink}
                      onChange={(e) =>
                        changeSettings({
                          seeAllLink: e.target.value,
                        })
                      }
                      placeholder="/most-popular"
                    />
                  </div>
                </label>

                {/* SECTION VISIBILITY */}

                <div>
                  <span className={label}>
                    Section Visibility
                  </span>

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
                        <Eye
                          size={17}
                          className="text-emerald-600"
                        />
                      ) : (
                        <EyeOff
                          size={17}
                          className="text-slate-400"
                        />
                      )}

                      {settings.isActive
                        ? "Visible on Storefront"
                        : "Hidden"}
                    </span>

                    <span
                      className={`h-5 w-9 rounded-full p-0.5 ${
                        settings.isActive
                          ? "bg-emerald-500"
                          : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-white shadow transition ${
                          settings.isActive
                            ? "translate-x-4"
                            : ""
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </div>

              {/* IMAGE POSITION SETTINGS */}

              <div className="border-t border-slate-100 p-5">
                <div className="mb-4">
                  <div className="flex items-center gap-2">
                    <ImagePlus
                      size={18}
                      className="text-[#6b3b0a]"
                    />

                    <h3 className="text-sm font-bold text-slate-800">
                      Image Position
                    </h3>
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    Choose where the Most Popular banner image will appear in relation to the product section.
                  </p>
                </div>

                <div className="grid max-w-2xl gap-3 sm:grid-cols-2">
                  <ImagePositionOption
                    selected={
                      settings.imagePosition === "top"
                    }
                    value="top"
                    title="Image Top"
                    description="Show the image above the products."
                    icon={LayoutPanelTop}
                    onClick={() =>
                      changeSettings({
                        imagePosition: "top",
                      })
                    }
                  />

                  <ImagePositionOption
                    selected={
                      settings.imagePosition === "bottom"
                    }
                    value="bottom"
                    title="Image Bottom"
                    description="Show the image below the products."
                    icon={PanelBottom}
                    onClick={() =>
                      changeSettings({
                        imagePosition: "bottom",
                      })
                    }
                  />
                </div>

                <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50/60 p-3">
                  <p className="text-xs text-amber-900">
                    <strong>Selected:</strong>{" "}
                    {settings.imagePosition === "bottom"
                      ? "Image will appear below the products."
                      : "Image will appear above the products."}
                  </p>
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

            {/* THREE FIXED BANNERS */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={ImagePlus}
                  title="Most Popular Banners"
                  description="Manage the three fixed homepage banner slots."
                  count="3 fixed slots"
                />
              </div>

              <div className="grid gap-5 p-5 lg:grid-cols-3">
                {banners.map((banner, index) => (
                  <div
                    key={index}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    {/* IMAGE PREVIEW */}

                    <div className="relative bg-slate-100">
                      {banner.image ? (
                        <img
                          src={banner.image}
                          alt={
                            banner.alt ||
                            `Most Popular Banner ${index + 1}`
                          }
                          className="aspect-[16/9] w-full object-cover"
                        />
                      ) : (
                        <div className="flex aspect-[16/9] flex-col items-center justify-center">
                          <ImagePlus
                            size={35}
                            className="text-slate-300"
                          />

                          <p className="mt-2 text-xs text-slate-400">
                            No banner image
                          </p>
                        </div>
                      )}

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
                        Slot #{index + 1}
                      </span>
                    </div>

                    <div className="space-y-3 p-4">

                      {/* UPLOAD */}

                      <div>
                        <span className={label}>
                          Banner Image
                        </span>

                        <label className={`${btn} w-full cursor-pointer`}>
                          <Upload size={15} />

                          {bannerBusy === index
                            ? "Uploading..."
                            : banner.image
                              ? "Change Image"
                              : "Upload Image"}

                          <input
                            type="file"
                            hidden
                            accept="image/jpeg,image/png,image/webp"
                            disabled={bannerBusy !== null}
                            onChange={(e) => {
                              const file = e.target.files?.[0];

                              if (file) {
                                saveBanner(index, file);
                              }

                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>

                      {/* ALT TEXT */}

                      <label className="block">
                        <span className={label}>
                          Alt Text
                        </span>

                        <input
                          className={input}
                          value={banner.alt || ""}
                          disabled={bannerBusy !== null}
                          onChange={(e) =>
                            changeBanner(index, {
                              alt: e.target.value,
                            })
                          }
                        />
                      </label>

                      {/* BANNER LINK */}

                      <label className="block">
                        <span className={label}>
                          Banner Link
                        </span>

                        <input
                          className={input}
                          value={banner.link || ""}
                          disabled={bannerBusy !== null}
                          placeholder="/products/iphone"
                          onChange={(e) =>
                            changeBanner(index, {
                              link: e.target.value,
                            })
                          }
                        />
                      </label>

                      {/* BANNER VISIBILITY */}

                      <button
                        type="button"
                        disabled={bannerBusy !== null}
                        onClick={() =>
                          changeBanner(index, {
                            isActive: !banner.isActive,
                          })
                        }
                        className={`flex w-full items-center justify-between rounded-xl border p-3 ${
                          banner.isActive
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-slate-200 bg-slate-50"
                        }`}
                      >
                        <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                          {banner.isActive ? (
                            <Eye
                              size={15}
                              className="text-emerald-600"
                            />
                          ) : (
                            <EyeOff
                              size={15}
                              className="text-slate-400"
                            />
                          )}

                          {banner.isActive
                            ? "Active"
                            : "Hidden"}
                        </span>

                        <span
                          className={`h-5 w-9 rounded-full p-0.5 ${
                            banner.isActive
                              ? "bg-emerald-500"
                              : "bg-slate-300"
                          }`}
                        >
                          <span
                            className={`block h-4 w-4 rounded-full bg-white shadow transition ${
                              banner.isActive
                                ? "translate-x-4"
                                : ""
                            }`}
                          />
                        </span>
                      </button>

                      {/* BANNER BUTTONS */}

                      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          className={`${primary} flex-1`}
                          disabled={bannerBusy !== null}
                          onClick={() => saveBanner(index)}
                        >
                          {bannerBusy === index ? (
                            <Loader2
                              size={15}
                              className="animate-spin"
                            />
                          ) : (
                            <Save size={15} />
                          )}

                          Save Banner
                        </button>

                        <button
                          type="button"
                          className="inline-flex items-center justify-center rounded-xl border border-red-100 bg-red-50 p-2.5 text-red-600 hover:bg-red-100 disabled:opacity-40"
                          disabled={
                            !banner.image ||
                            bannerBusy !== null
                          }
                          onClick={() => deleteBanner(index)}
                          title="Delete banner image"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      {bannerDirty.includes(index) && (
                        <p className="text-xs font-semibold text-amber-700">
                          Unsaved banner changes
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* PRODUCT SEARCH */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Search}
                  title="Add Popular Products"
                  description="Search products by name, slug or variant SKU."
                />
              </div>

              <div className="p-5">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    className={`${input} h-12 pl-11`}
                    placeholder="Search product name, slug or SKU..."
                    value={query}
                    onChange={(e) =>
                      setQuery(e.target.value)
                    }
                  />
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    {query.trim()
                      ? `${results.length} products found`
                      : "Start typing to search products"}
                  </p>

                  {searching && (
                    <span className="flex items-center gap-2 text-xs text-amber-700">
                      <Loader2
                        size={14}
                        className="animate-spin"
                      />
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
                        className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 p-3"
                      >
                        <img
                          src={
                            product.image ||
                            "/placeholder.png"
                          }
                          alt={product.name || "Product"}
                          className="h-16 w-16 shrink-0 rounded-xl bg-slate-50 object-contain p-1"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-xs font-bold text-slate-800">
                            {product.name}
                          </p>

                          <p className="mt-1 text-sm font-bold text-amber-800">
                            ৳ {formatPrice(
                              getProductPrice(product)
                            )}
                          </p>

                          <span
                            className={`text-[10px] font-semibold ${
                              product.inStock
                                ? "text-emerald-600"
                                : "text-red-500"
                            }`}
                          >
                            {product.inStock
                              ? "In Stock"
                              : "Out of Stock"}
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

                {/* EMPTY SEARCH */}

                {query.trim() &&
                  !searching &&
                  results.length === 0 && (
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
                  title="Most Popular Products"
                  description="Manage product badge and display order."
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
                      No Popular Products
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Search and add products above.
                    </p>
                  </div>
                ) : (
                  items.map((item, index) => {
                    const product = item.product;

                    return (
                      <div
                        key={getProductId(item)}
                        className="overflow-hidden rounded-2xl border border-slate-200"
                      >
                        <div className="flex flex-wrap items-center gap-3 bg-slate-50/70 p-4">
                          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6b3b0a] text-xs font-bold text-white">
                            {index + 1}
                          </div>

                          <img
                            src={
                              getProductImage(product) ||
                              "/placeholder.png"
                            }
                            alt={product.name || "Product"}
                            className="h-16 w-16 rounded-xl border border-slate-100 bg-white object-contain p-1"
                          />

                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-slate-800">
                              {product.name || "Product"}
                            </h3>

                            <p className="mt-1 text-sm font-semibold text-amber-800">
                              ৳ {formatPrice(
                                getProductPrice(product)
                              )}
                            </p>

                            <p className="mt-1 text-[10px] text-slate-400">
                              Display order: {index + 1}
                            </p>
                          </div>

                          {/* REORDER AND REMOVE */}

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              className={btn}
                              disabled={index === 0}
                              onClick={() =>
                                reorderProduct(
                                  index,
                                  index - 1
                                )
                              }
                              title="Move up"
                            >
                              <ArrowUp size={15} />
                            </button>

                            <button
                              type="button"
                              className={btn}
                              disabled={
                                index === items.length - 1
                              }
                              onClick={() =>
                                reorderProduct(
                                  index,
                                  index + 1
                                )
                              }
                              title="Move down"
                            >
                              <ArrowDown size={15} />
                            </button>

                            <button
                              type="button"
                              className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-600"
                              onClick={() =>
                                removeProduct(index)
                              }
                              title="Remove product"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        {/* PRODUCT OPTIONS */}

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
                              value={item.badge || "hot"}
                              onChange={(e) =>
                                patchItem(index, {
                                  badge: e.target.value,
                                })
                              }
                            >
                              {BADGES.map(([value, text]) => (
                                <option
                                  key={value}
                                  value={value}
                                >
                                  {text}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <p className={label}>
                              <span className="flex items-center gap-1.5">
                                <Activity size={13} />
                                Product Availability
                              </span>
                            </p>

                            <div
                              className={`rounded-xl border p-3 text-xs font-semibold ${
                                getProductStock(product) > 0
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-red-200 bg-red-50 text-red-600"
                              }`}
                            >
                              {getProductStock(product) > 0
                                ? `In Stock · ${getProductStock(product)}`
                                : "Out of Stock"}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* SAVE PRODUCTS */}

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
                  {busy ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}

                  Save Most Popular
                </button>
              </div>
            </section>

            {/* FOOTER */}

            <div className="flex flex-wrap items-center justify-between gap-3 pb-6">
              <p className="text-xs text-slate-400">
                Most Popular Management · Dazzle Admin
              </p>

              <p className="text-xs text-slate-400">
                {settings.isActive
                  ? "Most Popular section is enabled"
                  : "Most Popular section is disabled"}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
