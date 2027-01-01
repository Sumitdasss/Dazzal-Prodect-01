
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
  Flame,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShoppingBag,
  Trash2,
  Save,
  X,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

const HOT_DEAL_API = `${API_BASE}/HotDeal`;

const PRODUCT_SEARCH_API = `${API_BASE}/products/search/smart`;

// ==========================================
// CONSTANTS
// ==========================================

const BADGES = [
  {
    value: "none",
    label: "No Badge",
  },
  {
    value: "high-demand",
    label: "🔥 High Demand",
  },
  {
    value: "hot",
    label: "🔥 Hot Product",
  },
  {
    value: "top-selling",
    label: "🏆 Top Selling",
  },
];

const DEFAULT_SETTINGS = {
  title: "Hot Deal of the Day",
  seeAllLink: "/hot-deals",
  isActive: true,
  backgroundColor: "#222222",
};

// ==========================================
// API HELPER
// ==========================================

async function apiFetch(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error(
      `Invalid server response (${response.status})`
    );
  }

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message || `Request failed (${response.status})`
    );
  }

  return result?.data ?? result;
}

// ==========================================
// HELPERS
// ==========================================

const getProductId = (item) => {
  const product = item?.product ?? item;

  return typeof product === "object"
    ? product?._id || product?.id || ""
    : product || "";
};

const getProductImage = (product) => {
  const image =
    product?.images?.[0] ||
    product?.image ||
    product?.thumbnail ||
    "";

  if (typeof image === "string") {
    return image;
  }

  return image?.url || image?.secure_url || "";
};

const getProductStock = (product) => {
  const variants = Array.isArray(product?.variants)
    ? product.variants
    : [];

  if (variants.length) {
    return variants.reduce(
      (total, variant) =>
        total + Number(variant?.stock || 0),
      0
    );
  }

  return Number(product?.stock || 0);
};

const getProductPrice = (product) => {
  const price = Number(product?.price || 0);

  const discountPrice = Number(
    product?.discountPrice || 0
  );

  return (
    discountPrice > 0 &&
    discountPrice < price
  )
    ? discountPrice
    : price;
};

const formatPrice = (price) =>
  Number(price || 0).toLocaleString("en-BD");

// ==========================================
// HEX COLOR VALIDATION
// ==========================================

const isValidHex = (value) =>
  /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(
    String(value || "").trim()
  );

// Color Picker-এর জন্য 3 digit HEX-কে 6 digit করা

const normalizeHex = (value) => {
  const color = String(value || "").trim();

  if (!isValidHex(color)) {
    return "#222222";
  }

  if (color.length === 4) {
    return (
      "#" +
      color
        .slice(1)
        .split("")
        .map((char) => char + char)
        .join("")
    );
  }

  return color;
};

// ==========================================
// NORMALIZE PRODUCTS
// ==========================================

function normalizeItems(items) {
  if (!Array.isArray(items)) return [];

  return items
    .filter(
      (item) =>
        item?.product &&
        typeof item.product === "object" &&
        item.product._id
    )
    .map((item) => ({
      ...item,
      badge: item.badge || "hot",
    }));
}

// ==========================================
// NORMALIZE SEARCH RESPONSE
// ==========================================

