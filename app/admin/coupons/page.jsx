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
  LuCalendarDays,
  LuPercent,
  LuWallet,
  LuArrowUpRight,
  LuSparkles,
} from "react-icons/lu";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const ENDPOINTS = {
  products: `${API_URL}/products/all`,
  coupons: `${API_URL}/coupons/getAllCoupons/allCoupons`,
  createCoupon: `${API_URL}/coupons/createCoupon/create`,
  deleteCoupon: (id) => `${API_URL}/coupons/deleteCoupon/${id}`,
  vouchers: `${API_URL}/gift-voucher/getAllGiftVouchers/allGiftVouchers`,
  createVoucher: `${API_URL}/gift-voucher/createGiftVoucher/create`,
  deleteVoucher: (id) => `${API_URL}/gift-voucher/deleteGiftVoucher/${id}`,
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
  product?.name || product?.title || product?.productName || "Unnamed Product";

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
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || result.success === false) {
      throw new Error(result.message || "Something went wrong.");
    }

    return result;
  }, []);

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
    setSelectedProducts((previous) => [...new Set([...previous, ...ids])]);
  };

  const clearProducts = () => setSelectedProducts([]);

  const handleCreateCoupon = async (e) => {
    e.preventDefault();

    if (!coupon.code.trim()) return toast.error("Coupon code is required.");

    if (!coupon.discountValue || Number(coupon.discountValue) <= 0)
      return toast.error("Enter a valid discount value.");

    if (!selectedProducts.length)
      return toast.error("Select at least one product.");

    if (
      coupon.discountType === "percentage" &&
      Number(coupon.discountValue) > 100
    ) {
      return toast.error("Percentage cannot exceed 100.");
    }

    if (isBadDateRange(coupon))
      return toast.error("Expiry date must be after start date.");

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
            coupon.usageLimit === "" ? null : Number(coupon.usageLimit),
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

  const handleCreateVoucher = async (e) => {
    e.preventDefault();

    if (!voucher.code.trim() || !voucher.title.trim())
      return toast.error("Voucher code and title are required.");

    if (!voucher.initialBalance || Number(voucher.initialBalance) <= 0)
      return toast.error("Enter a valid voucher balance.");

    if (!selectedProducts.length)
      return toast.error("Select at least one product.");

    if (isBadDateRange(voucher))
      return toast.error("Expiry date must be after start date.");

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

  const updateCoupon = (key, value) =>
    setCoupon((previous) => ({ ...previous, [key]: value }));

  const updateVoucher = (key, value) =>
    setVoucher((previous) => ({ ...previous, [key]: value }));

  return (
    <main className="min-h-screen bg-[#f6f5f2] px-3 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-7">

        {/* HEADER */}
        <header className="relative overflow-hidden rounded-3xl bg-[#17191b] p-6 text-white shadow-xl sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full bg-[#8a5a2b]/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 right-1/3 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-amber-200">
                <LuSparkles />
                PROMOTION MANAGEMENT
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Coupon & Gift Voucher
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-gray-300">
                Create promotional campaigns, manage discounts and offer
                digital gift vouchers to your customers.
              </p>
            </div>

            <button
              onClick={handleRefresh}
              disabled={pageLoading}
              className="relative flex items-center justify-center gap-2 self-start rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold transition hover:bg-white/20 disabled:opacity-50 md:self-center"
            >
              <LuRefreshCw className={pageLoading ? "animate-spin" : ""} />
              Refresh Data
            </button>
          </div>
        </header>

        {/* STATS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Products"
            value={products.length}
            icon={<LuPackage />}
            description="Available products"
            color="amber"
          />

          <StatCard
            title="Total Coupons"
            value={coupons.length}
            icon={<LuTicket />}
            description="Created discount codes"
            color="blue"
          />

          <StatCard
            title="Gift Vouchers"
            value={vouchers.length}
            icon={<LuGift />}
            description="Available voucher records"
            color="green"
          />
        </div>

        {/* TABS */}
        <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-2 shadow-sm sm:flex-row">
          <TabButton
            active={activeTab === "coupon"}
            onClick={() => {
              setActiveTab("coupon");
              setSelectedProducts([]);
            }}
            icon={<LuTicket />}
            title="Create Coupon"
            subtitle="Discount campaigns"
          />

          <TabButton
            active={activeTab === "voucher"}
            onClick={() => {
              setActiveTab("voucher");
              setSelectedProducts([]);
            }}
            icon={<LuGift />}
            title="Gift Voucher"
            subtitle="Digital gift balance"
          />
        </div>

        {/* FORM + PRODUCT SELECTOR */}
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_0.95fr]">

          {/* FORM */}
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 px-5 py-5 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f7efe4] text-xl text-[#80501f]">
                  {activeTab === "coupon" ? <LuTicket /> : <LuGift />}
                </div>

                <div>
                  <h2 className="font-bold text-gray-900">
                    {activeTab === "coupon" ? "Coupon Details" : "Voucher Details"}
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Configure your promotional offer.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-7">
              {activeTab === "coupon" ? (
                <form onSubmit={handleCreateCoupon} className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Coupon Code" required>
                      <input
                        required
                        value={coupon.code}
                        onChange={(e) =>
                          updateCoupon("code", e.target.value.toUpperCase())
                        }
                        placeholder="EX: SAVE500"
                        className="input-style uppercase"
                      />
                    </Field>

                    <Field label="Discount Type">
                      <select
                        value={coupon.discountType}
                        onChange={(e) =>
                          updateCoupon("discountType", e.target.value)
                        }
                        className="input-style"
                      >
                        <option value="fixed">Fixed Amount (৳)</option>
                        <option value="percentage">Percentage (%)</option>
                      </select>
                    </Field>
                  </div>

                  <Field label="Description">
                    <input
                      value={coupon.description}
                      onChange={(e) =>
                        updateCoupon("description", e.target.value)
                      }
                      placeholder="Describe this coupon..."
                      className="input-style"
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Discount Value" required>
                      <div className="relative">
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
                          className="input-style pr-12"
                        />
                        <span className="absolute right-3 top-3 text-xs font-bold text-gray-400">
                          {coupon.discountType === "percentage" ? "%" : "BDT"}
                        </span>
                      </div>
                    </Field>

                    <Field label="Maximum Discount">
                      <input
                        type="number"
                        min="0"
                        disabled={coupon.discountType !== "percentage"}
                        value={coupon.maxDiscount}
                        onChange={(e) =>
                          updateCoupon("maxDiscount", e.target.value)
                        }
                        placeholder="Optional"
                        className="input-style disabled:bg-gray-100 disabled:text-gray-400"
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

                    <Field label="Total Usage Limit">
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

                  <DateFields
                    startDate={coupon.startDate}
                    expiryDate={coupon.expiryDate}
                    onStart={(value) => updateCoupon("startDate", value)}
                    onExpiry={(value) => updateCoupon("expiryDate", value)}
                  />

                  <SubmitButton loading={loading}>
                    Create Coupon
                  </SubmitButton>
                </form>
              ) : (
                <form onSubmit={handleCreateVoucher} className="space-y-5">
                  <Field label="Voucher Code" required>
                    <input
                      required
                      value={voucher.code}
                      onChange={(e) =>
                        updateVoucher("code", e.target.value.toUpperCase())
                      }
                      placeholder="EX: DAZZLE2000"
                      className="input-style uppercase"
                    />
                  </Field>

                  <Field label="Voucher Title" required>
                    <input
                      required
                      value={voucher.title}
                      onChange={(e) => updateVoucher("title", e.target.value)}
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
                      placeholder="Write voucher description..."
                      className="input-style min-h-24 resize-y"
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Initial Balance (BDT)" required>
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
                  </div>

                  <DateFields
                    startDate={voucher.startDate}
                    expiryDate={voucher.expiryDate}
                    onStart={(value) => updateVoucher("startDate", value)}
                    onExpiry={(value) => updateVoucher("expiryDate", value)}
                  />

                  <Field label="Admin Note">
                    <textarea
                      value={voucher.adminNote}
                      onChange={(e) =>
                        updateVoucher("adminNote", e.target.value)
                      }
                      placeholder="Internal note for admin..."
                      className="input-style min-h-20 resize-y"
                    />
                  </Field>

                  <SubmitButton loading={loading}>
                    Create Gift Voucher
                  </SubmitButton>
                </form>
              )}
            </div>
          </section>

          {/* PRODUCT SELECTOR */}
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-gray-900">Select Products</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Choose applicable products for this offer.
                  </p>
                </div>

                <span className="rounded-xl bg-[#f7efe4] px-3 py-2 text-sm font-bold text-[#80501f]">
                  {selectedProducts.length} Selected
                </span>
              </div>

              <div className="relative mt-5">
                <LuSearch className="absolute left-4 top-3.5 text-gray-400" />
                <input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search by product name or slug..."
                  className="input-style pl-11"
                />
              </div>

              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={selectAllProducts}
                  className="text-xs font-bold text-[#80501f] hover:underline"
                >
                  Select All ({filteredProducts.length})
                </button>

                <button
                  type="button"
                  onClick={clearProducts}
                  className="text-xs font-semibold text-red-500 hover:underline"
                >
                  Clear Selection
                </button>
              </div>
            </div>

            <div className="max-h-[650px] space-y-2 overflow-y-auto p-4 sm:p-5">
              {pageLoading ? (
                <div className="py-16 text-center text-sm text-gray-500">
                  <LuRefreshCw className="mx-auto mb-3 animate-spin text-2xl" />
                  Loading products...
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="py-16 text-center">
                  <LuPackage className="mx-auto mb-3 text-3xl text-gray-300" />
                  <p className="text-sm font-semibold text-gray-600">
                    No products found
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Try another product name.
                  </p>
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
                      className={`group flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                        selected
                          ? "border-[#a87942] bg-[#faf5ee] shadow-sm"
                          : "border-gray-100 bg-white hover:border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-100">
                        {image ? (
                          <img
                            src={image}
                            alt={getProductName(product)}
                            className="h-full w-full object-contain p-1"
                          />
                        ) : (
                          <LuPackage className="text-xl text-gray-400" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-gray-800">
                          {getProductName(product)}
                        </p>

                        <p className="mt-1 text-sm font-semibold text-[#80501f]">
                          {money(product.discountPrice || product.price || 0)}
                        </p>
                      </div>

                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                          selected
                            ? "border-[#80501f] bg-[#80501f] text-white"
                            : "border-gray-300 bg-white text-transparent"
                        }`}
                      >
                        <LuCheck size={14} />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="border-t border-gray-100 bg-gray-50 px-5 py-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Selected products</span>
                <span className="font-bold text-gray-800">
                  {selectedProducts.length} / {products.length}
                </span>
              </div>

              <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full rounded-full bg-[#80501f] transition-all"
                  style={{
                    width: `${
                      products.length
                        ? Math.min(
                            100,
                            (selectedProducts.length / products.length) * 100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </section>
        </div>

        {/* EXISTING OFFERS */}
        <OfferTable
          icon={<LuTicket className="text-[#80501f]" />}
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
          icon={<LuGift className="text-[#80501f]" />}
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
                <span className="font-bold text-green-700">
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
          min-height: 44px;
          border: 1px solid #e5e7eb;
          border-radius: 11px;
          padding: 11px 13px;
          font-size: 13px;
          outline: none;
          background: #fff;
          color: #171717;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .input-style:focus {
          border-color: #a87942;
          box-shadow: 0 0 0 3px rgba(168, 121, 66, 0.12);
        }

        .input-style:disabled {
          cursor: not-allowed;
        }

        .input-style::placeholder {
          color: #a1a1aa;
        }

        select.input-style {
          cursor: pointer;
        }
      `}</style>
    </main>
  );
}

function StatCard({ title, value, icon, description, color }) {
  const colors = {
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-green-50 text-green-700",
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900">
            {value.toLocaleString("en-BD")}
          </p>
          <p className="mt-1 text-xs text-gray-400">{description}</p>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl ${colors[color]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, title, subtitle }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-1 items-center gap-3 rounded-xl px-4 py-4 text-left transition ${
        active
          ? "bg-[#17191b] text-white shadow-md"
          : "text-gray-600 hover:bg-gray-50"
      }`}
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${
          active ? "bg-white/10 text-amber-300" : "bg-gray-100 text-[#80501f]"
        }`}
      >
        {icon}
      </span>

      <span>
        <span className="block text-sm font-bold">{title}</span>
        <span
          className={`mt-1 block text-xs ${
            active ? "text-gray-300" : "text-gray-400"
          }`}
        >
          {subtitle}
        </span>
      </span>

      {active && <LuArrowUpRight className="ml-auto" />}
    </button>
  );
}

function Field({ label, children, required }) {
  return (
    <label className="block space-y-2">
      <span className="block text-xs font-bold text-gray-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

function DateFields({ startDate, expiryDate, onStart, onExpiry }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Start Date">
        <div className="relative">
          <LuCalendarDays className="pointer-events-none absolute right-3 top-3.5 text-gray-400" />
          <input
            type="datetime-local"
            value={startDate}
            onChange={(e) => onStart(e.target.value)}
            className="input-style pr-10"
          />
        </div>
      </Field>

      <Field label="Expiry Date">
        <div className="relative">
          <LuCalendarDays className="pointer-events-none absolute right-3 top-3.5 text-gray-400" />
          <input
            type="datetime-local"
            value={expiryDate}
            onChange={(e) => onExpiry(e.target.value)}
            className="input-style pr-10"
          />
        </div>
      </Field>
    </div>
  );
}

function SubmitButton({ loading, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#17191b] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-black/10 transition hover:bg-[#80501f] disabled:cursor-not-allowed disabled:opacity-60"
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
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-gray-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
        <h2 className="flex items-center gap-3 font-bold text-gray-900">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f7efe4] text-lg">
            {icon}
          </span>
          {title}
        </h2>

        <span className="w-fit rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-600">
          {items.length} Records
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50 text-xs font-bold uppercase tracking-wide text-gray-500">
              {headers.map((header) => (
                <th key={header} className="px-4 py-4">
                  {header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {items.map((item) => {
              const id = getId(item);
              const status = getStatus(item);

              const statusStyle =
                status === "Active"
                  ? "bg-green-50 text-green-700"
                  : status === "Scheduled"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-red-50 text-red-600";

              return (
                <tr
                  key={id}
                  className="border-b last:border-0 transition hover:bg-gray-50/70"
                >
                  <td className="px-4 py-4">
                    <button
                      type="button"
                      onClick={() => copyCode(item.code)}
                      className="flex items-center gap-2 font-bold text-gray-900 hover:text-[#80501f]"
                      title="Copy code"
                    >
                      {item.code}
                      <LuCopy className="text-gray-400" />
                    </button>
                  </td>

                  {columns.map((column) => (
                    <td key={column.label} className="px-4 py-4 text-gray-600">
                      {column.render(item)}
                    </td>
                  ))}

                  <td className="px-4 py-4 text-gray-600">
                    {item.applicableProducts?.length || 0}
                  </td>

                  <td className="px-4 py-4 text-gray-600">
                    {formatDate(item.expiryDate)}
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${statusStyle}`}
                    >
                      {status}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <button
                      type="button"
                      onClick={() => onDelete(id)}
                      disabled={deletingId === id}
                      aria-label={`Delete ${item.code}`}
                      className="rounded-xl border border-red-100 p-2.5 text-red-500 transition hover:bg-red-50 disabled:opacity-40"
                    >
                      {deletingId === id ? (
                        <LuRefreshCw className="animate-spin" />
                      ) : (
                        <LuTrash2 />
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}

            {!items.length && (
              <tr>
                <td
                  colSpan={headers.length}
                  className="px-4 py-14 text-center"
                >
                  <LuWallet className="mx-auto mb-3 text-3xl text-gray-300" />
                  <p className="text-sm font-semibold text-gray-500">
                    {emptyText}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
