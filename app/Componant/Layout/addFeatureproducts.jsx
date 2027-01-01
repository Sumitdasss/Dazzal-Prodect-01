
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
  Palette,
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
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

const FEATURE_API = `${API_BASE}/FeatureProduct`;
const PRODUCT_SEARCH_API = `${API_BASE}/products/search/smart`;

const MAX_BANNERS = 2;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

// ==========================================
// CONSTANTS
// ==========================================

const BADGES = [
  ["none", "No Badge"],
  ["hot", "🔥 Hot Product"],
  ["top-selling", "🏆 Top Selling"],
  ["high-demand", "🔥 High Demand"],
];

const DEFAULT_SETTINGS = {
  title: "Feature Products",
  seeAllLink: "/feature-products",
  isActive: true,
};

const DEFAULT_BACKGROUND = {
  backgroundMode: "none",
  backgroundColor: "",
  backgroundImage: "",
};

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

const getErrorMessage = (error) =>
  error?.message || "Something went wrong.";

const getProductId = (item) => {
  const product = item?.product ?? item;

  return typeof product === "object"
    ? product?._id || product?.id || ""
    : product || "";
};

const getImageUrl = (image) => {
  if (!image) return "";

  if (typeof image === "string") {
    return image;
  }

  return (
    image.url ||
    image.secure_url ||
    image.src ||
    ""
  );
};

const getProductImage = (product) =>
  getImageUrl(product?.image) ||
  getImageUrl(product?.images?.[0]) ||
  getImageUrl(product?.thumbnail) ||
  "/placeholder.png";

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

  if (typeof product?.stock === "number") {
    return product.stock;
  }

  return 0;
};

const getProductPrice = (product) => {
  const price = Number(product?.price || 0);
  const discountPrice = Number(product?.discountPrice || 0);

  return (
    discountPrice > 0 &&
    price > 0 &&
    discountPrice < price
  )
    ? discountPrice
    : price;
};

const formatPrice = (price) =>
  Number(price || 0).toLocaleString("en-BD");

const isValidHex = (value) =>
  /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(
    String(value || "").trim()
  );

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
      badge: item.badge || "hot",
      isOfficial: Boolean(item.isOfficial),
    }));

const normalizeBanners = (banners = []) =>
  (Array.isArray(banners) ? banners : [])
    .slice(0, MAX_BANNERS);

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

const extractBanners = (data) => {
  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.banners)) {
    return data.banners;
  }

  return [];
};

