
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/purity */

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Activity,
  AlertCircle,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
  Flame,
  Hash,
  Loader2,
  Package,
  Plus,
  Power,
  RefreshCw,
  Save,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
  BadgePercent,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

const API = `${BASE}/Flashsell`;
const PRODUCTS_API = `${BASE}/products/search`;

// ==========================================
// API HELPER
// ==========================================

async function api(url, options = {}) {
  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const res = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options.body && !isFormData
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data?.success === false) {
    throw new Error(
      data?.message || `Request failed: ${res.status}`
    );
  }

  return data;
}

// ==========================================
// HELPERS
// ==========================================

const toInput = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  )
    .toISOString()
    .slice(0, 16);
};

const getProductId = (product) => {
  if (!product) return "";

  if (typeof product === "string") {
    return product;
  }

  return String(
    product._id ||
    product.id ||
    product.product?._id ||
    product.product ||
    ""
  );
};

const nameOf = (product) =>
  product?.name ||
  product?.title ||
  "Unnamed product";

const taka = (value) =>
  `৳ ${Number(value || 0).toLocaleString("en-BD")}`;

const getImage = (product) => {
  const image =
    product?.image ||
    product?.thumbnail ||
    product?.images?.[0]?.url ||
    product?.images?.[0]?.secure_url ||
    product?.images?.[0]?.src ||
    product?.images?.[0]?.image ||
    product?.images?.[0];

  return typeof image === "string"
    ? image
    : "/placeholder.png";
};

// Original product price
const getProductPrice = (product) => {
  return (
    Number(product?.price) ||
    Number(product?.variants?.[0]?.price) ||
    0
  );
};

// Selling price
const getSellingPrice = (product) => {
  return (
    Number(product?.discountPrice) ||
    getProductPrice(product)
  );
};

const EMPTY = {
  title: "Flash Sale",
  slug: "limited-time-offer",
  startAt: "",
  endAt: "",
  isActive: true,
  items: [],
};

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
// RESPONSE NORMALIZERS
// ==========================================

const getProductList = (json) => {
  const candidates = [
    json?.data?.products,
    json?.data?.items,
    json?.products,
    json?.items,
    json?.data,
  ];

  return candidates.find(Array.isArray) || [];
};

const getSalesList = (json) => {
  const candidates = [
    json?.data?.sales,
    json?.sales,
    json?.data,
  ];

  return candidates.find(Array.isArray) || [];
};

const getSaleStatus = (sale) => {
  const now = Date.now();

  const start = new Date(sale.startAt).getTime();
  const end = new Date(sale.endAt).getTime();

  if (!sale.isActive) return "Inactive";

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return "Inactive";
  }

  if (end <= now) return "Ended";
  if (start > now) return "Scheduled";

  return "Running";
};

// ==========================================
// SMALL COMPONENTS
// ==========================================

