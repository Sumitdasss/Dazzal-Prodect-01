/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  LuTicket,
  LuGift,
  LuSearch,
  LuPlus,
  LuRefreshCw,
  LuTrash2,
  LuPackage,
  LuCheck,
  LuCopy,
} from "react-icons/lu";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const ENDPOINTS = {
  products: `${API_URL}/products/all`,

  coupons: `${API_URL}/coupons/getAllCoupons/allCoupons`,
  createCoupon: `${API_URL}/coupons/createCoupon/create`,
  deleteCoupon: (id) =>
    `${API_URL}/coupons/deleteCoupon/${id}`,

  vouchers: `${API_URL}/gift-voucher/getAllGiftVouchers/allGiftVouchers`,
  createVoucher: `${API_URL}/gift-voucher/createGiftVoucher/create`,
  deleteVoucher: (id) =>
    `${API_URL}/gift-voucher/deleteGiftVoucher/${id}`,
};

const initialCoupon = {
  code: "",
  description: "",
  discountType: "fixed",
  discountValue: "",
  maxDiscount: "",
  minOrderAmount: "0",
  usageLimit: "",
  perUserLimit: "1",
  startDate: "",
  expiryDate: "",
};

const initialVoucher = {
  code: "",
  title: "",
  description: "",
  initialBalance: "",
  usageLimit: "1",
  startDate: "",
  expiryDate: "",
  adminNote: "",
};

const getId = (item) => item?._id || item?.id || "";

const getProductName = (product) =>
  product?.name ||
  product?.title ||
  product?.productName ||
  "Unnamed Product";

const extractArray = (result) => {
  const candidates = [
    result?.data?.products,
    result?.data?.data,
    result?.data?.items,
    result?.products,
    result?.data,
  ];

  return candidates.find(Array.isArray) || [];
};

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

// datetime-local has no timezone; send ISO so the server doesn't read it as UTC
const toISO = (value) => (value ? new Date(value).toISOString() : null);

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "No expiry";

const isBadDateRange = ({ startDate, expiryDate }) =>
  startDate && expiryDate && new Date(expiryDate) <= new Date(startDate);

// Real status: an "active" offer can still be expired, scheduled or used up
const getStatus = (item) => {
  const now = Date.now();
  const status = String(item.status || "").toLowerCase();

  if (item.isActive === false) return "Inactive";
  if (status && status !== "active") return item.status;
  if (item.expiryDate && new Date(item.expiryDate).getTime() < now)
    return "Expired";
  if (item.startDate && new Date(item.startDate).getTime() > now)
    return "Scheduled";
  if (item.usageLimit && (item.usedCount || 0) >= item.usageLimit)
    return "Used up";
  if (item.balance != null && Number(item.balance) <= 0) return "Used up";

  return "Active";
};