const moveItem = (list, from, to) => {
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
// STYLE
// ==========================================

const card =
  "rounded-2xl border border-slate-200/80 bg-white shadow-sm";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-amber-700 focus:ring-4 focus:ring-amber-700/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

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

export default function FeatureProductsAdminPage() {
  const [settings, setSettings] = useState(
    DEFAULT_SETTINGS
  );

  const [background, setBackground] = useState(
    DEFAULT_BACKGROUND
  );

  const [items, setItems] = useState([]);
  const [banners, setBanners] = useState([]);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const [sectionDirty, setSectionDirty] = useState(false);
  const [backgroundDirty, setBackgroundDirty] = useState(false);
  const [bannerDirty, setBannerDirty] = useState([]);

  // ADD BANNER

  const [newBanner, setNewBanner] = useState({
    file: null,
    link: "",
    alt: "",
    position: "bottom",
  });

  const [newBannerPreview, setNewBannerPreview] = useState("");

  // EXISTING BANNER FILES

  const [bannerFiles, setBannerFiles] = useState({});

  // BACKGROUND IMAGE

  const [backgroundFile, setBackgroundFile] = useState(null);
  const [backgroundPreview, setBackgroundPreview] = useState("");

  // ========================================
  // MESSAGE
  // ========================================

  const showMessage = (text, isError = false) => {
    setMessage(text);
    setError(isError);
  };

  // ========================================
  // LOAD ADMIN DATA
  // ========================================

  const loadFeatureProducts = useCallback(async () => {
    try {
      setLoading(true);
      setMessage("");
      setError(false);

      const data = await apiFetch(
        `${FEATURE_API}/getAdminFeatureProducts`
      );

      setSettings({
        title: data?.title || DEFAULT_SETTINGS.title,
        seeAllLink:
          data?.seeAllLink || DEFAULT_SETTINGS.seeAllLink,
        isActive: data?.isActive ?? true,
      });

      setBackground({
        backgroundMode:
          data?.backgroundMode || "none",
        backgroundColor:
          data?.backgroundColor || "",
        backgroundImage:
          data?.backgroundImage || "",
      });

      setItems(normalizeItems(data?.items));
      setBanners(normalizeBanners(data?.banners));

      setSectionDirty(false);
      setBackgroundDirty(false);
      setBannerDirty([]);
      setBannerFiles({});

      setBackgroundFile(null);
      setBackgroundPreview("");

      setLoaded(true);
    } catch (err) {
      showMessage(getErrorMessage(err), true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeatureProducts();
  }, [loadFeatureProducts]);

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

        const result = await response.json();

        if (!response.ok || result?.success === false) {
          throw new Error(
            result?.message || "Product search failed."
          );
        }

        if (!cancelled) {
          setResults(
            normalizeSearchProducts(result).map(
              (product) => ({
                ...product,
                image: getProductImage(product),
                inStock: getProductStock(product) > 0,
              })
            )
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
  // SELECTED IDS + STATS
  // ========================================

  const added = useMemo(
    () => new Set(items.map(getProductId)),
    [items]
  );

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

  const activeBanners = useMemo(
    () =>
      banners.filter(
        (banner) => banner.isActive !== false
      ).length,
    [banners]
  );

  const topBannerCount = useMemo(
    () =>
      banners.filter(
        (banner) => banner.position === "top"
      ).length,
    [banners]
  );

  const bottomBannerCount =
    banners.length - topBannerCount;

  // ========================================
  // SECTION SETTINGS
  // ========================================

  const changeSettings = (patch) => {
    setSettings((prev) => ({
      ...prev,
      ...patch,
    }));

    setSectionDirty(true);
  };

  // ========================================
  // PRODUCTS
  // ========================================

  const changeItems = (next) => {
    setItems(next);
    setSectionDirty(true);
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

  const addProduct = (product) => {
    if (!product?._id || added.has(product._id)) {
      return;
    }

    changeItems([
      ...items,
      {
        product,
        badge: "hot",
        isOfficial: false,
      },
    ]);
  };

  const removeProduct = (index) => {
    changeItems(
      items.filter((_, i) => i !== index)
    );
  };

  const reorderProduct = (from, to) => {
    changeItems(
      moveItem(items, from, to)
    );
  };

  // ========================================
  // SAVE SECTION + PRODUCTS
  // ========================================

  const saveSection = async () => {
    if (busy) return;

    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const payload = {
        title: settings.title,
        seeAllLink: settings.seeAllLink,
        isActive: settings.isActive,

        items: items.map((item) => ({
          product: getProductId(item),
          badge: item.badge || "hot",
          isOfficial: Boolean(item.isOfficial),
        })),
      };

      const data = await apiFetch(
        `${FEATURE_API}/updateFeatureProducts`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );

      if (Array.isArray(data?.items)) {
        setItems(normalizeItems(data.items));
      }

      setSectionDirty(false);
      showMessage("Feature Products saved successfully.");
    } catch (err) {
      showMessage(getErrorMessage(err), true);
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // BACKGROUND SETTINGS
  // ========================================

  const changeBackground = (patch) => {
    setBackground((prev) => ({
      ...prev,
      ...patch,
    }));

    setBackgroundDirty(true);
  };

  const handleBackgroundImage = (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showMessage("Only image files are allowed.", true);
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      showMessage("Image size must be less than 5MB.", true);
      return;
    }

    setBackgroundFile(file);
    setBackgroundPreview(URL.createObjectURL(file));
    setBackgroundDirty(true);
  };

  // ========================================
  // SAVE BACKGROUND
  // ========================================

  const saveBackground = async () => {
    if (busy) return;

    if (
      background.backgroundMode === "color" &&
      !isValidHex(background.backgroundColor)
    ) {
      showMessage("Please enter a valid HEX color.", true);
      return;
    }

    if (
      background.backgroundMode === "image" &&
      !background.backgroundImage &&
      !backgroundFile
    ) {
      showMessage("Please select a background image.", true);
      return;
    }

    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const formData = new FormData();

      formData.append(
        "backgroundMode",
        background.backgroundMode
      );

      formData.append(
        "backgroundColor",
        background.backgroundMode === "color"
          ? background.backgroundColor.trim()
          : ""
      );

      if (backgroundFile) {
        formData.append("image", backgroundFile);
      }

      const data = await apiFetch(
        `${FEATURE_API}/admin/updateBackground`,
        {
          method: "PUT",
          body: formData,
        }
      );

      setBackground((prev) => ({
        ...prev,
        backgroundMode:
          data?.backgroundMode || prev.backgroundMode,
        backgroundColor:
          data?.backgroundColor ?? prev.backgroundColor,
        backgroundImage:
          data?.backgroundImage ?? prev.backgroundImage,
      }));

      setBackgroundFile(null);
      setBackgroundPreview("");
      setBackgroundDirty(false);

      showMessage("Product section background saved.");
    } catch (err) {
      showMessage(getErrorMessage(err), true);
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // NEW BANNER
  // ========================================

  const handleNewBannerFile = (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showMessage("Only image files are allowed.", true);
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      showMessage("Image size must be less than 5MB.", true);
      return;
    }

    setNewBanner((prev) => ({
      ...prev,
      file,
    }));

    setNewBannerPreview(
      URL.createObjectURL(file)
    );
  };

  const resetNewBanner = () => {
    setNewBanner({
      file: null,
      link: "",
      alt: "",
      position: "bottom",
    });

    setNewBannerPreview("");
  };

  // ========================================
  // ADD BANNER
  // ========================================

  const addBanner = async (event) => {
    event.preventDefault();

    if (busy) return;

    if (banners.length >= MAX_BANNERS) {
      showMessage("Maximum 2 banners are allowed.", true);
      return;
    }

    if (!newBanner.file) {
      showMessage("Please select a banner image.", true);
      return;
    }

    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const formData = new FormData();

      formData.append("image", newBanner.file);
      formData.append("link", newBanner.link.trim());
      formData.append("alt", newBanner.alt.trim());
      formData.append("position", newBanner.position);
      formData.append("isActive", "true");

      const data = await apiFetch(
        `${FEATURE_API}/admin/addBanner`,
        {
          method: "POST",
          body: formData,
        }
      );

      setBanners(
        normalizeBanners(extractBanners(data))
      );

      resetNewBanner();

      showMessage("Banner added successfully.");
    } catch (err) {
      showMessage(getErrorMessage(err), true);
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // PATCH EXISTING BANNER
  // ========================================

  const patchBanner = (index, patch) => {
    setBanners((prev) =>
      prev.map((banner, i) =>
        i === index
          ? { ...banner, ...patch }
          : banner
      )
    );

    setBannerDirty((prev) =>
      prev.includes(index)
        ? prev
        : [...prev, index]
    );
  };

  // ========================================
  // CHANGE BANNER IMAGE
  // ========================================

  const setBannerImage = (index, file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showMessage("Only image files are allowed.", true);
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      showMessage("Image size must be less than 5MB.", true);
      return;
    }

    setBannerFiles((prev) => ({
      ...prev,
      [index]: file,
    }));

    patchBanner(index, {
      preview: URL.createObjectURL(file),
    });
  };

  // ========================================
  // SAVE BANNER
  // ========================================

  const saveBanner = async (index) => {
    if (busy) return;

    const banner = banners[index];

    if (!banner?._id) return;

    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const formData = new FormData();

      formData.append("link", banner.link || "");
      formData.append("alt", banner.alt || "");
      formData.append(
        "position",
        banner.position === "top" ? "top" : "bottom"
      );
      formData.append(
        "isActive",
        String(banner.isActive !== false)
      );

      if (bannerFiles[index]) {
        formData.append("image", bannerFiles[index]);
      }

      const data = await apiFetch(
        `${FEATURE_API}/admin/updateBanner/${banner._id}`,
        {
          method: "PUT",
          body: formData,
        }
      );

      const nextBanners = extractBanners(data);

      if (nextBanners.length) {
        setBanners(normalizeBanners(nextBanners));
      } else {
        setBanners((prev) =>
          prev.map((item, i) =>
            i === index
              ? { ...banner, preview: "" }
              : item
          )
        );
      }

      setBannerFiles((prev) => {
        const next = { ...prev };
        delete next[index];
        return next;
      });

      setBannerDirty((prev) =>
        prev.filter((value) => value !== index)
      );

      showMessage(
        `Banner ${index + 1} saved successfully.`
      );
    } catch (err) {
      showMessage(getErrorMessage(err), true);
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // REORDER BANNERS
  // ========================================

  const reorderBanner = async (from, to) => {
    if (busy) return;

    const reordered = moveItem(banners, from, to);

    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const data = await apiFetch(
        `${FEATURE_API}/admin/banners/order`,
        {
          method: "PUT",
          body: JSON.stringify({
            ids: reordered.map((banner) => banner._id),
          }),
        }
      );

      const nextBanners = extractBanners(data);

      setBanners(
        normalizeBanners(
          nextBanners.length ? nextBanners : reordered
        )
      );

      setBannerDirty([]);
      setBannerFiles({});

      showMessage("Banner order updated successfully.");
    } catch (err) {
      showMessage(getErrorMessage(err), true);
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // DELETE BANNER
  // ========================================

  const deleteBanner = async (id) => {
    if (busy) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this banner?"
      )
    ) {
      return;
    }

    try {
      setBusy(true);
      setMessage("");
      setError(false);

      const data = await apiFetch(
        `${FEATURE_API}/admin/deleteBanner/${id}`,
        {
          method: "DELETE",
        }
      );

      setBanners(
        normalizeBanners(extractBanners(data))
      );

      setBannerDirty([]);
      setBannerFiles({});

      showMessage("Banner deleted successfully.");
    } catch (err) {
      showMessage(getErrorMessage(err), true);
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // BACKGROUND PREVIEW STYLE
  // ========================================

  const backgroundPreviewStyle = useMemo(() => {
    if (background.backgroundMode === "color") {
      return {
        backgroundColor: isValidHex(
          background.backgroundColor
        )
          ? background.backgroundColor
          : "#ffffff",
      };
    }

    if (background.backgroundMode === "image") {
      const image =
        backgroundPreview ||
        background.backgroundImage;

      if (image) {
        return {
          backgroundImage: `url("${image}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        };
      }
    }

    return {
      backgroundColor: "#ffffff",
    };
  }, [
    background.backgroundMode,
    background.backgroundColor,
    background.backgroundImage,
    backgroundPreview,
  ]);

  const previewTextColor = useMemo(() => {
    const hex = String(
      background.backgroundColor || ""
    ).replace("#", "");

    if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
      return "#242424";
    }

    const fullHex =
      hex.length === 3
        ? hex
            .split("")
            .map((char) => char + char)
            .join("")
        : hex;

    const red = parseInt(fullHex.slice(0, 2), 16);
    const green = parseInt(fullHex.slice(2, 4), 16);
    const blue = parseInt(fullHex.slice(4, 6), 16);

    const luminance =
      (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

    return luminance > 0.58
      ? "#242424"
      : "#ffffff";
  }, [background.backgroundColor]);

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
                  Feature Products Management
                </h1>

                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-800">
                  Admin Panel
                </span>
              </div>

              <p className="mt-1.5 text-sm text-slate-500">
                Manage featured products, banners and product background.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadFeatureProducts}
              disabled={loading || busy}
              className={btn}
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={saveSection}
              disabled={!loaded || busy || !sectionDirty}
              className={primary}
            >
              {busy ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              Save Products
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

        {/* INITIAL LOADING */}

        {!loaded && (
          <div className={`${card} flex flex-col items-center justify-center p-12 text-center`}>
            {error ? (
              <>
                <AlertCircle size={30} className="text-red-600" />

                <h3 className="mt-4 font-bold text-slate-900">
                  Unable to load Feature Products
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {message}
                </p>

                <button
                  type="button"
                  className={`${primary} mt-5`}
                  onClick={loadFeatureProducts}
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
                  Loading Feature Products...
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
                icon={ImagePlus}
                title="Active Banners"
                value={activeBanners}
                color="blue"
              />

              <StatCard
                icon={Layers3}
                title="Banner Slots"
                value={`${banners.length}/2`}
                color="red"
              />
            </section>

            {/* SECTION SETTINGS */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Settings2}
                  title="Section Settings"
                  description="Configure title, See All link and visibility."
                />
              </div>

              <div className="grid gap-5 p-5 md:grid-cols-2 lg:grid-cols-3">
                <label>
                  <span className={label}>Section Title</span>

                  <input
                    className={input}
                    value={settings.title}
                    disabled={busy}
                    onChange={(event) =>
                      changeSettings({
                        title: event.target.value,
                      })
                    }
                    placeholder="Feature Products"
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
                      disabled={busy}
                      onChange={(event) =>
                        changeSettings({
                          seeAllLink: event.target.value,
                        })
                      }
                      placeholder="/feature-products"
                    />
                  </div>
                </label>

                <div>
                  <span className={label}>Section Visibility</span>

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
                        <Eye size={17} className="text-emerald-600" />
                      ) : (
                        <EyeOff size={17} className="text-slate-400" />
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

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
                {sectionDirty ? (
                  <span className="text-xs font-semibold text-amber-700">
                    Unsaved section changes
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">
                    Section settings are saved.
                  </span>
                )}

                <button
                  type="button"
                  className={primary}
                  disabled={busy || !sectionDirty}
                  onClick={saveSection}
                >
                  <Save size={15} />
                  Save Section
                </button>
              </div>
            </section>

            {/* BACKGROUND SETTINGS */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Palette}
                  title="Product Section Background"
                  description="Only the product section background changes. Banners remain separate."
                />
              </div>

              <div className="grid gap-6 p-5 lg:grid-cols-2">
                <div>
                  <label className="block">
                    <span className={label}>Background Type</span>

                    <select
                      className={input}
                      value={background.backgroundMode}
                      disabled={busy}
                      onChange={(event) =>
                        changeBackground({
                          backgroundMode: event.target.value,
                        })
                      }
                    >
                      <option value="none">No Background</option>
                      <option value="color">Custom Background Color</option>
                      <option value="image">Background Image</option>
                    </select>
                  </label>

                  {/* CUSTOM COLOR */}

                  {background.backgroundMode === "color" && (
                    <div className="mt-5">
                      <span className={label}>
                        Choose Any Color
                      </span>

                      <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                        <label className="flex h-14 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-slate-200">
                          <input
                            type="color"
                            value={
                              isValidHex(background.backgroundColor)
                                ? background.backgroundColor
                                : "#ffffff"
                            }
                            disabled={busy}
                            onChange={(event) =>
                              changeBackground({
                                backgroundColor: event.target.value,
                              })
                            }
                            className="h-20 w-20 cursor-pointer"
                            aria-label="Choose background color"
                          />
                        </label>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-600">
                            HEX Color Code
                          </p>

                          <input
                            type="text"
                            value={background.backgroundColor}
                            disabled={busy}
                            onChange={(event) =>
                              changeBackground({
                                backgroundColor: event.target.value,
                              })
                            }
                            placeholder="#FFFFFF"
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-bold uppercase text-slate-800 outline-none focus:border-amber-700"
                          />
                        </div>

                        <span
                          className="h-12 w-12 shrink-0 rounded-xl border border-black/10"
                          style={{
                            backgroundColor: isValidHex(
                              background.backgroundColor
                            )
                              ? background.backgroundColor
                              : "transparent",
                          }}
                        />
                      </div>

                      {!isValidHex(background.backgroundColor) && (
                        <p className="mt-2 text-xs text-red-600">
                          Enter a valid HEX color.
                        </p>
                      )}
                    </div>
                  )}

                  {/* BACKGROUND IMAGE */}

                  {background.backgroundMode === "image" && (
                    <div className="mt-5">
                      <span className={label}>
                        Background Image
                      </span>

                      <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 transition hover:border-amber-600">
                        <Upload size={26} className="text-amber-700" />

                        <p className="mt-3 text-sm font-semibold text-slate-700">
                          Choose Background Image
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          JPG, PNG or WebP · Maximum 5MB
                        </p>

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          hidden
                          disabled={busy}
                          onChange={(event) => {
                            handleBackgroundImage(
                              event.target.files?.[0]
                            );

                            event.target.value = "";
                          }}
                        />
                      </label>

                      {(backgroundPreview ||
                        background.backgroundImage) && (
                        <div className="mt-4 space-y-2">
                          <img
                            src={
                              backgroundPreview ||
                              background.backgroundImage
                            }
                            alt="Background Preview"
                            className="max-h-44 w-full rounded-xl border border-slate-200 object-cover"
                          />

                          {backgroundFile && (
                            <p className="text-xs font-medium text-emerald-700">
                              Selected: {backgroundFile.name}
                            </p>
                          )}

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setBackgroundFile(null);
                              setBackgroundPreview("");

                              changeBackground({
                                backgroundMode: "none",
                                backgroundImage: "",
                              });
                            }}
                            className="text-xs font-semibold text-red-600 hover:underline"
                          >
                            Remove Background Image
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* NONE */}

                  {background.backgroundMode === "none" && (
                    <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5">
                      <EyeOff
                        size={27}
                        className="text-slate-400"
                      />

                      <p className="mt-2 text-sm font-semibold text-slate-700">
                        No Background
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        The product section will use the normal page background.
                      </p>
                    </div>
                  )}
                </div>

                {/* LIVE PREVIEW */}

                <div>
                  <span className={label}>
                    Live Background Preview
                  </span>

                  <div
                    className="min-h-[270px] rounded-2xl border border-slate-200 p-5 transition-all"
                    style={backgroundPreviewStyle}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className="text-xl font-extrabold"
                        style={{
                          color:
                            background.backgroundMode === "color"
                              ? previewTextColor
                              : "#242424",
                        }}
                      >
                        {settings.title || "Feature Products"}
                      </h3>

                      <span className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-gray-800 shadow-sm">
                        See all →
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {[1, 2, 3].map((number) => (
                        <div
                          key={number}
                          className={`rounded-xl bg-white p-2 shadow-sm ${
                            number === 3 ? "hidden sm:block" : ""
                          }`}
                        >
                          <div className="flex aspect-square items-center justify-center rounded-lg bg-gray-100">
                            <Package
                              size={30}
                              className="text-gray-400"
                            />
                          </div>

                          <div className="mt-2 h-2 rounded bg-gray-100" />
                          <div className="mt-2 h-2 w-2/3 rounded bg-gray-100" />
                          <div className="mt-3 h-7 rounded-lg bg-gray-100" />
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-slate-400">
                    This background applies to products only.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Current mode: {background.backgroundMode}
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
                  disabled={busy || !backgroundDirty}
                  onClick={saveBackground}
                >
                  <Save size={15} />
                  Save Background
                </button>
              </div>
            </section>

            {/* BANNERS */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={ImagePlus}
                  title="Feature Product Banners"
                  description="Choose whether each banner appears above or below the product slider."
                  count={`${banners.length}/2 Banners`}
                />

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold text-slate-500">
                      Top Banners
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {topBannerCount}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold text-slate-500">
                      Bottom Banners
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {bottomBannerCount}
                    </p>
                  </div>
                </div>
              </div>

              {/* ADD BANNER */}

              {banners.length < MAX_BANNERS && (
                <div className="border-b border-slate-100 bg-slate-50/60 p-5">
                  <h3 className="mb-4 text-sm font-bold text-slate-800">
                    Add Banner {banners.length + 1}
                  </h3>

                  <form
                    onSubmit={addBanner}
                    className="grid gap-4 md:grid-cols-2"
                  >
                    <div className="md:col-span-2">
                      <span className={label}>Banner Image</span>

                      <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4 hover:border-amber-600">
                        {newBannerPreview ? (
                          <img
                            src={newBannerPreview}
                            alt="Banner Preview"
                            className="max-h-52 w-full rounded-xl object-contain"
                          />
                        ) : (
                          <>
                            <Upload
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
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          disabled={busy}
                          onChange={(event) => {
                            handleNewBannerFile(
                              event.target.files?.[0]
                            );
                            event.target.value = "";
                          }}
                        />
                      </label>

                      {newBanner.file && (
                        <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                          <span className="truncate">
                            {newBanner.file.name}
                          </span>

                          <button
                            type="button"
                            onClick={resetNewBanner}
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
                        value={newBanner.link}
                        disabled={busy}
                        onChange={(event) =>
                          setNewBanner((prev) => ({
                            ...prev,
                            link: event.target.value,
                          }))
                        }
                        placeholder="/products/iphone"
                      />
                    </label>

                    <label>
                      <span className={label}>Alt Text</span>

                      <input
                        className={input}
                        value={newBanner.alt}
                        disabled={busy}
                        onChange={(event) =>
                          setNewBanner((prev) => ({
                            ...prev,
                            alt: event.target.value,
                          }))
                        }
                        placeholder="Banner description"
                      />
                    </label>

                    {/* NEW BANNER POSITION */}

                    <label>
                      <span className={label}>Banner Position</span>

                      <select
                        className={input}
                        value={newBanner.position}
                        disabled={busy}
                        onChange={(event) =>
                          setNewBanner((prev) => ({
                            ...prev,
                            position: event.target.value,
                          }))
                        }
                      >
                        <option value="top">
                          Above Product Slider
                        </option>

                        <option value="bottom">
                          Below Product Slider
                        </option>
                      </select>
                    </label>

                    <div className="flex items-end">
                      <button
                        type="submit"
                        className={`${primary} w-full`}
                        disabled={busy || !newBanner.file}
                      >
                        {busy ? (
                          <Loader2
                            size={16}
                            className="animate-spin"
                          />
                        ) : (
                          <Plus size={17} />
                        )}

                        Add Banner
                      </button>
                    </div>
                  </form>
                </div>
              )}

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
                      Upload up to two promotional banners.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-5 lg:grid-cols-2">
                    {banners.map((banner, index) => (
                      <div
                        key={banner._id}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                      >
                        <div className="relative bg-slate-100">
                          <img
                            src={
                              getImageUrl(banner.preview) ||
                              getImageUrl(banner.image) ||
                              "/placeholder.png"
                            }
                            alt={banner.alt || "Feature Banner"}
                            className="aspect-[16/10] w-full object-cover"
                          />

                          <span
                            className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-bold text-white ${
                              banner.isActive !== false
                                ? "bg-emerald-500"
                                : "bg-slate-800"
                            }`}
                          >
                            {banner.isActive !== false
                              ? "Active"
                              : "Hidden"}
                          </span>

                          <span className="absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-[10px] font-semibold text-white">
                            Banner #{index + 1}
                          </span>

                          <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-[10px] font-bold text-slate-800 shadow">
                            {banner.position === "top"
                              ? "Above Products"
                              : "Below Products"}
                          </span>
                        </div>

                        <div className="space-y-3 p-4">
                          <label className="block">
                            <span className={label}>
                              Banner Link
                            </span>

                            <input
                              className={input}
                              value={banner.link || ""}
                              disabled={busy}
                              onChange={(event) =>
                                patchBanner(index, {
                                  link: event.target.value,
                                })
                              }
                              placeholder="/products/iphone"
                            />
                          </label>

                          <label className="block">
                            <span className={label}>Alt Text</span>

                            <input
                              className={input}
                              value={banner.alt || ""}
                              disabled={busy}
                              onChange={(event) =>
                                patchBanner(index, {
                                  alt: event.target.value,
                                })
                              }
                              placeholder="Banner description"
                            />
                          </label>

                          {/* EDIT POSITION */}

                          <label className="block">
                            <span className={label}>
                              Banner Position
                            </span>

                            <select
                              className={input}
                              value={banner.position || "bottom"}
                              disabled={busy}
                              onChange={(event) =>
                                patchBanner(index, {
                                  position: event.target.value,
                                })
                              }
                            >
                              <option value="top">
                                Above Product Slider
                              </option>

                              <option value="bottom">
                                Below Product Slider
                              </option>
                            </select>
                          </label>

                          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                            {/* CHANGE IMAGE */}

                            <label className={`${btn} cursor-pointer`}>
                              <Upload size={14} />
                              Change Image

                              <input
                                type="file"
                                hidden
                                accept="image/jpeg,image/png,image/webp"
                                disabled={busy}
                                onChange={(event) => {
                                  setBannerImage(
                                    index,
                                    event.target.files?.[0]
                                  );

                                  event.target.value = "";
                                }}
                              />
                            </label>

                            {/* ACTIVE */}

                            <button
                              type="button"
                              className={btn}
                              disabled={busy}
                              onClick={() =>
                                patchBanner(index, {
                                  isActive:
                                    banner.isActive === false,
                                })
                              }
                            >
                              {banner.isActive !== false ? (
                                <EyeOff size={14} />
                              ) : (
                                <Eye size={14} />
                              )}

                              {banner.isActive !== false
                                ? "Hide"
                                : "Show"}
                            </button>

                            {/* UP */}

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

                            {/* DOWN */}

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

                            {/* DELETE */}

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

                          {/* SAVE BANNER */}

                          <div className="flex items-center justify-between gap-3">
                            {bannerDirty.includes(index) ? (
                              <span className="text-xs font-semibold text-amber-700">
                                Unsaved banner changes
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">
                                Banner saved
                              </span>
                            )}

                            <button
                              type="button"
                              className={primary}
                              disabled={
                                busy ||
                                !bannerDirty.includes(index)
                              }
                              onClick={() => saveBanner(index)}
                            >
                              <Save size={14} />
                              Save Banner
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {banners.length >= MAX_BANNERS && (
                  <p className="mt-4 text-center text-xs font-semibold text-amber-700">
                    Maximum 2 banners reached.
                  </p>
                )}
              </div>
            </section>

            {/* PRODUCT SEARCH */}

            <section className={`${card} overflow-hidden`}>
              <div className="border-b border-slate-100 p-5">
                <SectionHeading
                  icon={Search}
                  title="Add Feature Products"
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
                          src={product.image}
                          alt={product.name || "Product"}
                          className="h-16 w-16 shrink-0 rounded-xl bg-slate-50 object-contain p-1"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-xs font-bold text-slate-800">
                            {product.name}
                          </p>

                          <p className="mt-1 text-sm font-bold text-amber-800">
                            ৳ {formatPrice(getProductPrice(product))}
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
                  title="Selected Feature Products"
                  description="Manage display order, badges and official status."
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
                      No Feature Products
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Search and add products above.
                    </p>
                  </div>
                ) : (
                  items.map((item, index) => {
                    const product = item.product;
                    const stock = getProductStock(product);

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
                            className="h-16 w-16 shrink-0 rounded-xl border border-slate-100 bg-white object-contain p-1"
                          />

                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-slate-800">
                              {product.name}
                            </h3>

                            <p className="mt-1 text-sm font-bold text-amber-800">
                              ৳ {formatPrice(getProductPrice(product))}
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
                              title="Move up"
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
                              title="Move down"
                            >
                              <ArrowDown size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => removeProduct(index)}
                              className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-600 hover:bg-red-100"
                              title="Remove product"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-5 p-4 md:grid-cols-2">
                          <div>
                            <p className={label}>Product Badge</p>

                            <select
                              className={input}
                              value={item.badge || "hot"}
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
                            <p className={label}>Official Product</p>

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
                                    isOfficial: event.target.checked,
                                  })
                                }
                              />
                            </label>
                          </div>

                          <div className="md:col-span-2">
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

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Activity size={15} />

                  {items.length} products configured

                  {sectionDirty && (
                    <span className="rounded-full bg-amber-100 px-2 py-1 font-semibold text-amber-800">
                      Unsaved changes
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  className={primary}
                  disabled={busy || !sectionDirty}
                  onClick={saveSection}
                >
                  <CheckCircle2 size={16} />
                  Save Feature Products
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