function normalizeSearchProducts(result) {
  const candidates = [
    result?.products,
    result?.data?.products,
    result?.data?.data?.products,
    result?.result?.products,
    result?.result,
    result?.data,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  return [];
}

// ==========================================
// MOVE PRODUCT
// ==========================================

function moveItem(list, from, to) {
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
}

// ==========================================
// STYLE
// ==========================================

const card =
  "rounded-2xl border border-slate-200/80 bg-white shadow-sm";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-amber-700 focus:ring-4 focus:ring-amber-700/10 disabled:bg-slate-50";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#512c07] disabled:cursor-not-allowed disabled:opacity-50";

const label =
  "mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500";

// ==========================================
// STAT CARD
// ==========================================

function StatCard({
  icon: Icon,
  title,
  value,
  color = "amber",
}) {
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
// MAIN ADMIN PAGE
// ==========================================

export default function HotDealAdminPage() {
  // ========================================
  // SETTINGS
  // ========================================

  const [settings, setSettings] = useState({
    ...DEFAULT_SETTINGS,
  });

  const [items, setItems] = useState([]);

  // ========================================
  // PRODUCT SEARCH
  // ========================================

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // ========================================
  // UI STATES
  // ========================================

  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [dirty, setDirty] = useState(false);

  // ========================================
  // MESSAGE
  // ========================================

  const showMessage = (text, isError = false) => {
    setMessage(text);
    setError(isError);
  };

  // ========================================
  // LOAD ADMIN DATA
  // GET /api/HotDeal/getAdminHotDeal
  // ========================================

  const loadHotDeal = useCallback(async () => {
    try {
      setLoading(true);
      setMessage("");
      setError(false);

      const data = await apiFetch(
        `${HOT_DEAL_API}/getAdminHotDeal`
      );

      setSettings({
        title:
          data?.title || DEFAULT_SETTINGS.title,

        seeAllLink:
          data?.seeAllLink || DEFAULT_SETTINGS.seeAllLink,

        isActive:
          data?.isActive ?? true,

        backgroundColor:
          isValidHex(data?.backgroundColor)
            ? data.backgroundColor
            : DEFAULT_SETTINGS.backgroundColor,
      });

      setItems(
        normalizeItems(data?.items)
      );

      setDirty(false);
      setLoaded(true);
    } catch (err) {
      showMessage(err.message, true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHotDeal();
  }, [loadHotDeal]);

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

    const controller = new AbortController();

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        setSearching(true);

        const url = new URL(PRODUCT_SEARCH_API);

        url.searchParams.set("q", searchText);
        url.searchParams.set("limit", "20");

        const response = await fetch(url.toString(), {
          credentials: "include",

          headers: {
            Accept: "application/json",
          },

          cache: "no-store",
          signal: controller.signal,
        });

        let result;

        try {
          result = await response.json();
        } catch {
          throw new Error(
            "Invalid product search response."
          );
        }

        if (
          !response.ok ||
          result?.success === false
        ) {
          throw new Error(
            result?.message || "Product search failed."
          );
        }

        const products =
          normalizeSearchProducts(result);

        if (!cancelled) {
          setResults(
            products.map((product) => ({
              ...product,

              image: getProductImage(product),

              inStock: getProductStock(product) > 0,
            }))
          );
        }
      } catch (err) {
        if (
          err.name !== "AbortError" &&
          !cancelled
        ) {
          setResults([]);

          showMessage(err.message, true);
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;

      clearTimeout(timer);

      controller.abort();
    };
  }, [query]);

  // ========================================
  // CHANGE SETTINGS
  // ========================================

  const changeSettings = (patch) => {
    setSettings((previous) => ({
      ...previous,
      ...patch,
    }));

    setDirty(true);
  };

  // ========================================
  // CHANGE PRODUCTS
  // ========================================

  const changeItems = (nextItems) => {
    setItems(nextItems);
    setDirty(true);
  };

  const patchItem = (index, patch) => {
    changeItems(
      items.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, ...patch }
          : item
      )
    );
  };

  // ========================================
  // SELECTED PRODUCT IDS
  // ========================================

  const added = useMemo(
    () =>
      new Set(
        items
          .map(getProductId)
          .filter(Boolean)
      ),
    [items]
  );

  // ========================================
  // ADD PRODUCT
  // ========================================

  const addProduct = (product) => {
    if (
      !product?._id ||
      added.has(product._id)
    ) {
      return;
    }

    changeItems([
      ...items,
      {
        product,
        badge: "hot",
      },
    ]);
  };

  // ========================================
  // REMOVE PRODUCT
  // ========================================

  const removeProduct = (index) => {
    changeItems(
      items.filter(
        (_, itemIndex) => itemIndex !== index
      )
    );
  };

  // ========================================
  // REORDER PRODUCT
  // ========================================

  const reorderProduct = (from, to) => {
    changeItems(
      moveItem(items, from, to)
    );
  };

  // ========================================
  // SAVE HOT DEAL
  // PUT /api/HotDeal/admin/updateHotDeal
  // ========================================

  const saveHotDeal = async () => {
    if (busy) return;

    if (!isValidHex(settings.backgroundColor)) {
      showMessage(
        "Please enter a valid HEX color, e.g. #FF5733.",
        true
      );

      return;
    }

    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const payload = {
        title: settings.title,

        seeAllLink: settings.seeAllLink,

        isActive: settings.isActive,

        backgroundColor:
          settings.backgroundColor.trim().toLowerCase(),

        items: items.map((item) => ({
          product: getProductId(item),

          badge: item.badge || "hot",
        })),
      };

      const data = await apiFetch(
        `${HOT_DEAL_API}/admin/updateHotDeal`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );

      if (Array.isArray(data?.items)) {
        setItems(
          normalizeItems(data.items)
        );
      }

      if (data?.backgroundColor) {
        setSettings((previous) => ({
          ...previous,
          backgroundColor: data.backgroundColor,
        }));
      }

      setDirty(false);

      showMessage(
        "Hot Deal saved successfully."
      );
    } catch (err) {
      showMessage(err.message, true);
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // STATISTICS
  // ========================================

  const inStockCount = useMemo(
    () =>
      items.filter(
        (item) =>
          getProductStock(item.product) > 0
      ).length,
    [items]
  );

  const outOfStockCount =
    items.length - inStockCount;

  // ========================================
  // PREVIEW TEXT COLOR
  // ========================================

  const previewTextColor = useMemo(() => {
    const hex = normalizeHex(
      settings.backgroundColor
    ).replace("#", "");

    const red = parseInt(hex.slice(0, 2), 16);
    const green = parseInt(hex.slice(2, 4), 16);
    const blue = parseInt(hex.slice(4, 6), 16);

    const luminance =
      (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

    return luminance > 0.58
      ? "#242424"
      : "#ffffff";
  }, [settings.backgroundColor]);

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <div className="mx-auto max-w-[1450px] space-y-6 p-4 md:p-6 lg:p-8">

        {/* ==================================
            HEADER
        ================================== */}

        <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-[#222222] p-3.5 text-white shadow-lg">
              <Flame size={27} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">
                  Hot Deal Management
                </h1>

                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-800">
                  Admin Panel
                </span>
              </div>

              <p className="mt-1.5 text-sm text-slate-500">
                Manage deal products, badges and section background.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadHotDeal}
              disabled={loading || busy}
              className={button}
            >
              <RefreshCw
                size={15}
                className={
                  loading ? "animate-spin" : ""
                }
              />

              Refresh
            </button>

            <button
              type="button"
              onClick={saveHotDeal}
              disabled={
                !loaded ||
                busy ||
                !dirty
              }
              className={primary}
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

        {/* ==================================
            MESSAGE
        ================================== */}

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

        {/* ==================================
            LOADING
        ================================== */}

        {loading && !loaded && (
          <div
            className={`${card} flex items-center justify-center gap-3 p-12`}
          >
            <Loader2
              size={25}
              className="animate-spin text-amber-700"
            />

            <span className="text-sm text-slate-500">
              Loading Hot Deal...
            </span>
          </div>
        )}

        {/* ==================================
            CONTENT
        ================================== */}

        {loaded && (
          <>
            {/* ==================================
                STATISTICS
            ================================== */}

            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard
                icon={ShoppingBag}
                title="Selected Products"
                value={items.length}
                color="amber"
              />

              <StatCard
                icon={Package}
                title="In Stock"
                value={inStockCount}
                color="green"
              />

              <StatCard
                icon={EyeOff}
                title="Out of Stock"
                value={outOfStockCount}
                color="red"
              />

              <StatCard
                icon={Eye}
                title="Visibility"
                value={
                  settings.isActive
                    ? "Active"
                    : "Hidden"
                }
                color="blue"
              />
            </section>

            {/* ==================================
                SECTION SETTINGS
            ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-amber-50 p-2.5 text-amber-800">
                    <Settings2 size={20} />
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Section Settings
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Configure title, link, visibility and custom background color.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 p-5 md:grid-cols-2">

                {/* TITLE */}

                <label>
                  <span className={label}>
                    Section Title
                  </span>

                  <input
                    className={input}
                    value={settings.title}
                    onChange={(event) =>
                      changeSettings({
                        title: event.target.value,
                      })
                    }
                    placeholder="Hot Deal of the Day"
                  />
                </label>

                {/* SEE ALL LINK */}

                <label>
                  <span className={label}>
                    See All Link
                  </span>

                  <input
                    className={input}
                    value={settings.seeAllLink}
                    onChange={(event) =>
                      changeSettings({
                        seeAllLink: event.target.value,
                      })
                    }
                    placeholder="/hot-deals"
                  />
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
                        className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                          settings.isActive
                            ? "translate-x-4"
                            : ""
                        }`}
                      />
                    </span>
                  </button>
                </div>

                {/* ==================================
                    CUSTOM BACKGROUND COLOR
                ================================== */}

                <div>
                  <span className={label}>
                    Custom Section Background Color
                  </span>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4">

                    {/* COLOR PICKER */}

                    <div className="flex flex-wrap items-center gap-4">

                      <label className="flex h-16 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-slate-200 shadow-sm">
                        <input
                          type="color"
                          value={normalizeHex(
                            settings.backgroundColor
                          )}
                          onChange={(event) =>
                            changeSettings({
                              backgroundColor: event.target.value,
                            })
                          }
                          className="h-24 w-24 cursor-pointer border-0 p-0"
                          aria-label="Choose custom background color"
                        />
                      </label>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-800">
                          Choose Your Own Color
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Select any color using the picker or enter a HEX code.
                        </p>

                        <input
                          type="text"
                          value={settings.backgroundColor}
                          onChange={(event) =>
                            changeSettings({
                              backgroundColor:
                                event.target.value,
                            })
                          }
                          placeholder="#222222"
                          maxLength={7}
                          spellCheck={false}
                          className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-bold uppercase text-slate-800 outline-none focus:border-amber-700 focus:ring-4 focus:ring-amber-700/10"
                        />
                      </div>

                      {/* COLOR PREVIEW */}

                      <div className="flex flex-col items-center gap-1">
                        <span
                          className="h-14 w-14 rounded-xl border border-slate-200 shadow-inner"
                          style={{
                            backgroundColor: isValidHex(
                              settings.backgroundColor
                            )
                              ? settings.backgroundColor
                              : "transparent",
                          }}
                        />

                        <span className="text-[9px] font-semibold text-slate-400">
                          Preview
                        </span>
                      </div>
                    </div>

                    {/* VALIDATION */}

                    {!isValidHex(settings.backgroundColor) && (
                      <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                        Please enter a valid HEX color, for example #FF5733.
                      </p>
                    )}

                  </div>
                </div>
              </div>

              {/* ==================================
                  LIVE BACKGROUND PREVIEW
              ================================== */}

              <div className="border-t border-slate-100 p-5">
                <p className={label}>
                  Live Background Preview
                </p>

                <div
                  className="overflow-hidden rounded-2xl p-5 transition-colors duration-300"
                  style={{
                    backgroundColor: isValidHex(
                      settings.backgroundColor
                    )
                      ? settings.backgroundColor
                      : "transparent",

                    color: previewTextColor,
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xl font-bold">
                      {settings.title ||
                        "Hot Deal of the Day"}
                    </h3>

                    <span className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-gray-800">
                      See all
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {[1, 2, 3, 4, 5].map((number) => (
                      <div
                        key={number}
                        className={`rounded-xl p-3 text-center ${
                          number > 2
                            ? "hidden sm:block"
                            : ""
                        }`}
                        style={{
                          background: "#ffffff",
                          color: "#262626",
                        }}
                      >
                        <Package
                          size={25}
                          className="mx-auto text-gray-400"
                        />

                        <div className="mt-2 h-2 rounded bg-gray-100" />

                        <div className="mx-auto mt-2 h-2 w-1/2 rounded bg-gray-100" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* SETTINGS FOOTER */}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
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

            {/* ==================================
                PRODUCT SEARCH
            ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-amber-50 p-2.5 text-amber-800">
                    <Search size={20} />
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Add Hot Deal Products
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Search by product name, slug or variant SKU.
                    </p>
                  </div>
                </div>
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
                    onChange={(event) =>
                      setQuery(event.target.value)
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
                            "/images/placeholder.png"
                          }
                          alt={product.name || "Product"}
                          className="h-16 w-16 shrink-0 rounded-xl bg-slate-50 object-contain p-1"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-xs font-bold text-slate-800">
                            {product.name}
                          </p>

                          <p className="mt-1 text-sm font-bold text-amber-800">
                            ৳{formatPrice(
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
                          disabled={isAdded}
                          onClick={() =>
                            addProduct(product)
                          }
                          className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold ${
                            isAdded
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-[#6b3b0a] text-white"
                          }`}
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

                {/* NO RESULTS */}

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

            {/* ==================================
                SELECTED PRODUCTS
            ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-amber-50 p-2.5 text-amber-800">
                      <Flame size={20} />
                    </div>

                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Selected Hot Deal Products
                      </h2>

                      <p className="mt-1 text-xs text-slate-500">
                        Change product order and badge.
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {items.length} selected
                  </span>
                </div>
              </div>

              <div className="space-y-4 p-5">
                {items.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 py-14 text-center">
                    <ShoppingBag
                      size={30}
                      className="mx-auto text-slate-300"
                    />

                    <h3 className="mt-4 text-sm font-bold text-slate-700">
                      No Hot Deal Products
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Search and add products above.
                    </p>
                  </div>
                ) : (
                  items.map((item, index) => {
                    const product = item.product;

                    const stock =
                      getProductStock(product);

                    return (
                      <div
                        key={getProductId(item)}
                        className="overflow-hidden rounded-2xl border border-slate-200"
                      >
                        {/* PRODUCT HEADER */}

                        <div className="flex flex-wrap items-center gap-3 bg-slate-50/70 p-3 sm:p-4">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#222222] text-xs font-bold text-white">
                            {index + 1}
                          </div>

                          <img
                            src={
                              getProductImage(product) ||
                              "/images/placeholder.png"
                            }
                            alt={product.name || "Product"}
                            className="h-16 w-16 shrink-0 rounded-xl border border-slate-100 bg-white object-contain p-1"
                          />

                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-slate-800">
                              {product.name || "Product"}
                            </h3>

                            <p className="mt-1 text-sm font-bold text-amber-800">
                              ৳{formatPrice(
                                getProductPrice(product)
                              )}
                            </p>

                            <p className="mt-1 text-[10px] text-slate-400">
                              Display order: {index + 1}
                            </p>
                          </div>

                          {/* ACTIONS */}

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              className={button}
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
                              className={button}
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
                              onClick={() =>
                                removeProduct(index)
                              }
                              className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-600 hover:bg-red-100"
                              title="Remove product"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        {/* PRODUCT SETTINGS */}

                        <div className="grid gap-4 p-4 md:grid-cols-2">

                          {/* BADGE */}

                          <div>
                            <p className={label}>
                              Product Badge
                            </p>

                            <select
                              className={input}
                              value={item.badge || "hot"}
                              onChange={(event) =>
                                patchItem(index, {
                                  badge: event.target.value,
                                })
                              }
                            >
                              {BADGES.map((badge) => (
                                <option
                                  key={badge.value}
                                  value={badge.value}
                                >
                                  {badge.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* STOCK */}

                          <div>
                            <p className={label}>
                              Product Availability
                            </p>

                            <div
                              className={`rounded-xl border p-3 text-xs font-semibold ${
                                stock > 0
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-red-200 bg-red-50 text-red-600"
                              }`}
                            >
                              {stock > 0
                                ? `In Stock · ${stock}`
                                : "Out of Stock"}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* ==================================
                  SAVE FOOTER
              ================================== */}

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
                  onClick={saveHotDeal}
                >
                  {busy ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}

                  Save Hot Deal
                </button>
              </div>
            </section>

            {/* ==================================
                FOOTER
            ================================== */}

            <div className="flex flex-wrap items-center justify-between gap-3 pb-6">
              <p className="text-xs text-slate-400">
                Hot Deal Management · Dazzle Admin
              </p>

              <p className="text-xs text-slate-400">
                {settings.isActive
                  ? "Hot Deal section is enabled"
                  : "Hot Deal section is disabled"}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