export default function CouponManagementPage() {
  const [activeTab, setActiveTab] = useState("coupon");

  const [products, setProducts] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [vouchers, setVouchers] = useState([]);

  const [productSearch, setProductSearch] = useState("");
  const [selectedProducts, setSelectedProducts] = useState([]);

  const [coupon, setCoupon] = useState(initialCoupon);
  const [voucher, setVoucher] = useState(initialVoucher);

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [deletingId, setDeletingId] = useState("");

  const request = useCallback(async (url, options = {}) => {
    const response = await fetch(url, {
      credentials: "include",
      ...options,
      headers: {
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers,
      },
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || result.success === false) {
      throw new Error(
        result.message || "Something went wrong."
      );
    }

    return result;
  }, []);

  // ==========================================
  // LOAD DATA
  // ==========================================

  // One failed request no longer blanks the other two lists
  const loadData = useCallback(async () => {
    const [productResult, couponResult, voucherResult] =
      await Promise.allSettled([
        request(ENDPOINTS.products),
        request(ENDPOINTS.coupons),
        request(ENDPOINTS.vouchers),
      ]);

    const list = ({ data }, key) =>
      Array.isArray(data) ? data : data?.[key] || [];

    if (productResult.status === "fulfilled") {
      setProducts(extractArray(productResult.value));
    }
    if (couponResult.status === "fulfilled") {
      setCoupons(list(couponResult.value, "coupons"));
    }
    if (voucherResult.status === "fulfilled") {
      setVouchers(list(voucherResult.value, "vouchers"));
    }

    const failed = [productResult, couponResult, voucherResult].find(
      (result) => result.status === "rejected"
    );
    if (failed) {
      toast.error(failed.reason?.message || "Data loading failed.", {
        id: "load-error",
      });
    }

    setPageLoading(false);
  }, [request]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    setPageLoading(true);
    loadData();
  };

  // ==========================================
  // PRODUCT SEARCH
  // ==========================================

  const filteredProducts = useMemo(() => {
    const search = productSearch.trim().toLowerCase();

    if (!search) return products;

    return products.filter((product) => {
      const name = getProductName(product).toLowerCase();
      const slug = (product.slug || "").toLowerCase();

      return name.includes(search) || slug.includes(search);
    });
  }, [products, productSearch]);

  const toggleProduct = (id) => {
    setSelectedProducts((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const selectAllProducts = () => {
    const ids = filteredProducts.map(getId).filter(Boolean);

    setSelectedProducts((previous) => [
      ...new Set([...previous, ...ids]),
    ]);
  };

  const clearProducts = () => setSelectedProducts([]);

  // ==========================================
  // CREATE COUPON
  // ==========================================

  const handleCreateCoupon = async (e) => {
    e.preventDefault();

    if (!coupon.code.trim()) {
      return toast.error("Coupon code is required.");
    }

    if (!coupon.discountValue || Number(coupon.discountValue) <= 0) {
      return toast.error("Enter a valid discount value.");
    }

    if (selectedProducts.length === 0) {
      return toast.error("Select at least one product.");
    }

    if (
      coupon.discountType === "percentage" &&
      Number(coupon.discountValue) > 100
    ) {
      return toast.error("Percentage cannot exceed 100.");
    }

    if (isBadDateRange(coupon)) {
      return toast.error("Expiry date must be after start date.");
    }

    setLoading(true);

    try {
      await request(ENDPOINTS.createCoupon, {
        method: "POST",
        body: JSON.stringify({
          code: coupon.code.trim().toUpperCase(),
          description: coupon.description,
          discountType: coupon.discountType,
          discountValue: Number(coupon.discountValue),
          maxDiscount:
            coupon.discountType !== "percentage" || coupon.maxDiscount === ""
              ? null
              : Number(coupon.maxDiscount),
          minOrderAmount: Number(coupon.minOrderAmount || 0),
          usageLimit:
            coupon.usageLimit === ""
              ? null
              : Number(coupon.usageLimit),
          perUserLimit: Number(coupon.perUserLimit || 1),
          startDate: toISO(coupon.startDate),
          expiryDate: toISO(coupon.expiryDate),
          applicableProducts: selectedProducts,
        }),
      });

      toast.success("Coupon created successfully!");

      setCoupon(initialCoupon);
      setSelectedProducts([]);

      await loadData();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // CREATE GIFT VOUCHER
  // ==========================================

  const handleCreateVoucher = async (e) => {
    e.preventDefault();

    if (!voucher.code.trim() || !voucher.title.trim()) {
      return toast.error("Voucher code and title are required.");
    }

    if (
      !voucher.initialBalance ||
      Number(voucher.initialBalance) <= 0
    ) {
      return toast.error("Enter a valid voucher balance.");
    }

    if (selectedProducts.length === 0) {
      return toast.error("Select at least one product.");
    }

    if (isBadDateRange(voucher)) {
      return toast.error("Expiry date must be after start date.");
    }

    setLoading(true);

    try {
      await request(ENDPOINTS.createVoucher, {
        method: "POST",
        body: JSON.stringify({
          code: voucher.code.trim().toUpperCase(),
          title: voucher.title,
          description: voucher.description,
          initialBalance: Number(voucher.initialBalance),
          usageLimit: Number(voucher.usageLimit || 1),
          startDate: toISO(voucher.startDate),
          expiryDate: toISO(voucher.expiryDate),
          adminNote: voucher.adminNote,
          applicableProducts: selectedProducts,
        }),
      });

      toast.success("Gift voucher created successfully!");

      setVoucher(initialVoucher);
      setSelectedProducts([]);

      await loadData();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // DELETE
  // ==========================================

  const handleDelete = async (type, id) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete this ${type}?`
    );

    if (!confirmed) return;

    setDeletingId(id);

    try {
      const url =
        type === "coupon"
          ? ENDPOINTS.deleteCoupon(id)
          : ENDPOINTS.deleteVoucher(id);

      await request(url, { method: "DELETE" });

      toast.success(`${type} deleted successfully.`);
      await loadData();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeletingId("");
    }
  };

  // ==========================================
  // UI
  // ==========================================

  const updateCoupon = (key, value) => {
    setCoupon((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const updateVoucher = (key, value) => {
    setVoucher((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  return (
    <main className="min-h-screen bg-[#f8f7f4] p-4 md:p-7">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* HEADER */}

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Coupon & Gift Voucher
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Manage promotional offers and gift vouchers for products.
            </p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={pageLoading}
            className="flex items-center justify-center gap-2 rounded-xl border bg-white px-4 py-3 text-sm font-semibold hover:bg-gray-50"
          >
            <LuRefreshCw
              className={pageLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* STATISTICS */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Products</span>
              <LuPackage className="text-xl text-amber-600" />
            </div>
            <p className="mt-3 text-3xl font-bold">
              {products.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Coupons</span>
              <LuTicket className="text-xl text-amber-600" />
            </div>
            <p className="mt-3 text-3xl font-bold">
              {coupons.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Gift Vouchers</span>
              <LuGift className="text-xl text-amber-600" />
            </div>
            <p className="mt-3 text-3xl font-bold">
              {vouchers.length}
            </p>
          </div>
        </div>

        {/* TABS */}

        <div className="flex flex-wrap gap-2 rounded-xl border bg-white p-2">
          <button
            onClick={() => {
              setActiveTab("coupon");
              setSelectedProducts([]);
            }}
            className={`flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold ${
              activeTab === "coupon"
                ? "bg-[#17191b] text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            <LuTicket />
            Create Coupon
          </button>

          <button
            onClick={() => {
              setActiveTab("voucher");
              setSelectedProducts([]);
            }}
            className={`flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold ${
              activeTab === "voucher"
                ? "bg-[#17191b] text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            <LuGift />
            Create Gift Voucher
          </button>
        </div>

        {/* FORM */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

          <section className="rounded-2xl border bg-white p-5 md:p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                {activeTab === "coupon" ? (
                  <LuTicket size={22} />
                ) : (
                  <LuGift size={22} />
                )}
              </div>

              <div>
                <h2 className="font-bold text-gray-900">
                  {activeTab === "coupon"
                    ? "Coupon Details"
                    : "Gift Voucher Details"}
                </h2>

                <p className="text-xs text-gray-500">
                  Fill in the information below.
                </p>
              </div>
            </div>

            {activeTab === "coupon" ? (
              <form
                onSubmit={handleCreateCoupon}
                className="space-y-4"
              >
                <Field label="Coupon Code">
                  <input
                    required
                    value={coupon.code}
                    onChange={(e) =>
                      updateCoupon("code", e.target.value.toUpperCase())
                    }
                    placeholder="Example: SAVE500"
                    className="input-style"
                  />
                </Field>

                <Field label="Description">
                  <input
                    value={coupon.description}
                    onChange={(e) =>
                      updateCoupon("description", e.target.value)
                    }
                    placeholder="Special discount for selected products"
                    className="input-style"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Discount Type">
                    <select
                      value={coupon.discountType}
                      onChange={(e) =>
                        updateCoupon("discountType", e.target.value)
                      }
                      className="input-style"
                    >
                      <option value="fixed">Fixed Amount</option>
                      <option value="percentage">Percentage</option>
                    </select>
                  </Field>

                  <Field label="Discount Value">
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={coupon.discountValue}
                      onChange={(e) =>
                        updateCoupon("discountValue", e.target.value)
                      }
                      placeholder="500"
                      className="input-style"
                    />
                  </Field>
                </div>

                {coupon.discountType === "percentage" && (
                  <Field label="Maximum Discount (BDT)">
                    <input
                      type="number"
                      min="0"
                      value={coupon.maxDiscount}
                      onChange={(e) =>
                        updateCoupon("maxDiscount", e.target.value)
                      }
                      placeholder="1000"
                      className="input-style"
                    />
                  </Field>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Minimum Order (BDT)">
                    <input
                      type="number"
                      min="0"
                      value={coupon.minOrderAmount}
                      onChange={(e) =>
                        updateCoupon("minOrderAmount", e.target.value)
                      }
                      className="input-style"
                    />
                  </Field>

                  <Field label="Usage Limit">
                    <input
                      type="number"
                      min="1"
                      value={coupon.usageLimit}
                      onChange={(e) =>
                        updateCoupon("usageLimit", e.target.value)
                      }
                      placeholder="Unlimited"
                      className="input-style"
                    />
                  </Field>
                </div>

                <Field label="Per Customer Usage Limit">
                  <input
                    type="number"
                    min="1"
                    value={coupon.perUserLimit}
                    onChange={(e) =>
                      updateCoupon("perUserLimit", e.target.value)
                    }
                    className="input-style"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start Date">
                    <input
                      type="datetime-local"
                      value={coupon.startDate}
                      onChange={(e) =>
                        updateCoupon("startDate", e.target.value)
                      }
                      className="input-style"
                    />
                  </Field>

                  <Field label="Expiry Date">
                    <input
                      type="datetime-local"
                      value={coupon.expiryDate}
                      onChange={(e) =>
                        updateCoupon("expiryDate", e.target.value)
                      }
                      className="input-style"
                    />
                  </Field>
                </div>

                <SubmitButton loading={loading}>
                  Create Coupon
                </SubmitButton>
              </form>
            ) : (
              <form
                onSubmit={handleCreateVoucher}
                className="space-y-4"
              >
                <Field label="Voucher Code">
                  <input
                    required
                    value={voucher.code}
                    onChange={(e) =>
                      updateVoucher("code", e.target.value.toUpperCase())
                    }
                    placeholder="Example: DAZZLE2000"
                    className="input-style"
                  />
                </Field>

                <Field label="Voucher Title">
                  <input
                    required
                    value={voucher.title}
                    onChange={(e) =>
                      updateVoucher("title", e.target.value)
                    }
                    placeholder="Dazzle Gift Voucher"
                    className="input-style"
                  />
                </Field>

                <Field label="Description">
                  <textarea
                    value={voucher.description}
                    onChange={(e) =>
                      updateVoucher("description", e.target.value)
                    }
                    placeholder="Voucher description..."
                    className="input-style min-h-20"
                  />
                </Field>

                <Field label="Initial Balance (BDT)">
                  <input
                    required
                    type="number"
                    min="1"
                    value={voucher.initialBalance}
                    onChange={(e) =>
                      updateVoucher("initialBalance", e.target.value)
                    }
                    placeholder="2000"
                    className="input-style"
                  />
                </Field>

                <Field label="Usage Limit">
                  <input
                    type="number"
                    min="1"
                    value={voucher.usageLimit}
                    onChange={(e) =>
                      updateVoucher("usageLimit", e.target.value)
                    }
                    className="input-style"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start Date">
                    <input
                      type="datetime-local"
                      value={voucher.startDate}
                      onChange={(e) =>
                        updateVoucher("startDate", e.target.value)
                      }
                      className="input-style"
                    />
                  </Field>

                  <Field label="Expiry Date">
                    <input
                      type="datetime-local"
                      value={voucher.expiryDate}
                      onChange={(e) =>
                        updateVoucher("expiryDate", e.target.value)
                      }
                      className="input-style"
                    />
                  </Field>
                </div>

                <Field label="Admin Note">
                  <textarea
                    value={voucher.adminNote}
                    onChange={(e) =>
                      updateVoucher("adminNote", e.target.value)
                    }
                    placeholder="Internal note..."
                    className="input-style min-h-20"
                  />
                </Field>

                <SubmitButton loading={loading}>
                  Create Gift Voucher
                </SubmitButton>
              </form>
            )}
          </section>

          {/* PRODUCT SELECTOR */}

          <section className="rounded-2xl border bg-white p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-gray-900">
                  Select Products
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Choose which products this offer applies to.
                </p>
              </div>

              <span className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">
                {selectedProducts.length} Selected
              </span>
            </div>

            <div className="relative mb-4">
              <LuSearch className="absolute left-3 top-3.5 text-gray-400" />
              <input
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search product..."
                className="input-style pl-10"
              />
            </div>

            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={selectAllProducts}
                className="text-xs font-semibold text-amber-700"
              >
                Select All ({filteredProducts.length})
              </button>

              <button
                type="button"
                onClick={clearProducts}
                className="text-xs font-semibold text-red-500"
              >
                Clear Selection
              </button>
            </div>

            <div className="max-h-[500px] space-y-2 overflow-y-auto pr-1">
              {pageLoading ? (
                <div className="py-12 text-center text-sm text-gray-500">
                  Loading products...
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="py-12 text-center text-sm text-gray-500">
                  No products found.
                </div>
              ) : (
                filteredProducts.map((product) => {
                  const id = getId(product);
                  const selected = selectedProducts.includes(id);

                  const image =
                    product.images?.[0]?.url ||
                    product.images?.[0] ||
                    product.image ||
                    product.thumbnail ||
                    "";

                  return (
                    <button
                      type="button"
                      key={id}
                      onClick={() => toggleProduct(id)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                        selected
                          ? "border-amber-500 bg-amber-50"
                          : "border-gray-100 hover:bg-gray-50"
                      }`}
                    >
                      {image ? (
                        <img
                          src={image}
                          alt={getProductName(product)}
                          className="h-12 w-12 rounded-lg bg-gray-100 object-contain"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100">
                          <LuPackage className="text-gray-400" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-800">
                          {getProductName(product)}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {money(
                            product.discountPrice ||
                            product.price ||
                            0
                          )}
                        </p>
                      </div>

                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                          selected
                            ? "border-amber-600 bg-amber-600 text-white"
                            : "border-gray-300"
                        }`}
                      >
                        {selected && <LuCheck size={15} />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </div>

        <OfferTable
          icon={<LuTicket className="text-amber-600" />}
          title="Existing Coupons"
          emptyText="No coupons found."
          items={coupons}
          columns={[
            {
              label: "Discount",
              render: (item) =>
                item.discountType === "percentage"
                  ? `${item.discountValue}%`
                  : money(item.discountValue),
            },
            {
              label: "Usage",
              render: (item) =>
                `${item.usedCount || 0} / ${item.usageLimit ?? "∞"}`,
            },
          ]}
          deletingId={deletingId}
          onDelete={(id) => handleDelete("coupon", id)}
        />

        <OfferTable
          icon={<LuGift className="text-amber-600" />}
          title="Existing Gift Vouchers"
          emptyText="No gift vouchers found."
          items={vouchers}
          columns={[
            {
              label: "Initial Balance",
              render: (item) => money(item.initialBalance),
            },
            {
              label: "Remaining",
              render: (item) => (
                <span className="font-semibold text-green-700">
                  {money(item.balance)}
                </span>
              ),
            },
          ]}
          deletingId={deletingId}
          onDelete={(id) => handleDelete("voucher", id)}
        />
      </div>

      <style jsx global>{`
        .input-style {
          width: 100%;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          padding: 11px 12px;
          font-size: 13px;
          outline: none;
          background: white;
          color: #171717;
        }

        .input-style:focus {
          border-color: #bd9259;
          box-shadow: 0 0 0 3px rgba(189, 146, 89, 0.1);
        }

        .input-style::placeholder {
          color: #a1a1aa;
        }
      `}</style>
    </main>
  );
}

// ==========================================
// SMALL COMPONENTS
// ==========================================

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold text-gray-700">
        {label}
      </span>
      {children}
    </label>
  );
}

function SubmitButton({ loading, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#17191b] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#303438] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <>
          <LuRefreshCw className="animate-spin" />
          Processing...
        </>
      ) : (
        <>
          <LuPlus />
          {children}
        </>
      )}
    </button>
  );
}

function OfferTable({
  icon,
  title,
  emptyText,
  items,
  columns,
  deletingId,
  onDelete,
}) {
  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`${code} copied`);
    } catch {
      toast.error("Could not copy the code.");
    }
  };

  const headers = [
    "Code",
    ...columns.map((column) => column.label),
    "Products",
    "Expires",
    "Status",
    "Action",
  ];

  return (
    <section className="rounded-2xl border bg-white p-5 md:p-6">
      <h2 className="mb-5 flex items-center gap-2 font-bold">
        {icon}
        {title} ({items.length})
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[750px] text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50 text-gray-500">
              {headers.map((header) => (
                <th key={header} className="p-3">
                  {header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {items.map((item) => {
              const id = getId(item);
              const status = getStatus(item);

              return (
                <tr key={id} className="border-b last:border-0">
                  <td className="p-3 font-bold">
                    <button
                      type="button"
                      onClick={() => copyCode(item.code)}
                      className="flex items-center gap-2"
                      title="Copy code"
                    >
                      {item.code}
                      <LuCopy className="text-gray-400" />
                    </button>
                  </td>

                  {columns.map((column) => (
                    <td key={column.label} className="p-3">
                      {column.render(item)}
                    </td>
                  ))}

                  <td className="p-3">
                    {item.applicableProducts?.length || 0}
                  </td>
                  <td className="p-3">{formatDate(item.expiryDate)}</td>

                  <td className="p-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs ${
                        status === "Active"
                          ? "bg-green-50 text-green-700"
                          : status === "Scheduled"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-red-50 text-red-600"
                      }`}
                    >
                      {status}
                    </span>
                  </td>

                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => onDelete(id)}
                      disabled={deletingId === id}
                      aria-label={`Delete ${item.code}`}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-40"
                    >
                      <LuTrash2 />
                    </button>
                  </td>
                </tr>
              );
            })}

            {!items.length && (
              <tr>
                <td
                  colSpan={headers.length}
                  className="p-8 text-center text-gray-400"
                >
                  {emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}