function StatCard({ icon: Icon, title, value, color }) {
  const colors = {
    amber: "bg-amber-50 text-amber-700",
    green: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
    red: "bg-rose-50 text-rose-700",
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

function StatusBadge({ status }) {
  const styles = {
    Running: "bg-emerald-50 text-emerald-700 border-emerald-100",
    Scheduled: "bg-blue-50 text-blue-700 border-blue-100",
    Ended: "bg-slate-100 text-slate-600 border-slate-200",
    Inactive: "bg-rose-50 text-rose-700 border-rose-100",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${
        styles[status] || styles.Inactive
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "Running"
            ? "bg-emerald-500"
            : status === "Scheduled"
              ? "bg-blue-500"
              : status === "Ended"
                ? "bg-slate-400"
                : "bg-rose-500"
        }`}
      />
      {status}
    </span>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function AdminFlashSalePage() {
  const [sales, setSales] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState("");

  const [search, setSearch] = useState("");
  const [products, setProducts] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [productError, setProductError] = useState("");

  const [manualId, setManualId] = useState("");

  const [saving, setSaving] = useState(false);
  const [loadingSales, setLoadingSales] = useState(true);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const searchController = useRef(null);
  const searchTimer = useRef(null);

  // ==========================================
  // LOAD FLASH SALES
  // ==========================================

  const load = useCallback(async () => {
    try {
      setLoadingSales(true);
      setError("");

      const json = await api(`${API}/getAllFlashSales`);

      setSales(getSalesList(json));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSales(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // ==========================================
  // PRODUCT SEARCH
  // ==========================================

  const searchProducts = useCallback(async (keyword) => {
    const query = keyword.trim();

    if (!query) {
      setProducts([]);
      setProductError("");
      setSearchLoading(false);
      return;
    }

    searchController.current?.abort();

    const controller = new AbortController();
    searchController.current = controller;

    try {
      setSearchLoading(true);
      setProductError("");

      const params = new URLSearchParams({
        search: query,
        limit: "20",
        page: "1",
      });

      const json = await api(
        `${PRODUCTS_API}?${params.toString()}`,
        { signal: controller.signal }
      );

      const list = getProductList(json);

      if (!controller.signal.aborted) {
        setProducts(list);
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setProductError(err.message);
        setProducts([]);
      }
    } finally {
      if (!controller.signal.aborted) {
        setSearchLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    clearTimeout(searchTimer.current);

    if (!search.trim()) {
      searchController.current?.abort();
      setProducts([]);
      setProductError("");
      setSearchLoading(false);
      return;
    }

    searchTimer.current = setTimeout(() => {
      searchProducts(search);
    }, 400);

    return () => clearTimeout(searchTimer.current);
  }, [search, searchProducts]);

  useEffect(() => {
    return () => {
      clearTimeout(searchTimer.current);
      searchController.current?.abort();
    };
  }, []);

  // ==========================================
  // FORM HELPERS
  // ==========================================

  const set = (key, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const findProduct = (value) => {
    const id = getProductId(value);

    return (
      products.find(
        (product) => getProductId(product) === id
      ) ||
      (value && typeof value === "object"
        ? value
        : {
            _id: id,
            name: `ID: ${id}`,
          })
    );
  };

  // ==========================================
  // ADD PRODUCT
  // ==========================================

  const addItem = (product) => {
    const productId = getProductId(product);

    if (!productId) {
      setError("Invalid product");
      return;
    }

    setForm((prev) => {
      const alreadyExists = prev.items.some(
        (item) => getProductId(item.product) === productId
      );

      if (alreadyExists) return prev;

      return {
        ...prev,
        items: [
          ...prev.items,
          {
            product:
              typeof product === "object"
                ? product
                : findProduct(productId),
            badge: "",
            tag: "",
          },
        ],
      };
    });

    setError("");
    setMessage("");
  };

  // ==========================================
  // ADD BY PRODUCT ID
  // ==========================================

  const addById = async () => {
  const id = manualId.trim();

  if (!/^[a-f0-9]{24}$/i.test(id)) {
    setError("Invalid product ID");
    return;
  }

  const alreadyAdded = form.items.some(
    (item) => getProductId(item.product) === id
  );

  if (alreadyAdded) {
    setError("This product is already added");
    return;
  }

  try {
    setSaving(true);
    setError("");
    setProductError("");

    const json = await api(`${API}/product/${id}`);

    const product = json?.data;

    if (!product?._id) {
      throw new Error("Product information not found");
    }

    addItem(product);
    setManualId("");

    setMessage("Product added successfully");
  } catch (err) {
    setError(err.message);
  } finally {
    setSaving(false);
  }
};

  // ==========================================
  // UPDATE PRODUCT BADGE / TAG
  // ==========================================

  const setItem = (id, key, value) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        const productId = getProductId(item.product);

        return productId === String(id)
          ? { ...item, [key]: value }
          : item;
      }),
    }));
  };

  // ==========================================
  // REMOVE PRODUCT
  // ==========================================

  const removeItem = (id) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter(
        (item) => getProductId(item.product) !== String(id)
      ),
    }));
  };

  // ==========================================
  // RESET
  // ==========================================

  const reset = () => {
    setForm({ ...EMPTY, items: [] });
    setEditId("");
    setError("");
    setMessage("");
    setSearch("");
    setProducts([]);
    setManualId("");
    setProductError("");
  };

  // ==========================================
  // EDIT FLASH SALE
  // ==========================================

  const edit = (sale) => {
    setEditId(sale._id);

    setError("");
    setMessage("");
    setSearch("");
    setProducts([]);

    const items = (sale.items || [])
      .filter((item) => item.product)
      .map((item) => {
        const product =
          typeof item.product === "object"
            ? item.product
            : {
                _id: String(item.product),
                name: `ID: ${item.product}`,
              };

        return {
          product,
          badge: item.badge || "",
          tag: item.tag || "",
        };
      });

    setForm({
      title: sale.title || "",
      slug: sale.slug || "",
      startAt: toInput(sale.startAt),
      endAt: toInput(sale.endAt),
      isActive: Boolean(sale.isActive),
      items,
    });


  };

  // ==========================================
  // CREATE / UPDATE
  // ==========================================

  async function submit(e) {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!form.title.trim()) {
      return setError("Please enter a flash sale title");
    }

    if (!form.slug.trim()) {
      return setError("Please enter a slug");
    }

    if (!form.items.length) {
      return setError("Add at least one product");
    }

    const startAt = form.startAt
      ? new Date(form.startAt)
      : new Date();

    const endAt = new Date(form.endAt);

    if (
      Number.isNaN(startAt.getTime()) ||
      Number.isNaN(endAt.getTime())
    ) {
      return setError("Invalid date");
    }

    if (endAt <= startAt) {
      return setError("End time must be after start time");
    }

    const invalidItem = form.items.find(
      (item) => !getProductId(item.product)
    );

    if (invalidItem) {
      return setError("One or more products have invalid IDs");
    }

    setSaving(true);

    try {
      const url = editId
        ? `${API}/updateFlashSale/${editId}`
        : `${API}/createFlashSale`;

      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim(),
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        isActive: form.isActive,

        items: form.items.map((item) => ({
          product: getProductId(item.product),
          badge: item.badge || "",
          tag: item.tag || "",
        })),
      };

      const wasEditing = Boolean(editId);

      await api(url, {
        method: wasEditing ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      reset();

      setMessage(
        wasEditing
          ? "Flash sale updated successfully"
          : "Flash sale created successfully"
      );

      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // DELETE FLASH SALE
  // ==========================================

  async function remove(sale) {
    if (saving) return;

    if (!window.confirm(`Delete "${sale.title}"?`)) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      await api(`${API}/deleteFlashSale/${sale._id}`, {
        method: "DELETE",
      });

      if (editId === sale._id) {
        reset();
      }

      setMessage("Flash sale deleted successfully");

      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // STATISTICS
  // ==========================================

  const stats = useMemo(() => {
    const statuses = sales.map(getSaleStatus);

    return {
      total: sales.length,
      running: statuses.filter((s) => s === "Running").length,
      scheduled: statuses.filter((s) => s === "Scheduled").length,
      ended: statuses.filter(
        (s) => s === "Ended" || s === "Inactive"
      ).length,
    };
  }, [sales]);

  // ==========================================
  // UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#f7f8fa]">
      <div className="mx-auto max-w-[1450px] space-y-6 p-4 md:p-6 lg:p-8">

        {/* HEADER */}

        <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-[#6b3b0a] p-3.5 text-white shadow-lg shadow-amber-900/15">
              <Flame size={27} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">
                  Flash Sale Management
                </h1>

                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Admin Panel
                </span>
              </div>

              <p className="mt-1.5 text-sm text-slate-500">
                Create, manage and monitor your promotional flash sales.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={load}
              disabled={loadingSales}
              className={btn}
            >
              <RefreshCw
                size={15}
                className={loadingSales ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => {
                reset();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={primary}
            >
              <Plus size={16} />
              New Flash Sale
            </button>
          </div>
        </header>

        {/* NOTIFICATIONS */}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-red-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p className="flex-1 text-sm font-medium">{error}</p>
            <button type="button" onClick={() => setError("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {message && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-700">
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <p className="flex-1 text-sm font-medium">{message}</p>
            <button type="button" onClick={() => setMessage("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={ShoppingBag} title="Total Flash Sales" value={stats.total} color="amber" />
          <StatCard icon={Activity} title="Running Now" value={stats.running} color="green" />
          <StatCard icon={CalendarClock} title="Scheduled" value={stats.scheduled} color="blue" />
          <StatCard icon={Clock} title="Ended / Inactive" value={stats.ended} color="red" />
        </section>

        {/* CREATE / EDIT FORM */}

        <form onSubmit={submit} className={`${card} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <SectionHeading
              icon={editId ? Edit3 : Flame}
              title={editId ? "Update Flash Sale" : "Create New Flash Sale"}
              description={
                editId
                  ? "Update your existing flash sale information."
                  : "Configure your flash sale and add promotional products."
              }
            />

            {editId && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold uppercase text-amber-800">
                Editing Mode
              </span>
            )}
          </div>

          {/* BASIC INFORMATION */}

          <div className="space-y-5 p-5">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                <SettingsIcon />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                Basic Information
              </h3>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <label>
                <span className={label}>Flash Sale Title</span>
                <input
                  className={input}
                  required
                  maxLength={100}
                  value={form.title}
                  disabled={saving}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="Flash Sale"
                />
              </label>

              <label>
                <span className={label}>URL Slug</span>
                <div className="relative">
                  <Hash size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    className={`${input} pl-9`}
                    required
                    pattern="[a-z0-9-]+"
                    value={form.slug}
                    disabled={saving}
                    onChange={(e) =>
                      set(
                        "slug",
                        e.target.value
                          .toLowerCase()
                          .trim()
                          .replace(/\s+/g, "-")
                          .replace(/[^a-z0-9-]/g, "")
                      )
                    }
                    placeholder="limited-time-offer"
                  />
                </div>
              </label>

              <label>
                <span className={label}>Start Date & Time</span>
                <div className="relative">
                  <CalendarDays size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="datetime-local"
                    className={`${input} pl-9`}
                    value={form.startAt}
                    disabled={saving}
                    onChange={(e) => set("startAt", e.target.value)}
                  />
                </div>
                <span className="mt-1.5 block text-[11px] text-slate-400">
                  Empty means start immediately.
                </span>
              </label>

              <label>
                <span className={label}>End Date & Time</span>
                <div className="relative">
                  <CalendarClock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="datetime-local"
                    className={`${input} pl-9`}
                    required
                    value={form.endAt}
                    disabled={saving}
                    onChange={(e) => set("endAt", e.target.value)}
                  />
                </div>
              </label>
            </div>

            {/* ACTIVE STATUS */}

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => set("isActive", !form.isActive)}
                className="flex w-full items-center justify-between gap-3 text-left"
              >
                <span className="flex items-center gap-3">
                  <span className={`rounded-xl p-2.5 ${form.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500"}`}>
                    <Power size={19} />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-slate-800">
                      Flash Sale Visibility
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {form.isActive ? "This flash sale is enabled." : "This flash sale is currently disabled."}
                    </span>
                  </span>
                </span>

                <span className={`h-6 w-11 rounded-full p-1 transition ${form.isActive ? "bg-emerald-500" : "bg-slate-300"}`}>
                  <span className={`block h-4 w-4 rounded-full bg-white shadow transition ${form.isActive ? "translate-x-5" : ""}`} />
                </span>
              </button>
            </div>
          </div>

          {/* PRODUCT SEARCH */}

          <div className="border-t border-slate-100 p-5">
            <SectionHeading
              icon={Search}
              title="Search Products"
              description="Find products from your store and add them to this flash sale."
            />

            <div className="mt-5">
              <div className="relative">
                <Search size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  className={`${input} h-12 pl-11 pr-12`}
                  placeholder="Search product name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {searchLoading ? (
                  <Loader2 size={18} className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-amber-700" />
                ) : search ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X size={17} />
                  </button>
                ) : null}
              </div>

              {search.trim() && (
                <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between bg-slate-50 px-4 py-3">
                    <p className="text-xs font-semibold text-slate-600">Search Results</p>
                    <span className="text-[11px] text-slate-400">{products.length} products</span>
                  </div>

                  {searchLoading ? (
                    <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500">
                      <Loader2 size={17} className="animate-spin" />
                      Searching products...
                    </div>
                  ) : productError ? (
                    <div className="flex items-center gap-2 p-4 text-sm text-red-600">
                      <AlertCircle size={17} />
                      {productError}
                    </div>
                  ) : products.length > 0 ? (
                    <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
                      {products.map((product) => {
                        const productId = getProductId(product);

                        const alreadyAdded = form.items.some(
                          (item) => getProductId(item.product) === productId
                        );

                        return (
                          <li
                            key={productId}
                            className="flex items-center justify-between gap-3 p-3 transition hover:bg-amber-50/30 sm:p-4"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white">
                                <img
                                  src={getImage(product)}
                                  alt={nameOf(product)}
                                  className="h-full w-full object-contain p-1"
                                />
                              </div>

                              <div className="min-w-0">
                                <p className="line-clamp-2 text-sm font-semibold text-slate-800">
                                  {nameOf(product)}
                                </p>

                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-bold text-amber-800">
                                    {taka(getSellingPrice(product))}
                                  </span>

                                  {getProductPrice(product) > getSellingPrice(product) && (
                                    <span className="text-xs text-slate-400 line-through">
                                      {taka(getProductPrice(product))}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={alreadyAdded || saving}
                              onClick={() => addItem(product)}
                              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                                alreadyAdded
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-[#6b3b0a] text-white hover:bg-[#512c07]"
                              }`}
                            >
                              {alreadyAdded ? (
                                <>
                                  <CheckCircle2 size={14} />
                                  Added
                                </>
                              ) : (
                                <>
                                  <Plus size={14} />
                                  Add
                                </>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="py-10 text-center">
                      <Package size={30} className="mx-auto text-slate-300" />
                      <p className="mt-3 text-sm font-semibold text-slate-600">
                        No products found
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Try another product name.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* MANUAL PRODUCT ID */}

              <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Hash size={16} className="text-slate-500" />
                  <p className="text-xs font-bold text-slate-700">
                    Add Using Product ID
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    className={input}
                    placeholder="Paste MongoDB Product ID"
                    value={manualId}
                    disabled={saving}
                    onChange={(e) => setManualId(e.target.value)}
                  />

                  <button
                    type="button"
                    onClick={addById}
                    disabled={saving || !manualId.trim()}
                    className={primary}
                  >
                    <Plus size={15} />
                    Add Product ID
                  </button>
                </div>

                <p className="mt-2 text-[11px] text-slate-400">
                  Enter a valid 24-character MongoDB ObjectId.
                </p>
              </div>
            </div>
          </div>

          {/* SELECTED PRODUCTS */}

          <div className="border-t border-slate-100 p-5">
            <SectionHeading
              icon={ShoppingBag}
              title="Selected Products"
              description="Manage product badges and promotional tags."
              count={`${form.items.length} products`}
            />

            {form.items.length === 0 ? (
              <div className="mt-5 rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <ShoppingBag size={26} />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-700">
                  No Products Selected
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Search and add products from above.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {form.items.map((item, index) => {
                  const product = item.product;
                  const productId = getProductId(product);

                  return (
                    <div
                      key={productId}
                      className="overflow-hidden rounded-2xl border border-slate-200 transition hover:border-amber-200 hover:shadow-sm"
                    >
                      <div className="flex flex-wrap items-center gap-3 bg-slate-50/70 p-4">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6b3b0a] text-xs font-bold text-white">
                          {index + 1}
                        </div>

                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white">
                          <img
                            src={getImage(product)}
                            alt={nameOf(product)}
                            className="h-full w-full object-contain p-1"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-slate-800">
                            {nameOf(product)}
                          </h3>

                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-amber-800">
                              {taka(getSellingPrice(product))}
                            </span>

                            {getProductPrice(product) > getSellingPrice(product) && (
                              <span className="text-xs text-slate-400 line-through">
                                {taka(getProductPrice(product))}
                              </span>
                            )}
                          </div>

                          <p className="mt-1 break-all text-[10px] text-slate-400">
                            Product ID: {productId}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => removeItem(productId)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>
                      </div>

                      <div className="grid gap-4 p-4 sm:grid-cols-2">
                        <label>
                          <span className={label}>
                            <span className="flex items-center gap-1.5">
                              <BadgePercent size={13} />
                              Product Badge
                            </span>
                          </span>

                          <input
                            className={input}
                            placeholder="Example: Hot Product"
                            value={item.badge}
                            disabled={saving}
                            maxLength={60}
                            onChange={(e) =>
                              setItem(productId, "badge", e.target.value)
                            }
                          />
                        </label>

                        <label>
                          <span className={label}>
                            <span className="flex items-center gap-1.5">
                              <Tag size={13} />
                              Product Tag
                            </span>
                          </span>

                          <input
                            className={input}
                            placeholder="Example: Few Left!"
                            value={item.tag}
                            disabled={saving}
                            maxLength={60}
                            onChange={(e) =>
                              setItem(productId, "tag", e.target.value)
                            }
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* FORM FOOTER */}

          <div className="flex flex-col justify-between gap-3 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold text-slate-700">
                {form.items.length} products configured
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Review your details before saving.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {editId && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={reset}
                  className={btn}
                >
                  <X size={15} />
                  Cancel Edit
                </button>
              )}

              <button type="submit" disabled={saving} className={primary}>
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : editId ? (
                  <Save size={16} />
                ) : (
                  <Plus size={16} />
                )}

                {saving
                  ? "Please wait..."
                  : editId
                    ? "Update Flash Sale"
                    : "Create Flash Sale"}
              </button>
            </div>
          </div>
        </form>

        {/* ALL FLASH SALES */}

        <section className={`${card} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <SectionHeading
              icon={Flame}
              title="All Flash Sales"
              description="View and manage all your existing promotions."
              count={`${sales.length} total`}
            />

            <button
              type="button"
              onClick={load}
              disabled={loadingSales}
              className={btn}
            >
              <RefreshCw size={14} className={loadingSales ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          <div className="p-5">
            {loadingSales && sales.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 size={30} className="animate-spin text-amber-700" />
                <p className="mt-3 text-sm text-slate-500">
                  Loading flash sales...
                </p>
              </div>
            ) : sales.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 py-14 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <Flame size={27} />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-700">
                  No Flash Sales Found
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Create your first flash sale using the form above.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {sales.map((sale) => {
                  const status = getSaleStatus(sale);
                  const saleItems = sale.items || [];

                  return (
                    <div
                      key={sale._id}
                      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-amber-200 hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-3 p-4">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                            <Flame size={21} />
                          </div>

                          <div className="min-w-0">
                            <h3 className="break-words text-sm font-bold text-slate-900">
                              {sale.title}
                            </h3>
                            <p className="mt-1 break-all text-xs text-slate-400">
                              /{sale.slug}
                            </p>
                          </div>
                        </div>

                        <StatusBadge status={status} />
                      </div>

                      <div className="grid grid-cols-2 gap-3 px-4 pb-4">
                        <div className="rounded-xl bg-slate-50 p-3">
                          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase text-slate-400">
                            <Package size={12} />
                            Products
                          </div>
                          <p className="mt-1.5 text-lg font-bold text-slate-800">
                            {saleItems.length}
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-3">
                          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase text-slate-400">
                            <CalendarClock size={12} />
                            End Date
                          </div>
                          <p className="mt-1.5 text-xs font-bold text-slate-800">
                            {sale.endAt
                              ? new Date(sale.endAt).toLocaleString()
                              : "Not set"}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-slate-100 px-4 py-3">
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="text-slate-400">Start</span>
                          <span className="font-medium text-slate-600">
                            {sale.startAt
                              ? new Date(sale.startAt).toLocaleString()
                              : "Not set"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="text-slate-400">End</span>
                          <span className="font-medium text-slate-600">
                            {sale.endAt
                              ? new Date(sale.endAt).toLocaleString()
                              : "Not set"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-[10px] font-medium text-slate-400">
                          ID: {String(sale._id).slice(-8)}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => edit(sale)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-40"
                          >
                            <Edit3 size={14} />
                            Edit
                          </button>

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => remove(sale)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-40"
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* FOOTER */}

        <div className="flex flex-wrap items-center justify-between gap-3 pb-6">
          <p className="text-xs text-slate-400">
            Flash Sale Management · Dazzle Admin
          </p>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Activity size={14} />
            <span>{stats.running} active promotions running</span>
          </div>
        </div>
      </div>
    </main>
  );
}

// ==========================================
// SMALL ICON
// ==========================================

function SettingsIcon() {
  return <Sparkles size={18} />;
}
