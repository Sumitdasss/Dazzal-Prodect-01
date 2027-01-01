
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
  Save,
  Palette,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

const NEW_ARRIVALS_API = `${API_BASE}/newArrival`;
const PRODUCT_SEARCH_API = `${API_BASE}/products/search/smart`;

// ==========================================
// CONSTANTS
// ==========================================

const BADGES = [
  ["none", "No Badge"],
  ["new", "✨ New Arrival"],
  ["hot", "🔥 Hot"],
  ["exclusive", "⭐ Exclusive"],
];

const BACKGROUND_MODES = [
  {
    value: "none",
    label: "No Background",
    description: "Transparent / normal section background",
  },
  {
    value: "color",
    label: "Background Color",
    description: "Choose any custom HEX color",
  },
  {
    value: "image",
    label: "Background Image",
    description: "Upload your own background image",
  },
];

// ==========================================
// DEFAULT SETTINGS
// ==========================================

const DEFAULT_SETTINGS = {
  title: "New Arrivals",
  seeAllLink: "/new-arrivals",
  isActive: true,
  backgroundMode: "none",
  backgroundColor: "",
  backgroundImage: "",
  backgroundImagePublicId: "",
};

// ==========================================
// STYLES
// ==========================================

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-amber-700 focus:ring-4 focus:ring-amber-700/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#512c07] disabled:cursor-not-allowed disabled:opacity-50";

const card =
  "rounded-2xl border border-slate-200/80 bg-white shadow-sm";

const label =
  "mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500";

// ==========================================
// API HELPER
// ==========================================

async function apiFetch(url, options = {}) {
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
    throw new Error(
      `Invalid server response (${response.status})`
    );
  }

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message ||
        `Request failed (${response.status})`
    );
  }

  return result?.data ?? result;
}

// ==========================================
// HELPERS
// ==========================================

const isValidHex = (value) =>
  /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(
    String(value || "").trim()
  );

const normalizeHex = (value) => {
  const color = String(value || "").trim();

  if (!isValidHex(color)) {
    return "#ffffff";
  }

  if (color.length === 4) {
    return (
      "#" +
      color
        .slice(1)
        .split("")
        .map((char) => char + char)
        .join("")
    ).toLowerCase();
  }

  return color.toLowerCase();
};

const getProductId = (item) => {
  const product = item?.product ?? item;

  return typeof product === "object"
    ? product?._id || product?.id || ""
    : product || "";
};

const getProductImage = (product) => {
  const image =
    product?.image ||
    product?.images?.[0] ||
    product?.thumbnail ||
    "";

  if (typeof image === "string") {
    return image;
  }

  return (
    image?.url ||
    image?.secure_url ||
    "/placeholder.png"
  );
};

const getProductStock = (product) => {
  if (typeof product?.stock === "number") {
    return product.stock;
  }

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
  const oldPrice = Number(product?.oldPrice || 0);
  const discountPrice = Number(
    product?.discountPrice || 0
  );

  if (price > 0) return price;

  if (
    discountPrice > 0 &&
    oldPrice > 0 &&
    discountPrice < oldPrice
  ) {
    return discountPrice;
  }

  return oldPrice || 0;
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
      badge: item.badge || "new",
      isOfficial: Boolean(item.isOfficial),
    }));

const normalizeBanners = (banners = []) =>
  Array.isArray(banners) ? banners : [];

const normalizeSearchProducts = (result) => {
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
};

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
// MAIN ADMIN PAGE
// ==========================================

