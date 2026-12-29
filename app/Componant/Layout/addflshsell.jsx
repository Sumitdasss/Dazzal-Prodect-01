/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/purity */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ==========================================
// API CONFIGURATION
// ==========================================

const BASE =(process.env.NEXT_PUBLIC_API_URL|| "http://localhost:4000/api" )
const API = `${BASE}/Flashsell`;
const PRODUCTS_API = `${BASE}/products/search`;

// ==========================================
// HELPERS
// ==========================================

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || `Request failed: ${res.status}`);
  }

  return data;
}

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

const nameOf = (product) =>
  product?.name || product?.title || "Unnamed product";

const taka = (value) =>
  `৳${Number(value || 0).toLocaleString("en-IN")}`;

const EMPTY = {
  title: "Flash Sale",
  slug: "limited-time-offer",
  startAt: "",
  endAt: "",
  isActive: true,
  items: [],
};

const input =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#a8835a]";

const getProductList = (json) => {
  const candidates = [
    json?.data?.products,
    json?.data?.items,
    json?.data,
    json?.products,
    json?.items,
  ];

  return candidates.find(Array.isArray) || [];
};

const getSalesList = (json) => {
  const candidates = [
    json?.data?.sales,
    json?.data,
    json?.sales,
  ];

  return candidates.find(Array.isArray) || [];
};

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function AdminFlashSalePage() {
  const [sales, setSales] = useState([]);

  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState("");

  // Product search
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [productError, setProductError] = useState("");

  // Manual product ID
  const [manualId, setManualId] = useState("");

  // General states
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const searchController = useRef(null);
  const searchTimer = useRef(null);

  // ==========================================
  // LOAD ALL FLASH SALES
  // ==========================================

  const load = useCallback(async () => {
    try {
      const json = await api(`${API}/getAllFlashSales`);

      setSales(getSalesList(json));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // ==========================================
  // SERVER SIDE PRODUCT SEARCH
  // ==========================================

  const searchProducts = useCallback(async (keyword) => {
    const query = keyword.trim();

    if (!query) {
      setProducts([]);
      setProductError("");
      setSearchLoading(false);
      return;
    }

    // Previous request cancel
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
        {
          signal: controller.signal,
        }
      );

      const list = getProductList(json);

      setProducts(list);

    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Product Search Error:", err);

        setProductError(err.message);
        setProducts([]);
      }
    } finally {
      if (!controller.signal.aborted) {
        setSearchLoading(false);
      }
    }
  }, []);

  // ==========================================
  // SEARCH DEBOUNCE
  // ==========================================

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

    return () => {
      clearTimeout(searchTimer.current);
    };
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

  // ==========================================
  // FIND PRODUCT
  // ==========================================

  const findProduct = (value) => {
    const id = value?._id || value;

    return (
      products.find(
        (product) => String(product._id) === String(id)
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
    if (!product?._id) {
      setError("Invalid product");
      return;
    }

    setForm((prev) => {
      const alreadyExists = prev.items.some(
        (item) =>
          String(item.product?._id) === String(product._id)
      );

      if (alreadyExists) return prev;

      return {
        ...prev,
        items: [
          ...prev.items,
          {
            product,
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
  // ADD PRODUCT BY ID
  // ==========================================

  const addById = () => {
    const id = manualId.trim();

    if (!/^[a-f0-9]{24}$/i.test(id)) {
      setError("Invalid product ID");
      return;
    }

    setError("");

    addItem(findProduct(id));

    setManualId("");
  };

  // ==========================================
  // UPDATE SELECTED PRODUCT
  // ==========================================

  const setItem = (id, key, value) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        String(item.product._id) === String(id)
          ? { ...item, [key]: value }
          : item
      ),
    }));
  };

  // ==========================================
  // REMOVE PRODUCT
  // ==========================================

  const removeItem = (id) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter(
        (item) =>
          String(item.product._id) !== String(id)
      ),
    }));
  };

  // ==========================================
  // RESET FORM
  // ==========================================

  const reset = () => {
    setForm(EMPTY);
    setEditId("");
    setError("");
    setMessage("");
    setSearch("");
    setProducts([]);
    setManualId("");
  };

  // ==========================================
  // EDIT FLASH SALE
  // ==========================================

  const edit = (sale) => {
    setEditId(sale._id);

    setError("");
    setMessage("");

    const items = (sale.items || [])
      .filter((item) => item.product)
      .map((item) => ({
        product:
          typeof item.product === "object"
            ? item.product
            : {
                _id: item.product,
                name: `ID: ${item.product}`,
              },
        badge: item.badge || "",
        tag: item.tag || "",
      }));

    setForm({
      title: sale.title || "",
      slug: sale.slug || "",
      startAt: toInput(sale.startAt),
      endAt: toInput(sale.endAt),
      isActive: Boolean(sale.isActive),
      items,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ==========================================
  // CREATE / UPDATE FLASH SALE
  // ==========================================

  async function submit(e) {
    e.preventDefault();

    setError("");
    setMessage("");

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
          product: item.product._id,
          badge: item.badge,
          tag: item.tag,
        })),
      };

      await api(url, {
        method: editId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      reset();

      setMessage(
        editId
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
    if (!window.confirm(`Delete "${sale.title}"?`)) {
      return;
    }

    try {
      await api(
        `${API}/deleteFlashSale/${sale._id}`,
        {
          method: "DELETE",
        }
      );

      if (editId === sale._id) {
        reset();
      }

      setMessage("Flash sale deleted successfully");

      await load();

    } catch (err) {
      setError(err.message);
    }
  }

  // ==========================================
  // UI
  // ==========================================

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">

      {/* HEADER */}

      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Flash Sale Management
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Create, manage and update your flash sales.
        </p>
      </div>

      {/* FORM */}

      <form
        onSubmit={submit}
        className="space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100"
      >

        {/* BASIC INFORMATION */}

        <div className="grid gap-4 sm:grid-cols-2">

          <label className="text-xs font-semibold text-gray-600">
            Flash Sale Title

            <input
              className={input}
              required
              maxLength={100}
              value={form.title}
              onChange={(e) =>
                set("title", e.target.value)
              }
              placeholder="Flash Sale"
            />
          </label>

          <label className="text-xs font-semibold text-gray-600">
            Slug

            <input
              className={input}
              required
              pattern="[a-z0-9-]+"
              value={form.slug}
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
          </label>

          <label className="text-xs font-semibold text-gray-600">
            Start Date

            <input
              type="datetime-local"
              className={input}
              value={form.startAt}
              onChange={(e) =>
                set("startAt", e.target.value)
              }
            />

            <span className="mt-1 block text-[11px] text-gray-400">
              Empty means start immediately.
            </span>
          </label>

          <label className="text-xs font-semibold text-gray-600">
            End Date

            <input
              type="datetime-local"
              className={input}
              required
              value={form.endAt}
              onChange={(e) =>
                set("endAt", e.target.value)
              }
            />
          </label>

        </div>

        {/* ACTIVE STATUS */}

        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) =>
              set("isActive", e.target.checked)
            }
            className="h-4 w-4 accent-[#6b3f0f]"
          />

          Active Flash Sale
        </label>

        <div className="border-t pt-5">

          {/* PRODUCT SEARCH */}

          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-gray-900">
              Search Products
            </h2>

            <span className="text-xs text-gray-400">
              Server-side search
            </span>
          </div>

          <div className="relative mt-3">

            <input
              type="search"
              className={input}
              placeholder="Search product name..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />

            {searchLoading && (
              <span className="absolute right-3 top-2.5 text-xs text-gray-500">
                Searching...
              </span>
            )}

          </div>

          {/* SEARCH RESULTS */}

          {search.trim() && (
            <div className="mt-2 overflow-hidden rounded-xl border">

              {searchLoading ? (
                <p className="p-4 text-center text-sm text-gray-500">
                  Searching products...
                </p>
              ) : productError ? (
                <p className="p-4 text-sm text-red-500">
                  {productError}
                </p>
              ) : products.length > 0 ? (

                <ul className="max-h-72 divide-y overflow-y-auto">

                  {products.map((product) => {
                    const alreadyAdded = form.items.some(
                      (item) =>
                        String(item.product._id) ===
                        String(product._id)
                    );

                    const image =
                      product.image ||
                      product.thumbnail ||
                      product.images?.[0]?.url ||
                      product.images?.[0];

                    return (
                      <li
                        key={product._id}
                        className="flex items-center justify-between gap-3 p-3 hover:bg-gray-50"
                      >

                        <div className="flex min-w-0 items-center gap-3">

                          {image ? (
                            <img
                              src={image}
                              alt={nameOf(product)}
                              className="h-12 w-12 rounded-lg bg-gray-100 object-contain"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                              No image
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-gray-800">
                              {nameOf(product)}
                            </p>

                            <p className="text-xs text-gray-500">
                              {taka(
                                product.discountPrice ||
                                product.price
                              )}
                            </p>
                          </div>

                        </div>

                        <button
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => addItem(product)}
                          className="shrink-0 rounded-lg bg-[#6b3f0f] px-3 py-2 text-xs font-semibold text-white disabled:bg-gray-300"
                        >
                          {alreadyAdded ? "Added" : "+ Add"}
                        </button>

                      </li>
                    );
                  })}

                </ul>

              ) : (
                <p className="p-4 text-center text-sm text-gray-500">
                  No products found.
                </p>
              )}

            </div>
          )}

          {/* MANUAL PRODUCT ID */}

          <div className="mt-4">

            <p className="mb-2 text-xs font-semibold text-gray-600">
              Or add using Product ID
            </p>

            <div className="flex gap-2">

              <input
                className={input}
                placeholder="Paste MongoDB Product ID"
                value={manualId}
                onChange={(e) =>
                  setManualId(e.target.value)
                }
              />

              <button
                type="button"
                onClick={addById}
                className="shrink-0 rounded-lg border border-gray-300 px-4 text-sm font-semibold hover:bg-gray-50"
              >
                Add ID
              </button>

            </div>

          </div>

        </div>

        {/* SELECTED PRODUCTS */}

        <div className="border-t pt-5">

          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900">
              Selected Products
            </h2>

            <span className="rounded-full bg-[#f7eee2] px-3 py-1 text-xs font-bold text-[#6b3f0f]">
              {form.items.length} Products
            </span>
          </div>

          {form.items.length === 0 ? (

            <div className="rounded-xl border border-dashed p-8 text-center">
              <p className="text-sm text-gray-400">
                No products selected yet.
              </p>
            </div>

          ) : (

            <div className="space-y-3">

              {form.items.map((item) => {
                const product = item.product;

                const image =
                  product.image ||
                  product.thumbnail ||
                  product.images?.[0]?.url ||
                  product.images?.[0];

                return (
                  <div
                    key={product._id}
                    className="grid items-center gap-3 rounded-xl border bg-gray-50 p-3 sm:grid-cols-[1fr_150px_150px_auto]"
                  >

                    <div className="flex min-w-0 items-center gap-3">

                      {image && (
                        <img
                          src={image}
                          alt={nameOf(product)}
                          className="h-12 w-12 rounded-lg bg-white object-contain"
                        />
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-800">
                          {nameOf(product)}
                        </p>

                        <p className="text-xs text-gray-500">
                          Price: {taka(product.price)}
                        </p>

                        <p className="text-xs text-gray-500">
                          Discount:{" "}
                          {product.discountPrice
                            ? taka(product.discountPrice)
                            : "Not set"}
                        </p>
                      </div>

                    </div>

                    <input
                      className={input}
                      placeholder="Badge: Hot Product"
                      value={item.badge}
                      onChange={(e) =>
                        setItem(
                          product._id,
                          "badge",
                          e.target.value
                        )
                      }
                    />

                    <input
                      className={input}
                      placeholder="Tag: Few Left!"
                      value={item.tag}
                      onChange={(e) =>
                        setItem(
                          product._id,
                          "tag",
                          e.target.value
                        )
                      }
                    />

                    <button
                      type="button"
                      onClick={() =>
                        removeItem(product._id)
                      }
                      className="text-xs font-semibold text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>

                  </div>
                );
              })}

            </div>

          )}

        </div>

        {/* ERROR / SUCCESS */}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        {message && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        {/* ACTION BUTTONS */}

        <div className="flex flex-wrap gap-2 border-t pt-4">

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#6b3f0f] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#52300d] disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : editId
                ? "Update Flash Sale"
                : "Create Flash Sale"}
          </button>

          {editId && (
            <button
              type="button"
              onClick={reset}
              className="rounded-lg border px-5 py-2.5 text-sm font-semibold text-gray-700"
            >
              Cancel
            </button>
          )}

        </div>

      </form>

      {/* ======================================
          ALL FLASH SALES
      ====================================== */}

      <section className="space-y-3">

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">
            All Flash Sales
          </h2>

          <button
            type="button"
            onClick={load}
            className="text-sm font-semibold text-[#a87838]"
          >
            Refresh
          </button>
        </div>

        {sales.length === 0 ? (

          <div className="rounded-xl bg-white p-6 text-center text-sm text-gray-400">
            No flash sales found.
          </div>

        ) : (

          sales.map((sale) => {
            const now = Date.now();

            const status = !sale.isActive
              ? "Inactive"
              : new Date(sale.endAt).getTime() <= now
                ? "Ended"
                : new Date(sale.startAt).getTime() > now
                  ? "Scheduled"
                  : "Running";

            return (
              <div
                key={sale._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100"
              >

                <div className="min-w-0">

                  <p className="font-semibold text-gray-900">
                    {sale.title}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    {sale.items?.length || 0} products
                    {" · "}
                    Ends:{" "}
                    {sale.endAt
                      ? new Date(sale.endAt).toLocaleString()
                      : "N/A"}
                  </p>

                  <p
                    className={`mt-2 inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${
                      status === "Running"
                        ? "bg-green-100 text-green-700"
                        : status === "Scheduled"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {status}
                  </p>

                </div>

                <div className="flex gap-4 text-sm font-semibold">

                  <button
                    type="button"
                    onClick={() => edit(sale)}
                    className="text-[#a87838]"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => remove(sale)}
                    className="text-red-500"
                  >
                    Delete
                  </button>

                </div>

              </div>
            );
          })

        )}

      </section>

    </main>
  );
}
