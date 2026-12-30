
"use client";

/* eslint-disable react-hooks/set-state-in-effect */

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  LayoutDashboard,
  Store,
  Image as ImageIcon,
  Search,
  Plus,
  Trash2,
  Edit3,
  Save,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  Check,
  X,
  Eye,
  EyeOff,
  Upload,
  Link as LinkIcon,
  Layers,
  Package,
  ShoppingBag,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Settings2,
  GripVertical,
  ExternalLink,
  ImagePlus,
  CirclePlus,
  Boxes,
  SearchX,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const RAW_API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api";

const API = RAW_API.replace(/\/+$/, "");

const BASE = API.endsWith("/api")
  ? `${API}/homeBrand`
  : `${API}/api/homeBrand`;

const BRAND_API = API.endsWith("/api")
  ? `${API}/category`
  : `${API}/api/category`;

const PRODUCT_API = API.endsWith("/api")
  ? `${API}/products`
  : `${API}/api/products`;

// ==========================================
// API REQUEST
// ==========================================

async function request(url, options = {}) {
  const isForm =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const response = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: {
      ...(isForm
        ? {}
        : options.body
          ? { "Content-Type": "application/json" }
          : {}),
      ...options.headers,
    },
  });

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      json.message || `Request failed (${response.status})`
    );
  }

  return json;
}

// ==========================================
// HELPERS
// ==========================================

const unwrapArray = (result) => {
  const data =
    result?.data ??
    result?.brands ??
    result?.products ??
    result;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.brands)) return data.brands;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;

  return [];
};

const getId = (item) => {
  if (!item) return "";

  if (typeof item === "string") return item;

  return String(
    item?._id ||
    item?.id ||
    ""
  );
};

const getImage = (item) =>
  item?.brandImage?.url ||
  item?.brandImage ||
  item?.images?.[0] ||
  item?.image ||
  "";

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-IN")}`;

const normalizeSlug = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

const getProductBrandId = (product) => {
  if (typeof product?.brand === "object") {
    return getId(product.brand);
  }

  return String(product?.brand || "");
};

const getProductBrandSlug = (product) =>
  normalizeSlug(
    product?.brand?.slug ||
    product?.brandSlug ||
    ""
  );

const getProductBrandName = (product) =>
  String(
    product?.brand?.name ||
    (typeof product?.brand === "string"
      ? product.brand
      : "") ||
    ""
  ).trim();

const getErrorMessage = (error, fallback) =>
  error?.message || fallback;

// ==========================================
// SMALL UI COMPONENTS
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
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
          <Icon size={19} />
        </div>

        <div>
          <h2 className="text-base font-bold text-gray-900">
            {title}
          </h2>

          {description && (
            <p className="mt-0.5 text-xs text-gray-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {right}
    </div>
  );
}