export default function AdminNewArrivalsPage() {
  // ========================================
  // SECTION SETTINGS
  // ========================================

  const [settings, setSettings] = useState({
    ...DEFAULT_SETTINGS,
  });

  const [items, setItems] = useState([]);
  const [banners, setBanners] = useState([]);

  // ========================================
  // BACKGROUND FILE
  // ========================================

  const [backgroundFile, setBackgroundFile] = useState(null);
  const [backgroundPreview, setBackgroundPreview] =
    useState("");

  const [backgroundDirty, setBackgroundDirty] =
    useState(false);

  // ========================================
  // PRODUCT SEARCH
  // ========================================

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // ========================================
  // BANNER DRAFT
  // ========================================

  const [draft, setDraft] = useState({
    file: null,
    link: "",
    alt: "",
    position: "top",
  });

  const [bannerPreview, setBannerPreview] =
    useState("");

  const [fileKey, setFileKey] = useState(0);

  // ========================================
  // UI STATES
  // ========================================

  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);

  const [dirty, setDirty] = useState(false);

  // ========================================
  // PREVIEW URL CLEANUP
  // ========================================

  useEffect(() => {
    return () => {
      if (backgroundPreview.startsWith("blob:")) {
        URL.revokeObjectURL(backgroundPreview);
      }

      if (bannerPreview.startsWith("blob:")) {
        URL.revokeObjectURL(bannerPreview);
      }
    };
  }, [backgroundPreview, bannerPreview]);

  // ========================================
  // MESSAGE
  // ========================================

  const showMessage = (text, isError = false) => {
    setMessage(text);
    setError(isError);
  };

  // ========================================
  // COMMON REQUEST RUNNER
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
      showMessage(
        err?.message || "Something went wrong.",
        true
      );
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // LOAD ADMIN DATA
  // GET /getAdminNewArrivals
  // ========================================

  const loadNewArrivals = useCallback(async () => {
    try {
      setLoading(true);
      setMessage("");
      setError(false);

      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/getAdminNewArrivals`
      );

      setSettings({
        title: data?.title || "New Arrivals",

        seeAllLink:
          data?.seeAllLink || "/new-arrivals",

        isActive: data?.isActive ?? true,

        backgroundMode:
          data?.backgroundMode || "none",

        backgroundColor:
          data?.backgroundColor || "",

        backgroundImage:
          data?.backgroundImage || "",

        backgroundImagePublicId:
          data?.backgroundImagePublicId || "",
      });

      setItems(normalizeItems(data?.items));
      setBanners(normalizeBanners(data?.banners));

      setBackgroundFile(null);
      setBackgroundPreview("");
      setBackgroundDirty(false);

      setDirty(false);
      setLoaded(true);
    } catch (err) {
      showMessage(
        err?.message || "Failed to load New Arrivals.",
        true
      );
    } finally {
      setLoading(false);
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
          setResults(products);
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
  // CHANGE SECTION SETTINGS
  // ========================================

  const changeSettings = (patch) => {
    setSettings((previous) => ({
      ...previous,
      ...patch,
    }));

    setDirty(true);
  };

  // ========================================
  // CHANGE ITEMS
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
  // SAVE SECTION + PRODUCTS
  // ========================================

  const saveSection = () =>
    run(async () => {
      const payload = {
        title: settings.title,
        seeAllLink: settings.seeAllLink,
        isActive: settings.isActive,

        items: items.map((item) => ({
          product: getProductId(item),
          badge: item.badge || "new",
          isOfficial: Boolean(item.isOfficial),
        })),
      };

      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/updateNewArrivals`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );

      setItems(
        normalizeItems(data?.items ?? items)
      );

      setSettings((previous) => ({
        ...previous,
        title: data?.title ?? previous.title,
        seeAllLink:
          data?.seeAllLink ?? previous.seeAllLink,
        isActive:
          data?.isActive ?? previous.isActive,
      }));

      setDirty(false);
    }, "New Arrivals saved successfully.");
  
  // ========================================
  // BACKGROUND MODE
  // ========================================

  const changeBackgroundMode = (mode) => {
    setSettings((previous) => ({
      ...previous,
      backgroundMode: mode,

      // No Background: Color clear
      // Color: old image is kept in DB until saved
      // Image: existing image can be reused
      backgroundColor:
        mode === "color"
          ? previous.backgroundColor || "#ffffff"
          : "",
    }));

    setBackgroundDirty(true);
  };

  // ========================================
  // BACKGROUND COLOR
  // ========================================

  const changeBackgroundColor = (color) => {
    setSettings((previous) => ({
      ...previous,
      backgroundColor: color,
      backgroundMode: "color",
    }));

    setBackgroundDirty(true);
  };

  // ========================================
  // BACKGROUND IMAGE SELECT
  // ========================================

  const selectBackgroundImage = (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showMessage("Only image files are allowed.", true);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage(
        "Background image must be less than 5MB.",
        true
      );
      return;
    }

    setBackgroundFile(file);
    setBackgroundPreview(URL.createObjectURL(file));

    setSettings((previous) => ({
      ...previous,
      backgroundMode: "image",
    }));

    setBackgroundDirty(true);
  };

  // ========================================
  // REMOVE BACKGROUND IMAGE
  // ========================================

  const removeBackgroundImage = () => {
    setBackgroundFile(null);
    setBackgroundPreview("");

    setSettings((previous) => ({
      ...previous,
      backgroundMode: "none",
      backgroundColor: "",
    }));

    setBackgroundDirty(true);
  };

  // ========================================
  // SAVE BACKGROUND
  // PUT /admin/updateBackground
  // ========================================

  const saveBackground = () => {
    if (busy || !backgroundDirty) return;

    const mode = settings.backgroundMode;

    if (
      mode === "color" &&
      !isValidHex(settings.backgroundColor)
    ) {
      showMessage(
        "Please enter a valid HEX color, e.g. #FF5733.",
        true
      );
      return;
    }

    if (
      mode === "image" &&
      !backgroundFile &&
      !settings.backgroundImage
    ) {
      showMessage(
        "Please upload a background image first.",
        true
      );
      return;
    }

    run(async () => {
      const formData = new FormData();

      formData.append("backgroundMode", mode);

      if (mode === "color") {
        formData.append(
          "backgroundColor",
          settings.backgroundColor.trim()
        );
      }

      if (mode === "image" && backgroundFile) {
        formData.append("image", backgroundFile);
      }

      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/admin/updateBackground`,
        {
          method: "PUT",
          body: formData,
        }
      );

      setSettings((previous) => ({
        ...previous,
        backgroundMode:
          data?.backgroundMode || mode,
        backgroundColor:
          data?.backgroundColor || "",
        backgroundImage:
          data?.backgroundImage || "",
        backgroundImagePublicId:
          data?.backgroundImagePublicId || "",
      }));

      setBackgroundFile(null);
      setBackgroundPreview("");
      setBackgroundDirty(false);
    }, "Section background saved successfully.");
  };

  // ========================================
  // ADD BANNER
  // ========================================

  const addBanner = (event) => {
    event.preventDefault();

    if (busy) return;

    const file = draft.file;

    if (!(file instanceof File)) {
      showMessage("Please select a banner image.", true);
      return;
    }

    if (!file.type.startsWith("image/")) {
      showMessage("Only image files are allowed.", true);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage(
        "Banner image must be less than 5MB.",
        true
      );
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
        normalizeBanners(data)
      );

      setDraft({
        file: null,
        link: "",
        alt: "",
        position: "top",
      });

      setBannerPreview("");
      setFileKey((previous) => previous + 1);
    }, "Banner added successfully.");
  };

  // ========================================
  // UPDATE BANNER
  // ========================================

  const updateBanner = (id, fields) =>
    run(async () => {
      const formData = new FormData();

      Object.entries(fields).forEach(([key, value]) => {
        if (value === undefined || value === null) {
          return;
        }

        formData.append(key, value);
      });

      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/admin/updateBanner/${id}`,
        {
          method: "PUT",
          body: formData,
        }
      );

      setBanners(normalizeBanners(data));
    }, "Banner updated successfully.");

  // ========================================
  // REORDER BANNERS
  // ========================================

  const reorderBanner = (from, to) => {
    if (busy) return;

    const reordered = move(banners, from, to);

    run(async () => {
      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/admin/banners/order`,
        {
          method: "PUT",
          body: JSON.stringify({
            ids: reordered.map((banner) => banner._id),
          }),
        }
      );

      setBanners(normalizeBanners(data));
    }, "Banner order updated successfully.");
  };

  // ========================================
  // DELETE BANNER
  // ========================================

  const deleteBanner = (id) => {
    if (busy) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this banner?"
      )
    ) {
      return;
    }

    run(async () => {
      const data = await apiFetch(
        `${NEW_ARRIVALS_API}/admin/deleteBanner/${id}`,
        {
          method: "DELETE",
        }
      );

      setBanners(normalizeBanners(data));
    }, "Banner deleted successfully.");
  };

  // ========================================
  // PRODUCT LIST HELPERS
  // ========================================

  const added = useMemo(
    () => new Set(items.map(getProductId)),
    [items]
  );

  const activeBanners = useMemo(
    () =>
      banners.filter(
        (banner) => banner.isActive
      ).length,
    [banners]
  );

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
        badge: "new",
        isOfficial: false,
      },
    ]);
  };

  const removeProduct = (index) => {
    changeItems(
      items.filter(
        (_, itemIndex) => itemIndex !== index
      )
    );
  };

  const reorderProduct = (from, to) => {
    changeItems(move(items, from, to));
  };

  // ========================================
  // BACKGROUND PREVIEW
  // ========================================

  const backgroundStyle = useMemo(() => {
    if (settings.backgroundMode === "color") {
      return isValidHex(settings.backgroundColor)
        ? {
            backgroundColor: settings.backgroundColor,
          }
        : {};
    }

    if (settings.backgroundMode === "image") {
      const image =
        backgroundPreview ||
        settings.backgroundImage;

      return image
        ? {
            backgroundImage: `url("${image}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
          }
        : {};
    }

    return {};
  }, [
    settings.backgroundMode,
    settings.backgroundColor,
    settings.backgroundImage,
    backgroundPreview,
  ]);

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
                Manage products, banners and section background.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadNewArrivals}
              disabled={busy || loading}
              className={btn}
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
                  Unable to load New Arrivals
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {message}
                </p>

                <button
                  type="button"
                  className={`${primary} mt-5`}
                  onClick={loadNewArrivals}
                  disabled={loading}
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

        {/* ==================================
            MAIN CONTENT
        ================================== */}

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

            {/* ==================================
                SECTION SETTINGS
            ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Settings2}
                  title="Section Settings"
                  description="Configure title, link and visibility."
                />
              </div>

              <div className="grid gap-5 p-5 md:grid-cols-2 lg:grid-cols-3">
                <label>
                  <span className={label}>
                    Section Title
                  </span>

                  <input
                    className={input}
                    value={settings.title}
                    disabled={busy}
                    onChange={(event) =>
                      changeSettings({
                        title: event.target.value,
                      })
                    }
                    placeholder="New Arrivals"
                  />
                </label>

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
                      disabled={busy}
                      onChange={(event) =>
                        changeSettings({
                          seeAllLink: event.target.value,
                        })
                      }
                      placeholder="/new-arrivals"
                    />
                  </div>
                </label>

                <div>
                  <span className={label}>
                    Section Visibility
                  </span>

                  <button
                    type="button"
                    disabled={busy}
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
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                <p className="text-xs text-slate-500">
                  Save Changes to update section settings.
                </p>

                {dirty && (
                  <span className="text-xs font-semibold text-amber-700">
                    Unsaved changes
                  </span>
                )}
              </div>
            </section>

            {/* ==================================
                BACKGROUND SETTINGS
            ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Palette}
                  title="Section Background"
                  description="Choose no background, a custom color or your own background image."
                />
              </div>

              <div className="space-y-5 p-5">

                {/* BACKGROUND MODE */}

                <div>
                  <span className={label}>
                    Background Type
                  </span>

                  <div className="grid gap-3 md:grid-cols-3">
                    {BACKGROUND_MODES.map((mode) => {
                      const selected =
                        settings.backgroundMode === mode.value;

                      return (
                        <button
                          key={mode.value}
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            changeBackgroundMode(mode.value)
                          }
                          className={`rounded-2xl border p-4 text-left transition ${
                            selected
                              ? "border-amber-700 bg-amber-50 ring-2 ring-amber-700/10"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-slate-800">
                              {mode.label}
                            </span>

                            <span
                              className={`h-4 w-4 rounded-full border-2 ${
                                selected
                                  ? "border-amber-700 bg-amber-700 ring-2 ring-amber-700/20"
                                  : "border-slate-300"
                              }`}
                            />
                          </span>

                          <span className="mt-2 block text-xs leading-5 text-slate-500">
                            {mode.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* COLOR MODE */}

                {settings.backgroundMode === "color" && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                    <span className={label}>
                      Custom Background Color
                    </span>

                    <div className="flex flex-wrap items-center gap-4">
                      <label className="flex h-16 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <input
                          type="color"
                          value={normalizeHex(
                            settings.backgroundColor
                          )}
                          disabled={busy}
                          onChange={(event) =>
                            changeBackgroundColor(
                              event.target.value
                            )
                          }
                          className="h-24 w-24 cursor-pointer border-0 p-0"
                          aria-label="Choose background color"
                        />
                      </label>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-800">
                          Choose any color
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Select from the color picker or enter a HEX value.
                        </p>

                        <input
                          type="text"
                          className={`${input} mt-3 font-mono font-bold uppercase`}
                          value={settings.backgroundColor}
                          disabled={busy}
                          maxLength={7}
                          spellCheck={false}
                          placeholder="#FF5733"
                          onChange={(event) =>
                            changeBackgroundColor(
                              event.target.value
                            )
                          }
                        />
                      </div>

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

                    {!isValidHex(settings.backgroundColor) && (
                      <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                        Enter a valid HEX color, for example #FF5733.
                      </p>
                    )}
                  </div>
                )}

                {/* IMAGE MODE */}

                {settings.backgroundMode === "image" && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                    <span className={label}>
                      Background Image
                    </span>

                    <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4 transition hover:border-amber-600">
                      {backgroundPreview ||
                      settings.backgroundImage ? (
                        <img
                          src={
                            backgroundPreview ||
                            settings.backgroundImage
                          }
                          alt="Background preview"
                          className="max-h-64 w-full rounded-xl object-cover"
                        />
                      ) : (
                        <>
                          <Upload
                            size={30}
                            className="text-amber-700"
                          />

                          <p className="mt-3 text-sm font-bold text-slate-700">
                            Upload Background Image
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            JPG, PNG or WebP · Maximum 5MB
                          </p>
                        </>
                      )}

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={busy}
                        onChange={(event) => {
                          selectBackgroundImage(
                            event.target.files?.[0]
                          );

                          event.target.value = "";
                        }}
                      />
                    </label>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        className={btn}
                        disabled={busy}
                        onClick={() =>
                          document
                            .getElementById(
                              "new-arrival-background-file"
                            )
                            ?.click()
                        }
                      >
                        <Upload size={14} />
                        Choose Image
                      </button>

                      <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                        disabled={busy}
                        onClick={removeBackgroundImage}
                      >
                        <Trash2 size={14} />
                        Remove Background
                      </button>
                    </div>

                    {/* Hidden input for Choose Image button */}

                    <input
                      id="new-arrival-background-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={busy}
                      onChange={(event) => {
                        selectBackgroundImage(
                          event.target.files?.[0]
                        );

                        event.target.value = "";
                      }}
                    />

                    <p className="mt-3 text-[11px] text-slate-500">
                      Image mode requires an uploaded image. Saving will replace the previous background image.
                    </p>
                  </div>
                )}

                {/* NONE MODE */}

                {settings.backgroundMode === "none" && (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
                    <EyeOff
                      size={28}
                      className="mx-auto text-slate-400"
                    />

                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      No Background Selected
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      The New Arrivals section will use its normal transparent background.
                    </p>
                  </div>
                )}

                {/* LIVE PREVIEW */}

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className={label}>
                      Live Background Preview
                    </span>

                    <span className="text-[10px] font-semibold text-slate-400">
                      {settings.backgroundMode === "none"
                        ? "No background"
                        : settings.backgroundMode === "color"
                          ? "Custom color"
                          : "Background image"}
                    </span>
                  </div>

                  <div
                    className="min-h-48 overflow-hidden rounded-2xl border border-slate-200 p-5 transition-all"
                    style={backgroundStyle}
                  >
                    <div className="rounded-xl bg-white/90 p-4 shadow-sm backdrop-blur-sm">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-xl font-extrabold text-slate-900">
                          {settings.title || "New Arrivals"}
                        </h3>

                        <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                          See All
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {[1, 2, 3, 4].map((number) => (
                          <div
                            key={number}
                            className="rounded-xl border border-slate-100 bg-white p-3"
                          >
                            <div className="aspect-square rounded-lg bg-slate-100" />

                            <div className="mt-3 h-2 rounded bg-slate-100" />

                            <div className="mt-2 h-2 w-2/3 rounded bg-slate-100" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* SAVE BACKGROUND */}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      Background settings are saved separately from products.
                    </p>

                    {backgroundDirty && (
                      <p className="mt-1 text-xs font-semibold text-amber-700">
                        Unsaved background changes
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    className={primary}
                    disabled={
                      busy ||
                      !backgroundDirty ||
                      (settings.backgroundMode === "color" &&
                        !isValidHex(settings.backgroundColor)) ||
                      (settings.backgroundMode === "image" &&
                        !backgroundFile &&
                        !settings.backgroundImage)
                    }
                    onClick={saveBackground}
                  >
                    {busy ? (
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />
                    ) : (
                      <Save size={16} />
                    )}

                    Save Background
                  </button>
                </div>
              </div>
            </section>

            {/* ==================================
                BANNER MANAGEMENT
            ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={ImagePlus}
                  title="New Arrivals Banners"
                  description="Upload, edit, reorder and choose top or bottom banner position."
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
                    <span className={label}>
                      Banner Image
                    </span>

                    <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4 hover:border-amber-600">
                      {bannerPreview ? (
                        <img
                          src={bannerPreview}
                          alt="Banner preview"
                          className="max-h-52 w-full rounded-xl object-contain"
                        />
                      ) : (
                        <>
                          <ImagePlus
                            size={25}
                            className="text-amber-700"
                          />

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
                        onChange={(event) => {
                          const file =
                            event.target.files?.[0] || null;

                          if (!file) return;

                          if (!file.type.startsWith("image/")) {
                            showMessage(
                              "Only image files are allowed.",
                              true
                            );
                            return;
                          }

                          if (file.size > 5 * 1024 * 1024) {
                            showMessage(
                              "Image size must be less than 5MB.",
                              true
                            );
                            return;
                          }

                          setDraft((previous) => ({
                            ...previous,
                            file,
                          }));

                          setBannerPreview(
                            URL.createObjectURL(file)
                          );
                        }}
                      />
                    </label>

                    {draft.file && (
                      <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                        <span className="truncate">
                          {draft.file.name}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setDraft((previous) => ({
                              ...previous,
                              file: null,
                            }));

                            setBannerPreview("");
                            setFileKey((previous) => previous + 1);
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}
                  </div>

                  <label>
                    <span className={label}>
                      Banner Link
                    </span>

                    <input
                      className={input}
                      placeholder="/products/iphone"
                      value={draft.link}
                      disabled={busy}
                      onChange={(event) =>
                        setDraft((previous) => ({
                          ...previous,
                          link: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    <span className={label}>
                      Alt Text
                    </span>

                    <input
                      className={input}
                      placeholder="Banner description"
                      value={draft.alt}
                      disabled={busy}
                      onChange={(event) =>
                        setDraft((previous) => ({
                          ...previous,
                          alt: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    <span className={label}>
                      Banner Position
                    </span>

                    <select
                      className={input}
                      value={draft.position}
                      disabled={busy}
                      onChange={(event) =>
                        setDraft((previous) => ({
                          ...previous,
                          position: event.target.value,
                        }))
                      }
                    >
                      <option value="top">
                        Above New Arrivals
                      </option>

                      <option value="bottom">
                        Below New Arrivals
                      </option>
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
                            src={
                              banner.image ||
                              "/placeholder.png"
                            }
                            alt={
                              banner.alt ||
                              "New Arrivals banner"
                            }
                            className="aspect-[20/11] w-full object-cover"
                          />

                          <span
                            className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-bold text-white ${
                              banner.isActive
                                ? "bg-emerald-500"
                                : "bg-slate-800"
                            }`}
                          >
                            {banner.isActive
                              ? "Active"
                              : "Hidden"}
                          </span>

                          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[10px] font-semibold text-white">
                            #{index + 1}
                          </span>
                        </div>

                        <div className="space-y-3 p-4">
                          <label className="block">
                            <span className={label}>
                              Banner Link
                            </span>

                            <input
                              className={input}
                              defaultValue={banner.link || ""}
                              disabled={busy}
                              onBlur={(event) => {
                                if (
                                  event.target.value !==
                                  (banner.link || "")
                                ) {
                                  updateBanner(banner._id, {
                                    link: event.target.value,
                                  });
                                }
                              }}
                            />
                          </label>

                          <label className="block">
                            <span className={label}>
                              Alt Text
                            </span>

                            <input
                              className={input}
                              defaultValue={banner.alt || ""}
                              disabled={busy}
                              onBlur={(event) => {
                                if (
                                  event.target.value !==
                                  (banner.alt || "")
                                ) {
                                  updateBanner(banner._id, {
                                    alt: event.target.value,
                                  });
                                }
                              }}
                            />
                          </label>

                          <label className="block">
                            <span className={label}>
                              Banner Position
                            </span>

                            <select
                              className={input}
                              value={banner.position || "top"}
                              disabled={busy}
                              onChange={(event) =>
                                updateBanner(banner._id, {
                                  position: event.target.value,
                                })
                              }
                            >
                              <option value="top">
                                Above New Arrivals
                              </option>

                              <option value="bottom">
                                Below New Arrivals
                              </option>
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
                                onChange={(event) => {
                                  const file =
                                    event.target.files?.[0];

                                  if (!file) return;

                                  if (!file.type.startsWith("image/")) {
                                    showMessage(
                                      "Only image files are allowed.",
                                      true
                                    );
                                  } else if (
                                    file.size > 5 * 1024 * 1024
                                  ) {
                                    showMessage(
                                      "Image size must be less than 5MB.",
                                      true
                                    );
                                  } else {
                                    updateBanner(banner._id, {
                                      image: file,
                                    });
                                  }

                                  event.target.value = "";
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

                              {banner.isActive
                                ? "Hide"
                                : "Show"}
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
                                busy ||
                                index === banners.length - 1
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
                              className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                              disabled={busy}
                              onClick={() =>
                                deleteBanner(banner._id)
                              }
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

            {/* ==================================
                PRODUCT SEARCH
            ================================== */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Search}
                  title="Add New Arrival Products"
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

                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {results.map((product) => {
                    const isAdded = added.has(product._id);

                    return (
                      <div
                        key={product._id}
                        className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 p-3"
                      >
                        <img
                          src={getProductImage(product)}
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
                              getProductStock(product) > 0
                                ? "text-emerald-600"
                                : "text-red-500"
                            }`}
                          >
                            {getProductStock(product) > 0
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
                          onClick={() =>
                            addProduct(product)
                          }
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
                  items.map((item, index) => {
                    const product = item.product;

                    return (
                      <div
                        key={getProductId(item)}
                        className="overflow-hidden rounded-2xl border border-slate-200"
                      >
                        <div className="flex flex-wrap items-center gap-3 bg-slate-50/70 p-4">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6b3b0a] text-xs font-bold text-white">
                            {index + 1}
                          </div>

                          <img
                            src={getProductImage(product)}
                            alt={product.name || "Product"}
                            className="h-16 w-16 rounded-xl border border-slate-100 bg-white object-contain p-1"
                          />

                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-slate-800">
                              {product.name}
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

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              className={btn}
                              disabled={busy || index === 0}
                              onClick={() =>
                                reorderProduct(index, index - 1)
                              }
                            >
                              <ArrowUp size={15} />
                            </button>

                            <button
                              type="button"
                              className={btn}
                              disabled={
                                busy ||
                                index === items.length - 1
                              }
                              onClick={() =>
                                reorderProduct(index, index + 1)
                              }
                            >
                              <ArrowDown size={15} />
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-600"
                              onClick={() =>
                                removeProduct(index)
                              }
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
                              value={item.badge || "new"}
                              disabled={busy}
                              onChange={(event) =>
                                patchItem(index, {
                                  badge: event.target.value,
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
                                checked={Boolean(item.isOfficial)}
                                disabled={busy}
                                onChange={(event) =>
                                  patchItem(index, {
                                    isOfficial:
                                      event.target.checked,
                                  })
                                }
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* SAVE FOOTER */}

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

                  Save New Arrivals
                </button>
              </div>
            </section>

            {/* FOOTER */}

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
