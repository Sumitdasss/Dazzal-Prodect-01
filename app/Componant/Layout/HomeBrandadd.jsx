/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const RAW_API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const API = RAW_API.replace(/\/+$/, "");
const BASE = API.endsWith("/api") ? `${API}/homeBrand` : `${API}/api/homeBrand`;

const BRAND_API = API.endsWith("/api") ? `${API}/category` : `${API}/api/category`;
const PRODUCT_API = API.endsWith("/api") ? `${API}/products` : `${API}/api/products`;

async function request(url, options = {}) {
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData;

  const response = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: {
      ...(isForm ? {} : options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(json.message || `Request failed (${response.status})`);
  }

  return json;
}

const unwrapArray = (result) => {
  const data = result?.data ?? result?.brands ?? result?.products ?? result;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.brands)) return data.brands;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const getId = (item) => String(item?._id || item?.id || "");

const getImage = (item) =>
  item?.brandImage?.url ||
  item?.brandImage ||
  item?.images?.[0] ||
  item?.image ||
  "";

const money = (value) => `৳${Number(value || 0).toLocaleString("en-IN")}`;

export default function HomeBrandAdminPage() {
  const [section, setSection] = useState(null);
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState("");
  const [bannerLink, setBannerLink] = useState("");
  const [bannerAlt, setBannerAlt] = useState("");
  const [bannerPlacement, setBannerPlacement] = useState("top");

  const [editingBanner, setEditingBanner] = useState(null);
  const [brandSearch, setBrandSearch] = useState("");
  const [productSearch, setProductSearch] = useState({});

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [sectionResult, brandResult, productResult] = await Promise.all([
        request(`${BASE}/admin`),
        request(`${BRAND_API}/allBrands`),
        request(`${PRODUCT_API}/all`),
      ]);

      setSection(sectionResult.data || {});
      setBrands(
        unwrapArray(brandResult).filter((brand) => brand.isActive !== false)
      );
      setProducts(
        unwrapArray(productResult).filter((product) => product.isActive !== false)
      );
    } catch (err) {
      setError(err.message || "Data load failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const brandSections = section?.brandSections || [];
  const banners = section?.banners || [];

  const filteredBrands = useMemo(() => {
    const query = brandSearch.trim().toLowerCase();
    if (!query) return brands;

    return brands.filter((brand) =>
      `${brand.name} ${brand.slug}`.toLowerCase().includes(query)
    );
  }, [brands, brandSearch]);

  const addBrand = (brand) => {
    if (brandSections.some((item) => getId(item.brand) === getId(brand))) {
      setError("এই ব্র্যান্ডটি আগে থেকেই যোগ করা আছে।");
      return;
    }

    setError("");
    setSection((old) => ({
      ...old,
      brandSections: [
        ...(old?.brandSections || []),
        {
          _id: `new-${getId(brand)}`,
          brand,
          products: [],
          sortOrder: old?.brandSections?.length || 0,
          isActive: true,
        },
      ],
    }));
  };

  const removeBrand = (brandId) => {
    setSection((old) => ({
      ...old,
      brandSections: old.brandSections.filter(
        (item) => getId(item.brand) !== brandId
      ),
    }));
  };

  const moveBrand = (index, direction) => {
    setSection((old) => {
      const list = [...old.brandSections];
      const target = index + direction;

      if (target < 0 || target >= list.length) return old;

      [list[index], list[target]] = [list[target], list[index]];

      return { ...old, brandSections: list };
    });
  };

  const getProductsForBrand = (brand) => {
    const brandId = getId(brand);
    const brandSlug = String(brand?.slug || "").toLowerCase();

    return products.filter((product) => {
      const productBrandId =
        typeof product.brand === "object"
          ? getId(product.brand)
          : String(product.brand || "");

      const productBrandSlug = String(product.brandSlug || "").toLowerCase();

      return (
        productBrandId === brandId ||
        productBrandSlug === brandSlug
      );
    });
  };

  const toggleProduct = (brandId, productId) => {
    setSection((old) => ({
      ...old,
      brandSections: old.brandSections.map((item) => {
        if (getId(item.brand) !== brandId) return item;

        const current = (item.products || []).map((product) =>
          typeof product === "object" ? getId(product) : String(product)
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

  const toggleBrandActive = (brandId) => {
    setSection((old) => ({
      ...old,
      brandSections: old.brandSections.map((item) =>
        getId(item.brand) === brandId
          ? { ...item, isActive: !item.isActive }
          : item
      ),
    }));
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        title: section.title || "Shop by Brand",
        seeAllLink: section.seeAllLink || "/brands",
        isActive: section.isActive !== false,
        brandSections: brandSections.map((item) => ({
          brand: getId(item.brand),
          products: (item.products || []).map((product) =>
            typeof product === "object" ? getId(product) : String(product)
          ),
          isActive: item.isActive !== false,
        })),
      };

      const result = await request(`${BASE}/admin/update`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      setSection(result.data);
      setMessage("Homepage Brand Section সফলভাবে Save হয়েছে।");
    } catch (err) {
      setError(err.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const resetBannerForm = () => {
    setBannerFile(null);
    setBannerPreview("");
    setBannerLink("");
    setBannerAlt("");
    setBannerPlacement("top");
    setEditingBanner(null);
  };

  const selectBannerFile = (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("শুধুমাত্র Image নির্বাচন করুন।");
      return;
    }

    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const submitBanner = async (event) => {
    event.preventDefault();

    try {
      setError("");
      setMessage("");

      if (!editingBanner && !bannerFile) {
        throw new Error("Banner image নির্বাচন করুন।");
      }

      if (!editingBanner && banners.length >= 2) {
        throw new Error("সর্বোচ্চ ২টি ব্যানার যোগ করা যাবে।");
      }

      const form = new FormData();

      if (bannerFile) form.append("image", bannerFile);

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
        banners: result.data,
      }));

      resetBannerForm();
      setMessage(editingBanner ? "Banner updated." : "Banner added.");
    } catch (err) {
      setError(err.message || "Banner upload failed.");
    }
  };

  const editBanner = (banner) => {
    setEditingBanner(banner);
    setBannerPreview(banner.image);
    setBannerLink(banner.link || "");
    setBannerAlt(banner.alt || "");
    setBannerPlacement(banner.placement || "top");
    setBannerFile(null);
  };

  const deleteBanner = async (bannerId) => {
    if (!confirm("এই ব্যানারটি Delete করবেন?")) return;

    try {
      const result = await request(`${BASE}/admin/banners/${bannerId}`, {
        method: "DELETE",
      });

      setSection((old) => ({ ...old, banners: result.data }));
      if (editingBanner?._id === bannerId) resetBannerForm();
      setMessage("Banner deleted.");
    } catch (err) {
      setError(err.message);
    }
  };

  const moveBanner = async (index, direction) => {
    const list = [...banners];
    const target = index + direction;

    if (target < 0 || target >= list.length) return;

    [list[index], list[target]] = [list[target], list[index]];

    setSection((old) => ({ ...old, banners: list }));

    try {
      await request(`${BASE}/admin/banners/reorder`, {
        method: "PATCH",
        body: JSON.stringify({ ids: list.map((banner) => banner._id) }),
      });
    } catch (err) {
      setError(err.message);
      loadData();
    }
  };

  if (loading) {
    return (
      <main className="p-8 text-center text-gray-500">
        Loading Homepage Brand Settings...
      </main>
    );
  }

  if (!section) {
    return (
      <main className="p-8">
        <p className="text-red-600">{error || "Section not found."}</p>
        <button onClick={loadData} className="mt-3 rounded-lg bg-black px-4 py-2 text-white">
          Retry
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Homepage Brand Section
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage banners, brands and selected products.
            </p>
          </div>

          <button
            onClick={saveSettings}
            disabled={saving}
            className="rounded-xl bg-amber-700 px-6 py-3 font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save All Settings"}
          </button>
        </header>

        {message && (
          <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* GENERAL SETTINGS */}
        <section className="rounded-2xl border bg-white p-5">
          <h2 className="mb-4 text-lg font-bold">General Settings</h2>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="space-y-1 text-sm">
              <span className="font-medium">Section Title</span>
              <input
                value={section.title || ""}
                onChange={(e) =>
                  setSection({ ...section, title: e.target.value })
                }
                className="w-full rounded-lg border p-3"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">See All Link</span>
              <input
                value={section.seeAllLink || ""}
                onChange={(e) =>
                  setSection({ ...section, seeAllLink: e.target.value })
                }
                className="w-full rounded-lg border p-3"
              />
            </label>

            <label className="flex items-center gap-3 pt-6 text-sm font-medium">
              <input
                type="checkbox"
                checked={section.isActive !== false}
                onChange={(e) =>
                  setSection({ ...section, isActive: e.target.checked })
                }
                className="h-5 w-5"
              />
              Section Active
            </label>
          </div>
        </section>

        {/* BANNER MANAGEMENT */}
        <section className="rounded-2xl border bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">Banner Management</h2>
              <p className="text-xs text-gray-500">Maximum 2 banners.</p>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-sm text-amber-800">
              {banners.length}/2
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {banners.map((banner, index) => (
              <div key={banner._id} className="overflow-hidden rounded-xl border">
                <img
                  src={banner.image}
                  alt={banner.alt || "Banner"}
                  className="h-44 w-full bg-gray-100 object-cover"
                />

                <div className="space-y-2 p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">
                      Banner {index + 1} · {banner.placement}
                    </span>
                    <span className={banner.isActive ? "text-green-600" : "text-red-500"}>
                      {banner.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => moveBanner(index, -1)} disabled={index === 0}
                      className="rounded-lg border px-3 py-2 text-sm disabled:opacity-30">
                      ↑ Up
                    </button>
                    <button onClick={() => moveBanner(index, 1)} disabled={index === banners.length - 1}
                      className="rounded-lg border px-3 py-2 text-sm disabled:opacity-30">
                      ↓ Down
                    </button>
                    <button onClick={() => editBanner(banner)}
                      className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700">
                      Edit
                    </button>
                    <button onClick={() => deleteBanner(banner._id)}
                      className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {banners.length < 2 || editingBanner ? (
            <form onSubmit={submitBanner} className="mt-5 rounded-xl border border-dashed p-4">
              <h3 className="mb-3 font-semibold">
                {editingBanner ? "Edit Banner" : "Add New Banner"}
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">Banner Image</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => selectBannerFile(e.target.files?.[0])}
                    className="w-full rounded-lg border p-2 text-sm"
                  />
                  {bannerPreview && (
                    <img src={bannerPreview} alt="Preview"
                      className="mt-3 h-36 w-full rounded-lg object-cover" />
                  )}
                </div>

                <div className="space-y-3">
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium">Link</span>
                    <input
                      value={bannerLink}
                      onChange={(e) => setBannerLink(e.target.value)}
                      placeholder="/products/example"
                      className="w-full rounded-lg border p-3"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="mb-1 block font-medium">Alt Text</span>
                    <input
                      value={bannerAlt}
                      onChange={(e) => setBannerAlt(e.target.value)}
                      placeholder="Banner description"
                      className="w-full rounded-lg border p-3"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="mb-1 block font-medium">Placement</span>
                    <select
                      value={bannerPlacement}
                      onChange={(e) => setBannerPlacement(e.target.value)}
                      className="w-full rounded-lg border p-3"
                    >
                      <option value="top">Top - Brand Section এর উপরে</option>
                      <option value="bottom">Bottom - Brand Section এর নিচে</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button type="submit"
                  className="rounded-lg bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white">
                  {editingBanner ? "Update Banner" : "Upload Banner"}
                </button>

                {editingBanner && (
                  <button type="button" onClick={resetBannerForm}
                    className="rounded-lg border px-5 py-2.5 text-sm">
                    Cancel
                  </button>
                )}
              </div>
            </form>
          ) : (
            <p className="mt-4 text-sm text-gray-500">
              দুইটি ব্যানার যোগ করা হয়েছে। নতুন ব্যানার যোগ করতে একটি Delete করুন।
            </p>
          )}
        </section>

        {/* ADD BRANDS */}
        <section className="rounded-2xl border bg-white p-5">
          <h2 className="mb-3 text-lg font-bold">Add Brands</h2>

          <input
            value={brandSearch}
            onChange={(e) => setBrandSearch(e.target.value)}
            placeholder="Search brand..."
            className="mb-4 w-full rounded-lg border p-3 md:max-w-md"
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7">
            {filteredBrands.map((brand) => {
              const selected = brandSections.some(
                (item) => getId(item.brand) === getId(brand)
              );

              return (
                <button
                  type="button"
                  key={getId(brand)}
                  disabled={selected}
                  onClick={() => addBrand(brand)}
                  className={`rounded-xl border p-3 text-center transition ${
                    selected
                      ? "border-green-300 bg-green-50 opacity-70"
                      : "hover:border-amber-500 hover:bg-amber-50"
                  }`}
                >
                  {getImage(brand) ? (
                    <img src={getImage(brand)} alt={brand.name}
                      className="mx-auto h-12 w-full object-contain" />
                  ) : (
                    <div className="grid h-12 place-items-center font-bold">
                      {brand.name}
                    </div>
                  )}
                  <p className="mt-2 truncate text-xs font-semibold">{brand.name}</p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    {selected ? "Added ✓" : "+ Add Brand"}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* BRAND PRODUCT MANAGEMENT */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold">
            Selected Brands & Products ({brandSections.length})
          </h2>

          {brandSections.length === 0 && (
            <div className="rounded-xl border border-dashed bg-white p-8 text-center text-sm text-gray-500">
              উপরে থেকে ব্র্যান্ড Add করুন।
            </div>
          )}

          {brandSections.map((item, index) => {
            const brand = item.brand;
            const brandId = getId(brand);
            const brandProducts = getProductsForBrand(brand);
            const selectedIds = (item.products || []).map((product) =>
              typeof product === "object" ? getId(product) : String(product)
            );

            const query = (productSearch[brandId] || "").toLowerCase();

            const visibleProducts = brandProducts.filter((product) =>
              product.name?.toLowerCase().includes(query)
            );

            return (
              <div key={brandId} className="overflow-hidden rounded-2xl border bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-gray-50 p-4">
                  <div className="flex items-center gap-3">
                    {getImage(brand) && (
                      <img src={getImage(brand)} alt={brand.name}
                        className="h-12 w-16 rounded-lg bg-white object-contain p-1" />
                    )}
                    <div>
                      <h3 className="font-bold">{brand.name}</h3>
                      <p className="text-xs text-gray-500">
                        {selectedIds.length} products selected
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => moveBrand(index, -1)} disabled={index === 0}
                      className="rounded-lg border bg-white px-3 py-2 text-sm disabled:opacity-30">
                      ↑
                    </button>
                    <button onClick={() => moveBrand(index, 1)}
                      disabled={index === brandSections.length - 1}
                      className="rounded-lg border bg-white px-3 py-2 text-sm disabled:opacity-30">
                      ↓
                    </button>
                    <button onClick={() => toggleBrandActive(brandId)}
                      className="rounded-lg border bg-white px-3 py-2 text-sm">
                      {item.isActive === false ? "Inactive" : "Active"}
                    </button>
                    <button onClick={() => removeBrand(brandId)}
                      className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                      Remove
                    </button>
                  </div>
                </div>

                <div className="p-4">
                  <input
                    value={productSearch[brandId] || ""}
                    onChange={(e) =>
                      setProductSearch((old) => ({
                        ...old,
                        [brandId]: e.target.value,
                      }))
                    }
                    placeholder={`Search ${brand.name} products...`}
                    className="mb-4 w-full rounded-lg border p-3 md:max-w-md"
                  />

                  {brandProducts.length === 0 ? (
                    <p className="text-sm text-red-500">
                      এই ব্র্যান্ডের অধীনে কোনো প্রোডাক্ট পাওয়া যায়নি। Product-এর brand অথবা brandSlug চেক করুন।
                    </p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {visibleProducts.map((product) => {
                        const productId = getId(product);
                        const checked = selectedIds.includes(productId);

                        return (
                          <label
                            key={productId}
                            className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${
                              checked ? "border-amber-500 bg-amber-50" : "hover:bg-gray-50"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProduct(brandId, productId)}
                              className="mt-1 h-4 w-4 accent-amber-700"
                            />

                            <img
                              src={product.images?.[0] || product.image || ""}
                              alt={product.name}
                              className="h-16 w-16 rounded-lg bg-white object-contain"
                            />

                            <span className="min-w-0">
                              <span className="block line-clamp-2 text-sm font-semibold">
                                {product.name}
                              </span>
                              <span className="mt-1 block text-xs text-gray-500">
                                {money(product.discountPrice > 0 ? product.discountPrice : product.price)}
                              </span>
                              <span className="mt-1 block text-[11px] text-gray-400">
                                {checked ? "Selected ✓" : "Select product"}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  <p className="mt-3 text-xs text-gray-500">
                    Showing {visibleProducts.length} of {brandProducts.length} products.
                  </p>
                </div>
              </div>
            );
          })}
        </section>

        <div className="sticky bottom-3 flex justify-end">
          <button
            onClick={saveSettings}
            disabled={saving}
            className="rounded-xl bg-amber-700 px-7 py-3 font-bold text-white shadow-lg disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Homepage Section"}
          </button>
        </div>
      </div>
    </main>
  );
}