function EmptyState({
  icon: Icon = SearchX,
  title,
  description,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-5 py-12 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-gray-400 shadow-sm">
        <Icon size={25} />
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

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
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

      {active ? "Active" : "Inactive"}
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color = "amber",
}) {
  const colors = {
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
    purple: "bg-purple-50 text-purple-700",
    green: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-gray-500">
            {label}
          </p>

          <p className="mt-2 text-2xl font-extrabold tracking-tight text-gray-900">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${
            colors[color]
          }`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function HomeBrandAdminPage() {
  // ==========================================
  // MAIN STATE
  // ==========================================

  const [section, setSection] = useState(null);

  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // ==========================================
  // SEARCH STATE
  // ==========================================

  const [brandSearch, setBrandSearch] = useState("");
  const [productSearch, setProductSearch] = useState({});

  // ==========================================
  // BANNER STATE
  // ==========================================

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState("");

  const [bannerLink, setBannerLink] = useState("");
  const [bannerAlt, setBannerAlt] = useState("");
  const [bannerPlacement, setBannerPlacement] =
    useState("top");

  const [editingBanner, setEditingBanner] = useState(null);
  const [bannerSaving, setBannerSaving] = useState(false);

  // ==========================================
  // LOAD DATA
  // ==========================================

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [
        sectionResult,
        brandResult,
        productResult,
      ] = await Promise.all([
        request(`${BASE}/admin`),
        request(`${BRAND_API}/allBrands`),
        request(`${PRODUCT_API}/all?limit=48&page=1`),
      ]);

      setSection(sectionResult.data || {});

      setBrands(
        unwrapArray(brandResult).filter(
          (brand) => brand.isActive !== false
        )
      );

      setProducts(
        unwrapArray(productResult).filter(
          (product) => product.isActive !== false
        )
      );
    } catch (err) {
      setError(
        getErrorMessage(err, "Data load failed.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ==========================================
  // DERIVED DATA
  // ==========================================

  const brandSections = section?.brandSections || [];
  const banners = section?.banners || [];

  const activeBrands = brandSections.filter(
    (item) => item.isActive !== false
  ).length;

  const totalSelectedProducts = brandSections.reduce(
    (total, item) =>
      total + (item.products?.length || 0),
    0
  );

  const filteredBrands = useMemo(() => {
    const query = brandSearch.trim().toLowerCase();

    if (!query) return brands;

    return brands.filter((brand) =>
      `${brand.name || ""} ${brand.slug || ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [brands, brandSearch]);

  // ==========================================
  // BRAND PRODUCTS
  // ==========================================

  const getProductsForBrand = useCallback(
    (brand) => {
      const brandId = getId(brand);
      const brandSlug = normalizeSlug(brand?.slug);
      const brandName = String(
        brand?.name || ""
      ).trim().toLowerCase();

      return products.filter((product) => {
        const productBrandId =
          getProductBrandId(product);

        const productBrandSlug =
          getProductBrandSlug(product);

        const productBrandName =
          getProductBrandName(product).toLowerCase();

        return (
          (brandId && productBrandId === brandId) ||
          (brandSlug && productBrandSlug === brandSlug) ||
          (brandName && productBrandName === brandName)
        );
      });
    },
    [products]
  );

  // ==========================================
  // NOTIFICATIONS
  // ==========================================

  const clearNotifications = () => {
    setError("");
    setMessage("");
  };

  // ==========================================
  // ADD BRAND
  // ==========================================

  const addBrand = (brand) => {
    const brandId = getId(brand);

    if (
      brandSections.some(
        (item) => getId(item.brand) === brandId
      )
    ) {
      setError("এই ব্র্যান্ডটি আগে থেকেই যোগ করা আছে।");
      return;
    }

    clearNotifications();

    setSection((old) => ({
      ...old,

      brandSections: [
        ...(old?.brandSections || []),

        {
          _id: `new-${brandId}`,
          brand,
          products: [],
          sortOrder: old?.brandSections?.length || 0,
          isActive: true,
        },
      ],
    }));
  };

  // ==========================================
  // REMOVE BRAND
  // ==========================================

  const removeBrand = (brandId) => {
    setSection((old) => ({
      ...old,

      brandSections: old.brandSections.filter(
        (item) => getId(item.brand) !== brandId
      ),
    }));
  };

  // ==========================================
  // MOVE BRAND
  // ==========================================

  const moveBrand = (index, direction) => {
    setSection((old) => {
      const list = [...(old?.brandSections || [])];

      const target = index + direction;

      if (target < 0 || target >= list.length) {
        return old;
      }

      [list[index], list[target]] = [
        list[target],
        list[index],
      ];

      return {
        ...old,
        brandSections: list,
      };
    });
  };

  // ==========================================
  // TOGGLE PRODUCT
  // ==========================================

  const toggleProduct = (brandId, productId) => {
    setSection((old) => ({
      ...old,

      brandSections: old.brandSections.map((item) => {
        if (getId(item.brand) !== brandId) {
          return item;
        }

        const current = (item.products || []).map(
          (product) =>
            typeof product === "object"
              ? getId(product)
              : String(product)
        );

        const exists = current.includes(productId);

        return {
          ...item,

          products: exists
            ? current.filter((id) => id !== productId)
            : [...current, productId],
        };
      }),
    }));
  };

  // ==========================================
  // TOGGLE BRAND ACTIVE
  // ==========================================

  const toggleBrandActive = (brandId) => {
    setSection((old) => ({
      ...old,

      brandSections: old.brandSections.map((item) =>
        getId(item.brand) === brandId
          ? {
              ...item,
              isActive: !item.isActive,
            }
          : item
      ),
    }));
  };

  // ==========================================
  // SAVE HOMEPAGE SETTINGS
  // ==========================================

  const saveSettings = async () => {
    try {
      setSaving(true);
      clearNotifications();

      const payload = {
        title: section.title || "Shop by Brand",

        seeAllLink:
          section.seeAllLink || "/brands",

        isActive: section.isActive !== false,

        brandSections: brandSections.map((item) => ({
          brand: getId(item.brand),

          products: (item.products || []).map(
            (product) =>
              typeof product === "object"
                ? getId(product)
                : String(product)
          ),

          isActive: item.isActive !== false,
        })),
      };

      const result = await request(
        `${BASE}/admin/update`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );

      setSection(result.data || section);

      setMessage(
        "Homepage Brand Section সফলভাবে Save হয়েছে।"
      );
    } catch (err) {
      setError(
        getErrorMessage(err, "Save failed.")
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // BANNER PREVIEW
  // ==========================================

  const selectBannerFile = (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("শুধুমাত্র Image নির্বাচন করুন।");
      return;
    }

    if (bannerPreview.startsWith("blob:")) {
      URL.revokeObjectURL(bannerPreview);
    }

    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
    setError("");
  };

  // ==========================================
  // RESET BANNER FORM
  // ==========================================

  const resetBannerForm = () => {
    if (bannerPreview.startsWith("blob:")) {
      URL.revokeObjectURL(bannerPreview);
    }

    setBannerFile(null);
    setBannerPreview("");

    setBannerLink("");
    setBannerAlt("");
    setBannerPlacement("top");

    setEditingBanner(null);
  };

  // ==========================================
  // SUBMIT BANNER
  // ==========================================

  const submitBanner = async (event) => {
    event.preventDefault();

    try {
      setBannerSaving(true);
      clearNotifications();

      if (!editingBanner && !bannerFile) {
        throw new Error("Banner image নির্বাচন করুন।");
      }

      if (!editingBanner && banners.length >= 2) {
        throw new Error(
          "সর্বোচ্চ ২টি ব্যানার যোগ করা যাবে।"
        );
      }

      const form = new FormData();

      if (bannerFile) {
        form.append("image", bannerFile);
      }

      form.append("link", bannerLink);
      form.append("alt", bannerAlt);
      form.append("placement", bannerPlacement);

      const url = editingBanner
        ? `${BASE}/admin/banners/${editingBanner._id}`
        : `${BASE}/admin/banners`;

      const result = await request(url, {
        method: editingBanner ? "PUT" : "POST",
        body: form,
      });

      setSection((old) => ({
        ...old,
        banners: result.data || [],
      }));

      resetBannerForm();

      setMessage(
        editingBanner
          ? "Banner successfully updated."
          : "Banner successfully uploaded."
      );
    } catch (err) {
      setError(
        getErrorMessage(err, "Banner upload failed.")
      );
    } finally {
      setBannerSaving(false);
    }
  };

  // ==========================================
  // EDIT BANNER
  // ==========================================

  const editBanner = (banner) => {
    if (bannerPreview.startsWith("blob:")) {
      URL.revokeObjectURL(bannerPreview);
    }

    setEditingBanner(banner);

    setBannerPreview(banner.image || "");
    setBannerLink(banner.link || "");
    setBannerAlt(banner.alt || "");

    setBannerPlacement(
      banner.placement || "top"
    );

    setBannerFile(null);

    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth",
    });
  };

  // ==========================================
  // DELETE BANNER
  // ==========================================

  const deleteBanner = async (bannerId) => {
    if (!window.confirm("এই ব্যানারটি Delete করবেন?")) {
      return;
    }

    try {
      clearNotifications();

      const result = await request(
        `${BASE}/admin/banners/${bannerId}`,
        {
          method: "DELETE",
        }
      );

      setSection((old) => ({
        ...old,
        banners: result.data || [],
      }));

      if (editingBanner?._id === bannerId) {
        resetBannerForm();
      }

      setMessage("Banner deleted successfully.");
    } catch (err) {
      setError(err.message);
    }
  };

  // ==========================================
  // REORDER BANNERS
  // ==========================================

  const moveBanner = async (index, direction) => {
    const list = [...banners];

    const target = index + direction;

    if (target < 0 || target >= list.length) return;

    [list[index], list[target]] = [
      list[target],
      list[index],
    ];

    setSection((old) => ({
      ...old,
      banners: list,
    }));

    try {
      await request(`${BASE}/admin/banners/reorder`, {
        method: "PATCH",
        body: JSON.stringify({
          ids: list.map((banner) => banner._id),
        }),
      });

      setMessage("Banner order updated.");
    } catch (err) {
      setError(err.message);
      loadData();
    }
  };

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f8fa]">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <Loader2
              size={27}
              className="animate-spin"
            />
          </div>

          <h2 className="text-sm font-bold text-gray-800">
            Loading Homepage Settings
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            Please wait while we load your data...
          </p>
        </div>
      </main>
    );
  }

  // ==========================================
  // ERROR SCREEN
  // ==========================================

  if (!section) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-5">
        <div className="w-full max-w-md rounded-3xl border bg-white p-8 text-center shadow-sm">
          <AlertCircle
            size={42}
            className="mx-auto mb-4 text-red-500"
          />

          <h2 className="text-lg font-bold text-gray-900">
            Unable to Load Settings
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {error || "Section not found."}
          </p>

          <button
            onClick={loadData}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white hover:bg-black"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </main>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#f7f7f9] text-gray-900">

      {/* ======================================
          TOP HEADER
      ====================================== */}

      <div className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-7">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6b3b0a] text-white shadow-md shadow-amber-900/10">
              <Store size={22} />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-gray-900 md:text-lg">
                  Homepage Manager
                </h1>

                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Admin
                </span>
              </div>

              <p className="text-[11px] text-gray-500">
                Dazzle · Homepage Brand & Banner Control
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
            >
              <RefreshCw size={15} />
              <span className="hidden sm:inline">
                Refresh
              </span>
            </button>

            <button
              onClick={saveSettings}
              disabled={saving}
              className="flex h-10 items-center gap-2 rounded-xl bg-[#6b3b0a] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#522b05] disabled:opacity-50 md:px-5"
            >
              {saving ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Save size={16} />
              )}

              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1600px] space-y-7 px-4 py-6 md:px-7 md:py-8">

        {/* ======================================
            PAGE INTRO
        ====================================== */}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-gray-400">
              <LayoutDashboard size={14} />
              <span>Dashboard</span>
              <span>/</span>
              <span className="text-amber-800">
                Homepage Brand
              </span>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-gray-950 md:text-3xl">
              Homepage Brand Section
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
              Control your homepage brand collection, featured
              products and promotional banners from one place.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-500">
            <span
              className={`h-2 w-2 rounded-full ${
                section.isActive !== false
                  ? "bg-emerald-500"
                  : "bg-gray-400"
              }`}
            />

            Homepage Section{" "}
            <strong className="text-gray-800">
              {section.isActive !== false
                ? "Enabled"
                : "Disabled"}
            </strong>
          </div>
        </div>

        {/* ======================================
            NOTIFICATIONS
        ====================================== */}

        {message && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2
              size={19}
              className="mt-0.5 shrink-0"
            />

            <div className="flex-1 font-medium">
              {message}
            </div>

            <button
              onClick={() => setMessage("")}
              className="text-emerald-600 hover:text-emerald-900"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0"
            />

            <div className="flex-1 font-medium">
              {error}
            </div>

            <button
              onClick={() => setError("")}
              className="text-red-600 hover:text-red-900"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* ======================================
            STATS
        ====================================== */}

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

          <StatCard
            icon={Store}
            label="Total Selected Brands"
            value={brandSections.length}
            color="amber"
          />

          <StatCard
            icon={CheckCircle2}
            label="Active Brands"
            value={activeBrands}
            color="green"
          />

          <StatCard
            icon={Package}
            label="Selected Products"
            value={totalSelectedProducts}
            color="blue"
          />

          <StatCard
            icon={ImageIcon}
            label="Homepage Banners"
            value={`${banners.length}/2`}
            color="purple"
          />

        </section>

        {/* ======================================
            GENERAL SETTINGS
        ====================================== */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-6">

          <SectionHeading
            icon={Settings2}
            title="General Settings"
            description="Customize your homepage brand section."
          />

          <div className="grid gap-5 lg:grid-cols-3">

            <label className="block">
              <span className="mb-2 block text-xs font-bold text-gray-700">
                Section Title
              </span>

              <input
                value={section.title || ""}
                onChange={(e) =>
                  setSection({
                    ...section,
                    title: e.target.value,
                  })
                }
                placeholder="Shop by Brand"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-amber-600 focus:bg-white focus:ring-4 focus:ring-amber-600/10"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-bold text-gray-700">
                See All Link
              </span>

              <div className="relative">
                <LinkIcon
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  value={section.seeAllLink || ""}
                  onChange={(e) =>
                    setSection({
                      ...section,
                      seeAllLink: e.target.value,
                    })
                  }
                  placeholder="/brands"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-amber-600 focus:bg-white focus:ring-4 focus:ring-amber-600/10"
                />
              </div>
            </label>

            <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 p-4">
              <div>
                <p className="text-xs font-bold text-gray-800">
                  Homepage Section
                </p>

                <p className="mt-1 text-[11px] text-gray-500">
                  Show this section on homepage.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSection({
                    ...section,
                    isActive: section.isActive === false,
                  })
                }
                className={`relative h-7 w-12 rounded-full transition ${
                  section.isActive !== false
                    ? "bg-emerald-500"
                    : "bg-gray-300"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    section.isActive !== false
                      ? "left-6"
                      : "left-1"
                  }`}
                />
              </button>
            </div>

          </div>
        </section>

        {/* ======================================
            BANNER MANAGEMENT
        ====================================== */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-6">

          <SectionHeading
            icon={ImageIcon}
            title="Banner Management"
            description="Manage promotional banners displayed in your homepage brand section."
            right={
              <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
                {banners.length} / 2 Banners
              </span>
            }
          />

          {/* BANNER LIST */}

          {banners.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">

              {banners.map((banner, index) => (
                <div
                  key={banner._id}
                  className="group overflow-hidden rounded-2xl border border-gray-200 bg-white transition hover:border-amber-300 hover:shadow-md"
                >
                  <div className="relative overflow-hidden bg-gray-100">
                    <img
                      src={banner.image}
                      alt={banner.alt || "Homepage banner"}
                      className="h-48 w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                    />

                    <div className="absolute left-3 top-3">
                      <span className="rounded-lg bg-black/65 px-3 py-1.5 text-[10px] font-bold text-white backdrop-blur">
                        BANNER {index + 1}
                      </span>
                    </div>

                    <div className="absolute right-3 top-3">
                      <StatusBadge
                        active={banner.isActive !== false}
                      />
                    </div>
                  </div>

                  <div className="p-4">

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-gray-900">
                          {banner.alt || `Banner ${index + 1}`}
                        </h3>

                        <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-400">
                          <LinkIcon size={12} />

                          {banner.link || "No destination link"}
                        </p>
                      </div>

                      <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase text-gray-600">
                        {banner.placement || "top"}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">

                      <button
                        onClick={() =>
                          moveBanner(index, -1)
                        }
                        disabled={index === 0}
                        className="flex h-9 items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-30"
                      >
                        <ChevronUp size={14} />
                        Up
                      </button>

                      <button
                        onClick={() =>
                          moveBanner(index, 1)
                        }
                        disabled={index === banners.length - 1}
                        className="flex h-9 items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-30"
                      >
                        <ChevronDown size={14} />
                        Down
                      </button>

                      <button
                        onClick={() => editBanner(banner)}
                        className="ml-auto flex h-9 items-center gap-1.5 rounded-lg bg-blue-50 px-3 text-xs font-bold text-blue-700 hover:bg-blue-100"
                      >
                        <Edit3 size={14} />
                        Edit
                      </button>

                      <button
                        onClick={() =>
                          deleteBanner(banner._id)
                        }
                        className="flex h-9 items-center gap-1.5 rounded-lg bg-red-50 px-3 text-xs font-bold text-red-600 hover:bg-red-100"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>

                    </div>
                  </div>
                </div>
              ))}

            </div>
          ) : (
            <EmptyState
              icon={ImagePlus}
              title="No banners added yet"
              description="Upload your first homepage banner using the form below."
            />
          )}

          {/* BANNER FORM */}

          {(banners.length < 2 || editingBanner) && (
            <form
              onSubmit={submitBanner}
              className="mt-6 overflow-hidden rounded-2xl border border-dashed border-gray-300 bg-gray-50/70"
            >

              <div className="border-b border-gray-200 px-5 py-4">
                <div className="flex items-center gap-2">
                  {editingBanner ? (
                    <Edit3
                      size={17}
                      className="text-amber-700"
                    />
                  ) : (
                    <Plus
                      size={18}
                      className="text-amber-700"
                    />
                  )}

                  <h3 className="text-sm font-bold text-gray-900">
                    {editingBanner
                      ? "Edit Homepage Banner"
                      : "Add New Banner"}
                  </h3>
                </div>

                <p className="mt-1 text-xs text-gray-500">
                  Upload an image and configure its destination.
                </p>
              </div>

              <div className="grid gap-5 p-5 lg:grid-cols-2">

                {/* IMAGE UPLOAD */}

                <div>
                  <label className="mb-2 block text-xs font-bold text-gray-700">
                    Banner Image
                  </label>

                  <label className="group flex min-h-[210px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white text-center transition hover:border-amber-500">

                    {bannerPreview ? (
                      <img
                        src={bannerPreview}
                        alt="Banner preview"
                        className="h-[210px] w-full object-contain"
                      />
                    ) : (
                      <>
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700 transition group-hover:scale-110">
                          <Upload size={22} />
                        </div>

                        <p className="text-sm font-bold text-gray-800">
                          Click to upload banner
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          JPG, PNG or WEBP
                        </p>
                      </>
                    )}

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        selectBannerFile(
                          e.target.files?.[0]
                        )
                      }
                    />
                  </label>

                  {bannerFile && (
                    <p className="mt-2 truncate text-xs text-emerald-700">
                      <Check size={13} className="mr-1 inline" />
                      {bannerFile.name}
                    </p>
                  )}
                </div>

                {/* FORM FIELDS */}

                <div className="space-y-4">

                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-gray-700">
                      Destination Link
                    </span>

                    <div className="relative">
                      <LinkIcon
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />

                      <input
                        value={bannerLink}
                        onChange={(e) =>
                          setBannerLink(e.target.value)
                        }
                        placeholder="/products/example"
                        className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-amber-600 focus:ring-4 focus:ring-amber-600/10"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-gray-700">
                      Alternative Text
                    </span>

                    <input
                      value={bannerAlt}
                      onChange={(e) =>
                        setBannerAlt(e.target.value)
                      }
                      placeholder="Banner description"
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-600 focus:ring-4 focus:ring-amber-600/10"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-gray-700">
                      Banner Placement
                    </span>

                    <select
                      value={bannerPlacement}
                      onChange={(e) =>
                        setBannerPlacement(e.target.value)
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-600"
                    >
                      <option value="top">
                        Top - Above Brand Section
                      </option>

                      <option value="bottom">
                        Bottom - Below Brand Section
                      </option>
                    </select>
                  </label>

                  <div className="flex flex-wrap gap-2 pt-2">

                    <button
                      type="submit"
                      disabled={bannerSaving}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#522b05] disabled:opacity-50"
                    >
                      {bannerSaving ? (
                        <Loader2
                          size={15}
                          className="animate-spin"
                        />
                      ) : (
                        <Upload size={15} />
                      )}

                      {bannerSaving
                        ? "Uploading..."
                        : editingBanner
                          ? "Update Banner"
                          : "Upload Banner"}
                    </button>

                    {editingBanner && (
                      <button
                        type="button"
                        onClick={resetBannerForm}
                        className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-xs font-bold text-gray-600 hover:bg-gray-100"
                      >
                        <X size={15} />
                        Cancel
                      </button>
                    )}

                  </div>
                </div>
              </div>
            </form>
          )}

          {banners.length >= 2 && !editingBanner && (
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-amber-50 p-4 text-xs font-medium text-amber-800">
              <AlertCircle size={17} />
              Maximum 2 banners allowed. Delete a banner to upload another.
            </div>
          )}

        </section>

        {/* ======================================
            ADD BRANDS
        ====================================== */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-6">

          <SectionHeading
            icon={Store}
            title="Brand Library"
            description="Choose which brands should appear on your homepage."
            right={
              <span className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-bold text-gray-600">
                {brands.length} Available
              </span>
            }
          />

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

            <div className="relative w-full md:max-w-sm">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={brandSearch}
                onChange={(e) =>
                  setBrandSearch(e.target.value)
                }
                placeholder="Search brands by name..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-amber-600 focus:bg-white"
              />
            </div>

            <p className="text-xs text-gray-500">
              {filteredBrands.length} brands found
            </p>
          </div>

          {filteredBrands.length === 0 ? (
            <EmptyState
              title="No brands found"
              description="Try another search keyword."
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7">

              {filteredBrands.map((brand) => {
                const selected = brandSections.some(
                  (item) =>
                    getId(item.brand) === getId(brand)
                );

                const image = getImage(brand);

                return (
                  <button
                    type="button"
                    key={getId(brand)}
                    disabled={selected}
                    onClick={() => addBrand(brand)}
                    className={`group relative flex min-h-[150px] flex-col items-center justify-center rounded-2xl border p-4 text-center transition ${
                      selected
                        ? "border-emerald-200 bg-emerald-50/70"
                        : "border-gray-200 bg-white hover:-translate-y-1 hover:border-amber-400 hover:shadow-md"
                    }`}
                  >

                    {selected && (
                      <div className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <Check size={12} />
                      </div>
                    )}

                    <div className="flex h-16 w-full items-center justify-center rounded-xl bg-gray-50 p-2">
                      {image ? (
                        <img
                          src={image}
                          alt={brand.name}
                          className="h-full max-w-full object-contain"
                        />
                      ) : (
                        <span className="text-lg font-extrabold text-amber-800">
                          {brand.name?.slice(0, 2)?.toUpperCase()}
                        </span>
                      )}
                    </div>

                    <p className="mt-3 w-full truncate text-xs font-bold text-gray-800">
                      {brand.name}
                    </p>

                    <span
                      className={`mt-2 flex items-center gap-1 text-[10px] font-bold ${
                        selected
                          ? "text-emerald-700"
                          : "text-amber-800"
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check size={12} />
                          Added
                        </>
                      ) : (
                        <>
                          <Plus size={12} />
                          Add Brand
                        </>
                      )}
                    </span>

                  </button>
                );
              })}

            </div>
          )}

        </section>

        {/* ======================================
            SELECTED BRANDS
        ====================================== */}

        <section className="space-y-5">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <Layers size={19} />
                </div>

                <div>
                  <h2 className="text-base font-bold text-gray-900">
                    Homepage Brand Collections
                  </h2>

                  <p className="text-xs text-gray-500">
                    Arrange brands and choose their featured products.
                  </p>
                </div>
              </div>
            </div>

            <span className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-bold text-gray-600">
              {brandSections.length} Collections
            </span>
          </div>

          {brandSections.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title="No homepage collections"
              description="Add brands from the Brand Library above to start building your homepage."
            />
          ) : (
            <div className="space-y-4">

              {brandSections.map((item, index) => {
                const brand = item.brand || {};

                const brandId = getId(brand);

                const brandProducts =
                  getProductsForBrand(brand);

                const selectedIds = (
                  item.products || []
                ).map((product) =>
                  typeof product === "object"
                    ? getId(product)
                    : String(product)
                );

                const query = (
                  productSearch[brandId] || ""
                ).trim().toLowerCase();

                const visibleProducts =
                  brandProducts.filter((product) =>
                    String(product.name || "")
                      .toLowerCase()
                      .includes(query)
                  );

                return (
                  <article
                    key={brandId || item._id}
                    className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
                  >

                    {/* BRAND HEADER */}

                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 bg-gray-50/80 p-4 md:p-5">

                      <div className="flex min-w-0 items-center gap-3">

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white p-2">
                          {getImage(brand) ? (
                            <img
                              src={getImage(brand)}
                              alt={brand.name}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <Store
                              size={22}
                              className="text-amber-700"
                            />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-sm font-extrabold text-gray-900 md:text-base">
                              {brand.name || "Unknown Brand"}
                            </h3>

                            <StatusBadge
                              active={item.isActive !== false}
                            />
                          </div>

                          <p className="mt-1 text-xs text-gray-500">
                            {selectedIds.length} selected products
                            <span className="mx-1.5">·</span>
                            {brandProducts.length} available
                          </p>
                        </div>
                      </div>

                      {/* BRAND ACTIONS */}

                      <div className="flex flex-wrap items-center gap-2">

                        <button
                          type="button"
                          title="Move up"
                          onClick={() =>
                            moveBrand(index, -1)
                          }
                          disabled={index === 0}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-30"
                        >
                          <ChevronUp size={17} />
                        </button>

                        <button
                          type="button"
                          title="Move down"
                          onClick={() =>
                            moveBrand(index, 1)
                          }
                          disabled={
                            index === brandSections.length - 1
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-30"
                        >
                          <ChevronDown size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            toggleBrandActive(brandId)
                          }
                          className={`flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold ${
                            item.isActive === false
                              ? "bg-gray-200 text-gray-700 hover:bg-gray-300"
                              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {item.isActive === false ? (
                            <>
                              <EyeOff size={14} />
                              Enable
                            </>
                          ) : (
                            <>
                              <Eye size={14} />
                              Active
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            removeBrand(brandId)
                          }
                          className="flex h-9 items-center gap-1.5 rounded-lg bg-red-50 px-3 text-xs font-bold text-red-600 hover:bg-red-100"
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>

                      </div>
                    </div>

                    {/* PRODUCT SECTION */}

                    <div className="p-4 md:p-5">

                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

                        <div>
                          <h4 className="flex items-center gap-2 text-sm font-bold text-gray-800">
                            <ShoppingBag
                              size={16}
                              className="text-amber-700"
                            />
                            Select Featured Products
                          </h4>

                          <p className="mt-1 text-[11px] text-gray-500">
                            Choose which products should appear under this brand.
                          </p>
                        </div>

                        <span className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800">
                          {selectedIds.length} Selected
                        </span>
                      </div>

                      {/* SEARCH PRODUCTS */}

                      <div className="relative mb-4 max-w-md">
                        <Search
                          size={16}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                          value={
                            productSearch[brandId] || ""
                          }
                          onChange={(e) =>
                            setProductSearch((old) => ({
                              ...old,
                              [brandId]: e.target.value,
                            }))
                          }
                          placeholder={`Search ${brand.name || "brand"} products...`}
                          className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-xs outline-none transition focus:border-amber-600 focus:bg-white"
                        />
                      </div>

                      {/* PRODUCT LIST */}

                      {brandProducts.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-red-200 bg-red-50/50 p-5 text-center">
                          <AlertCircle
                            size={22}
                            className="mx-auto mb-2 text-red-500"
                          />

                          <p className="text-xs font-bold text-red-700">
                            No products found for this brand.
                          </p>

                          <p className="mt-1 text-[11px] text-gray-500">
                            Check the Product brand ID and brandSlug fields. This page currently loads up to 48 products.
                          </p>
                        </div>
                      ) : visibleProducts.length === 0 ? (
                        <EmptyState
                          title="No matching products"
                          description="Try a different product search."
                        />
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

                          {visibleProducts.map((product) => {
                            const productId = getId(product);

                            const checked =
                              selectedIds.includes(productId);

                            const productImage =
                              product.images?.[0] ||
                              product.image ||
                              "";

                            const price =
                              product.discountPrice > 0
                                ? product.discountPrice
                                : product.price;

                            return (
                              <label
                                key={productId}
                                className={`group flex cursor-pointer gap-3 rounded-xl border p-3 transition ${
                                  checked
                                    ? "border-amber-400 bg-amber-50/70 shadow-sm"
                                    : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                                }`}
                              >

                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    toggleProduct(
                                      brandId,
                                      productId
                                    )
                                  }
                                  className="mt-1 h-4 w-4 shrink-0 accent-[#6b3b0a]"
                                />

                                <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-white p-1">
                                  {productImage ? (
                                    <img
                                      src={productImage}
                                      alt={product.name || "Product"}
                                      className="h-full w-full object-contain"
                                    />
                                  ) : (
                                    <Package
                                      size={23}
                                      className="text-gray-300"
                                    />
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p className="line-clamp-2 text-xs font-bold leading-5 text-gray-800">
                                    {product.name}
                                  </p>

                                  <p className="mt-1.5 text-xs font-extrabold text-amber-800">
                                    {money(price)}
                                  </p>

                                  <p
                                    className={`mt-1 flex items-center gap-1 text-[10px] font-bold ${
                                      checked
                                        ? "text-emerald-700"
                                        : "text-gray-400"
                                    }`}
                                  >
                                    {checked ? (
                                      <>
                                        <CheckCircle2
                                          size={12}
                                        />
                                        Selected
                                      </>
                                    ) : (
                                      <>
                                        <CirclePlus
                                          size={12}
                                        />
                                        Select product
                                      </>
                                    )}
                                  </p>
                                </div>

                              </label>
                            );
                          })}

                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                        <p className="text-[11px] text-gray-400">
                          Showing {visibleProducts.length} of{" "}
                          {brandProducts.length} available products
                        </p>

                        <p className="text-[11px] font-semibold text-amber-800">
                          {selectedIds.length} products selected
                        </p>
                      </div>

                    </div>
                  </article>
                );
              })}

            </div>
          )}

        </section>

        {/* ======================================
            BOTTOM SAVE BAR
        ====================================== */}

        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white/95 p-3 shadow-xl shadow-gray-900/5 backdrop-blur-xl md:px-5">

          <div className="hidden sm:block">
            <p className="text-xs font-bold text-gray-800">
              Homepage Settings
            </p>

            <p className="mt-0.5 text-[11px] text-gray-400">
              Remember to save your changes.
            </p>
          </div>

          <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">

            <button
              type="button"
              onClick={loadData}
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-xs font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50 sm:flex-none"
            >
              <RefreshCw size={15} />
              Reload
            </button>

            <button
              type="button"
              onClick={saveSettings}
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#6b3b0a] px-6 py-3 text-xs font-bold text-white shadow-md shadow-amber-900/10 transition hover:bg-[#522b05] disabled:opacity-50 sm:flex-none"
            >
              {saving ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Save size={16} />
              )}

              {saving
                ? "Saving Settings..."
                : "Save All Settings"}
            </button>

          </div>
        </div>

        {/* FOOTER */}

        <footer className="pb-5 pt-1 text-center">
          <p className="text-[11px] text-gray-400">
            Dazzle Admin Panel · Homepage Brand Management
          </p>
        </footer>

      </div>
    </main>
  );
}
