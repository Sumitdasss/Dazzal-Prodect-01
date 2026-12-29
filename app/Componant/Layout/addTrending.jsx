/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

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
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-amber-600 focus:ring-1 focus:ring-amber-600";

const btn =
  "rounded-lg border border-gray-300 px-3 py-1.5 text-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40";

const primary =
  "rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-50";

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
  // API: /api/products/search/smart?q=iphone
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

      console.log("SMART PRODUCT SEARCH RESPONSE:", result);

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.message || `Search failed (${response.status})`
        );
      }

      // Backend returns products, not data
      const products = Array.isArray(result.products)
        ? result.products
        : [];

      const formattedProducts = products.map((product) => {
        const price = Number(product.price || 0);
        const discountPrice = Number(product.discountPrice || 0);

        const hasDiscount =
          discountPrice > 0 && discountPrice < price;

        const variants = product.variants || [];

        const stock = variants.length
          ? variants.reduce(
              (total, variant) =>
                total + Number(variant.stock || 0),
              0
            )
          : Number(product.stock || 0);

        return {
          ...product,
          image:
            product.image ||
            product.images?.[0] ||
            product.thumbnail ||
            "",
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
        console.error("SMART PRODUCT SEARCH ERROR:", err);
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
    showMessage("Selected image is empty. Please choose another image.", true);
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

    console.log("BANNER UPLOAD:", {
      name: file.name,
      type: file.type,
      size: file.size,
    });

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
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">

      {/* HEADER */}

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Trending Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage trending products and promotional banners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {message && (
            <span
              className={`text-sm ${
                error ? "text-red-600" : "text-green-600"
              }`}
            >
              {message}
            </span>
          )}

          {dirty && (
            <span className="text-sm font-medium text-orange-600">
              Unsaved changes
            </span>
          )}

          <button
            type="button"
            className={primary}
            disabled={busy || !loaded || !dirty}
            onClick={saveSection}
          >
            {busy ? "Please wait..." : "Save section"}
          </button>
        </div>
      </header>

      {/* LOADING */}

      {!loaded && (
        <div className="rounded-xl border bg-white p-10 text-center">
          {error ? (
            <>
              <p className="text-sm text-red-600">
                {message || "Failed to load trending data."}
              </p>

              <button
                type="button"
                className={`${primary} mt-4`}
                onClick={loadTrending}
                disabled={busy}
              >
                Try again
              </button>
            </>
          ) : (
            <p className="text-sm text-gray-500">
              Loading trending data...
            </p>
          )}
        </div>
      )}

      {loaded && (
        <>
          {/* SECTION SETTINGS */}

          <section className="space-y-4 rounded-xl border bg-white p-4">
            <h2 className="text-lg font-semibold">
              Section Settings
            </h2>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="space-y-2 text-sm font-medium">
                Section Title

                <input
                  className={input}
                  value={settings.title}
                  onChange={(e) =>
                    changeSettings({ title: e.target.value })
                  }
                  placeholder="Trending"
                />
              </label>

              <label className="space-y-2 text-sm font-medium">
                See All Link

                <input
                  className={input}
                  value={settings.seeAllLink}
                  onChange={(e) =>
                    changeSettings({ seeAllLink: e.target.value })
                  }
                  placeholder="/trending"
                />
              </label>

              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={settings.isActive}
                  onChange={(e) =>
                    changeSettings({ isActive: e.target.checked })
                  }
                />

                Show Trending Section
              </label>
            </div>
          </section>

          {/* BANNERS */}

          <section className="space-y-4 rounded-xl border bg-white p-4">
            <div>
              <h2 className="text-lg font-semibold">
                Trending Banners
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Upload and manage promotional banners.
                Recommended size: 1300 × 715.
              </p>
            </div>

            {/* ADD BANNER */}

            <form
              onSubmit={addBanner}
              className="grid gap-3 md:grid-cols-2"
            >
              <label className="space-y-1 text-sm">
                Banner Image

                <input
                  key={fileKey}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className={input}
                  disabled={busy}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      file: e.target.files?.[0] || null,
                    }))
                  }
                />
              </label>

              <label className="space-y-1 text-sm">
                Banner Link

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

              <label className="space-y-1 text-sm">
                Alt Text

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

              <label className="space-y-1 text-sm">
                Banner Position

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

              <button
                type="submit"
                className={`${primary} md:col-span-2`}
                disabled={busy}
              >
                + Add Banner
              </button>
            </form>

            {/* BANNER LIST */}

            {banners.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center">
                <p className="text-sm text-gray-500">
                  No banners added yet.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {banners.map((banner, index) => (
                  <div
                    key={banner._id}
                    className="space-y-3 rounded-xl border p-3"
                  >
                    <img
                      src={banner.image || "/placeholder.png"}
                      alt={banner.alt || "Trending banner"}
                      className="aspect-[20/11] w-full rounded-lg bg-gray-100 object-cover"
                    />

                    <label className="block space-y-1 text-xs text-gray-500">
                      Banner Link

                      <input
                        className={input}
                        defaultValue={banner.link || ""}
                        placeholder="Banner link"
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

                    <label className="block space-y-1 text-xs text-gray-500">
                      Alt Text

                      <input
                        className={input}
                        defaultValue={banner.alt || ""}
                        placeholder="Banner alt text"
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

                    <div className="flex flex-wrap gap-2">
                      {/* CHANGE IMAGE */}

                      <label className={`${btn} cursor-pointer`}>
                        Change Image

                        <input
                          type="file"
                          hidden
                          accept="image/jpeg,image/png,image/webp"
                          disabled={busy}
                          onChange={(e) => {
                            const file = e.target.files?.[0];

                            if (file) {
                              updateBanner(banner._id, {
                                image: file,
                              });
                            }

                            e.target.value = "";
                          }}
                        />
                      </label>

                      {/* HIDE / SHOW */}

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
                        {banner.isActive ? "Hide" : "Show"}
                      </button>

                      {/* UP */}

                      <button
                        type="button"
                        className={btn}
                        disabled={busy || index === 0}
                        onClick={() =>
                          reorderBanner(index, index - 1)
                        }
                      >
                        ↑
                      </button>

                      {/* DOWN */}

                      <button
                        type="button"
                        className={btn}
                        disabled={busy || index === banners.length - 1}
                        onClick={() =>
                          reorderBanner(index, index + 1)
                        }
                      >
                        ↓
                      </button>

                      {/* DELETE */}

                      <button
                        type="button"
                        className={`${btn} text-red-600`}
                        disabled={busy}
                        onClick={() => deleteBanner(banner._id)}
                      >
                        Delete
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Position: {banner.position}</span>

                      <span
                        className={
                          banner.isActive
                            ? "font-medium text-green-600"
                            : "font-medium text-red-500"
                        }
                      >
                        {banner.isActive ? "Active" : "Hidden"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* PRODUCT SEARCH */}

          <section className="space-y-4 rounded-xl border bg-white p-4">
            <div>
              <h2 className="text-lg font-semibold">
                Add Trending Products
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Search products by name, slug or variant SKU.
              </p>
            </div>

            <input
              className={input}
              placeholder="Search product name, slug or SKU..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            {searching && (
              <p className="text-xs text-gray-500">
                Searching products...
              </p>
            )}

            <div className="max-h-96 divide-y overflow-y-auto">
              {results.map((product) => (
                <div
                  key={product._id}
                  className="flex items-center gap-3 py-3"
                >
                  <img
                    src={product.image || "/placeholder.png"}
                    alt={product.name || "Product"}
                    className="h-14 w-14 rounded-lg bg-gray-50 object-contain"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {product.name}
                    </p>

                    <p className="text-sm text-gray-600">
                      ৳ {formatPrice(product.price)}
                    </p>

                    {product.oldPrice > 0 && (
                      <p className="text-xs text-gray-400 line-through">
                        ৳ {formatPrice(product.oldPrice)}
                      </p>
                    )}

                    <p
                      className={`text-xs ${
                        product.inStock
                          ? "text-green-600"
                          : "text-red-500"
                      }`}
                    >
                      {product.inStock ? "In Stock" : "Out of Stock"}
                    </p>
                  </div>

                  <button
                    type="button"
                    className={btn}
                    disabled={added.has(product._id)}
                    onClick={() => addProduct(product)}
                  >
                    {added.has(product._id) ? "Added ✓" : "+ Add"}
                  </button>
                </div>
              ))}

              {query.trim() && !searching && results.length === 0 && (
                <p className="py-6 text-center text-sm text-gray-500">
                  No products found.
                </p>
              )}

              {!query.trim() && (
                <p className="py-6 text-center text-sm text-gray-400">
                  Search products to add them to Trending.
                </p>
              )}
            </div>
          </section>

          {/* SELECTED TRENDING PRODUCTS */}

          <section className="space-y-4 rounded-xl border bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">
                  Trending Products ({items.length})
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Configure product tabs, badges and display order.
                </p>
              </div>

              {dirty && (
                <span className="text-xs font-medium text-orange-600">
                  Changes not saved
                </span>
              )}
            </div>

            {items.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center">
                <p className="text-sm text-gray-500">
                  No trending products selected.
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  Search and add products above.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item, index) => (
                  <div
                    key={getProductId(item)}
                    className="flex flex-wrap items-center gap-3 rounded-xl border p-3"
                  >
                    {/* PRODUCT IMAGE */}

                    <img
                      src={
                        item.product.image || "/placeholder.png"
                      }
                      alt={item.product.name || "Product"}
                      className="h-14 w-14 rounded-lg bg-gray-50 object-contain"
                    />

                    {/* PRODUCT DETAILS */}

                    <div className="min-w-40 flex-1">
                      <p className="text-sm font-semibold">
                        {item.product.name}
                      </p>

                      <p className="text-xs text-gray-500">
                        ৳ {formatPrice(item.product.price)}
                      </p>

                      <p className="text-xs text-gray-400">
                        Order: {index + 1}
                      </p>
                    </div>

                    {/* TABS */}

                    <div className="flex flex-wrap gap-3">
                      {TABS.map(([key, label]) => (
                        <label
                          key={key}
                          className="flex items-center gap-1 text-xs"
                        >
                          <input
                            type="checkbox"
                            checked={item.tabs.includes(key)}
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

                          {label}
                        </label>
                      ))}
                    </div>

                    {/* BADGE */}

                    <select
                      className="rounded-lg border px-2 py-2 text-xs"
                      value={item.badge}
                      onChange={(e) =>
                        patchItem(index, {
                          badge: e.target.value,
                        })
                      }
                    >
                      {BADGES.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>

                    {/* OFFICIAL */}

                    <label className="flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={item.isOfficial}
                        onChange={(e) =>
                          patchItem(index, {
                            isOfficial: e.target.checked,
                          })
                        }
                      />

                      Official
                    </label>

                    {/* MOVE UP */}

                    <button
                      type="button"
                      className={btn}
                      disabled={index === 0}
                      onClick={() =>
                        reorderProduct(index, index - 1)
                      }
                    >
                      ↑
                    </button>

                    {/* MOVE DOWN */}

                    <button
                      type="button"
                      className={btn}
                      disabled={index === items.length - 1}
                      onClick={() =>
                        reorderProduct(index, index + 1)
                      }
                    >
                      ↓
                    </button>

                    {/* REMOVE */}

                    <button
                      type="button"
                      className={`${btn} text-red-600`}
                      onClick={() => removeProduct(index)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* BOTTOM SAVE BUTTON */}

          <div className="flex justify-end pb-8">
            <button
              type="button"
              className={primary}
              disabled={busy || !dirty}
              onClick={saveSection}
            >
              {busy ? "Saving..." : "Save Trending Changes"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
