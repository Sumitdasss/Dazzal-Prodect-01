
"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import useStore from "../../Data/store";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const formatPrice = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });

const getTitle = (item) => {
  const ram = item.selectedRam || item.selectedVariant?.ram || "";
  const storage = item.selectedStorage || item.selectedVariant?.storage || "";

  const memory =
    ram && storage
      ? `${String(ram).replace(/\s*GB$/i, "")}/${storage}`
      : ram || storage;

  const details = [
    item.selectedColor,
    memory,
    item.selectedVariant?.region,
  ]
    .filter(Boolean)
    .join(", ");

  return details && !item.name.includes("(")
    ? `${item.name} (${details})`
    : item.name;
};

const subscribe = () => () => {};

const Cartpage = () => {
  const { cart, increaseQuantity, decreaseQuantity, removeFromCart } =
    useStore();

  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  // Coupon states
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");

  // Gift voucher states
  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherMessage, setVoucherMessage] = useState("");

  const [messageType, setMessageType] = useState({
    coupon: "error",
    voucher: "error",
  });

  // Calculate subtotal
  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + Number(item.discountPrice || 0) * Number(item.quantity || 0),
        0
      ),
    [cart]
  );

  const count = cart.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  // Coupon discount
  const couponDiscount = appliedCoupon
    ? Math.min(Number(appliedCoupon.discount || 0), subtotal)
    : 0;

  // Voucher discount preview
  const remainingAfterCoupon = Math.max(0, subtotal - couponDiscount);

  const voucherDiscount = appliedVoucher
    ? Math.min(
        Number(appliedVoucher.balance || 0),
        remainingAfterCoupon
      )
    : 0;

  const totalDiscount = couponDiscount + voucherDiscount;

  const payableTotal = Math.max(0, subtotal - totalDiscount);

  // Common API request
  const apiRequest = async (url, options = {}) => {
    const response = await fetch(`${API_URL}${url}`, {
      credentials: "include",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || result.success === false) {
      throw new Error(result.message || "Something went wrong.");
    }

    return result;
  };

  // ==========================================
  // APPLY COUPON
  // ==========================================

  const handleApplyCoupon = async (e) => {
    e.preventDefault();

    const code = couponCode.trim().toUpperCase();

    if (!code) {
      setCouponMessage("Please enter a coupon code.");
      setMessageType((prev) => ({ ...prev, coupon: "error" }));
      return;
    }

    if (subtotal <= 0) {
      setCouponMessage("Your cart is empty.");
      setMessageType((prev) => ({ ...prev, coupon: "error" }));
      return;
    }

    try {
      setCouponLoading(true);
      setCouponMessage("");

      const result = await apiRequest("/coupons/apply", {
        method: "POST",
        body: JSON.stringify({
          code,
          subtotal,
        }),
      });

      const data = result.data;

      setAppliedCoupon({
        couponId: data.couponId,
        code: data.code,
        discount: Number(data.discount || 0),
      });

      setCouponCode(data.code || code);
      setCouponMessage(result.message || "Coupon applied successfully.");
      setMessageType((prev) => ({ ...prev, coupon: "success" }));

    } catch (error) {
      setAppliedCoupon(null);
      setCouponMessage(error.message);
      setMessageType((prev) => ({ ...prev, coupon: "error" }));
    } finally {
      setCouponLoading(false);
    }
  };

  // ==========================================
  // REMOVE COUPON
  // ==========================================

  const handleRemoveCoupon = async () => {
    try {
      await apiRequest("/coupons/remove", {
        method: "POST",
        body: JSON.stringify({}),
      });

      setAppliedCoupon(null);
      setCouponCode("");
      setCouponMessage("Coupon removed successfully.");
      setMessageType((prev) => ({ ...prev, coupon: "success" }));

    } catch (error) {
      setCouponMessage(error.message);
      setMessageType((prev) => ({ ...prev, coupon: "error" }));
    }
  };

  // ==========================================
  // APPLY GIFT VOUCHER
  // ==========================================

  const handleApplyVoucher = async (e) => {
    e.preventDefault();

    const code = voucherCode.trim().toUpperCase();

    if (!code) {
      setVoucherMessage("Please enter a gift voucher code.");
      setMessageType((prev) => ({ ...prev, voucher: "error" }));
      return;
    }

    try {
      setVoucherLoading(true);
      setVoucherMessage("");

      const result = await apiRequest("/gift-voucher/apply", {
        method: "POST",
        body: JSON.stringify({ code }),
      });

      const data = result.data;

      setAppliedVoucher({
        voucherId: data.voucherId,
        code: data.code,
        balance: Number(data.balance || 0),
      });

      setVoucherCode(data.code || code);
      setVoucherMessage(result.message || "Gift voucher applied successfully.");
      setMessageType((prev) => ({ ...prev, voucher: "success" }));

    } catch (error) {
      setAppliedVoucher(null);
      setVoucherMessage(error.message);
      setMessageType((prev) => ({ ...prev, voucher: "error" }));
    } finally {
      setVoucherLoading(false);
    }
  };

  // ==========================================
  // REMOVE GIFT VOUCHER
  // ==========================================

  const handleRemoveVoucher = () => {
    // Apply API only checks voucher balance.
    // Actual balance deduction happens at checkout.
    setAppliedVoucher(null);
    setVoucherCode("");
    setVoucherMessage("Gift voucher removed.");
    setMessageType((prev) => ({ ...prev, voucher: "success" }));
  };

  if (!isClient) {
    return <section className="min-h-screen bg-[#fffbf7]" />;
  }

  const checkoutUrl = (() => {
    const params = new URLSearchParams();

    if (appliedCoupon?.code) {
      params.set("coupon", appliedCoupon.code);
    }

    if (appliedVoucher?.code) {
      params.set("voucher", appliedVoucher.code);
    }

    const query = params.toString();

    return query ? `/checkout?${query}` : "/Cart/checkout";
  })();

  return (
    <section className="min-h-screen bg-[#fffbf7] text-[#111827]">
      <div className="w-full max-w-[1450px] mx-auto px-4 md:px-10 py-6">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm mb-4">
          <Link href="/" className="text-gray-500">
            Home
          </Link>
          <span className="text-gray-400">›</span>
          <span>Cart</span>
        </nav>

        <h1 className="text-2xl font-bold mb-5">
          Shopping Cart{" "}
          <span className="text-[#e6a817]">({count})</span>
        </h1>

        {cart.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center shadow-sm">
            <p className="mb-5 text-gray-500">
              Your cart is empty.
            </p>

            <Link
              href="/Shop"
              className="inline-block rounded-lg bg-[#d4a979] px-6 py-3 text-sm font-medium text-white"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <>
            {/* Cart items */}
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <div className="relative h-20 w-20 shrink-0 rounded-xl bg-gray-100 p-2">
                      <Link href={`/DetailPage/${item.slug}`}>
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-contain"
                          />
                        )}
                      </Link>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="absolute left-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white text-lg leading-none shadow"
                      >
                        ×
                      </button>
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm">{getTitle(item)}</p>

                      <p className="mt-1 font-bold">
                        ৳ {formatPrice(item.discountPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="ml-auto flex flex-col items-end gap-3">
                    <span
                      className={`text-xs font-semibold ${
                        item.isPreOrder
                          ? "text-amber-600"
                          : item.stock === 0
                            ? "text-red-500"
                            : "text-green-600"
                      }`}
                    >
                      {item.isPreOrder
                        ? "Pre Order"
                        : item.stock === 0
                          ? "Out of Stock"
                          : "In Stock"}
                    </span>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => decreaseQuantity(item.key)}
                        disabled={item.quantity <= 1}
                        aria-label="Decrease quantity"
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-300 disabled:opacity-50"
                      >
                        −
                      </button>

                      <span className="min-w-4 text-center text-sm">
                        {item.quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() => increaseQuantity(item.key)}
                        disabled={
                          item.stock > 0 &&
                          item.quantity >= item.stock
                        }
                        aria-label="Increase quantity"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1f2937] text-white disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom section */}
            <div className="mt-6 flex flex-col items-start justify-between gap-6 md:flex-row">

              {/* Coupon and voucher */}
              <div className="w-full max-w-sm space-y-5 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">

                {/* Coupon */}
                <div>
                  <h3 className="mb-3 text-sm font-bold">
                    Apply Promo Code
                  </h3>

                  <form onSubmit={handleApplyCoupon}>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => {
                          setCouponCode(e.target.value);
                          setCouponMessage("");
                        }}
                        disabled={!!appliedCoupon || couponLoading}
                        placeholder="Enter coupon code"
                        className="min-w-0 h-[46px] flex-1 rounded-xl border border-gray-200 px-3 text-sm uppercase outline-none focus:border-[#d4a979] disabled:bg-gray-100"
                      />

                      {appliedCoupon ? (
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          className="rounded-xl bg-red-50 px-4 text-xs font-bold text-red-600"
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="submit"
                          disabled={!couponCode.trim() || couponLoading}
                          className="rounded-xl bg-[#f5eee7] px-4 text-xs font-bold uppercase disabled:opacity-50"
                        >
                          {couponLoading ? "..." : "Apply"}
                        </button>
                      )}
                    </div>
                  </form>

                  {couponMessage && (
                    <p
                      className={`mt-2 text-xs ${
                        messageType.coupon === "success"
                          ? "text-green-600"
                          : "text-red-500"
                      }`}
                    >
                      {couponMessage}
                    </p>
                  )}

                  {appliedCoupon && (
                    <p className="mt-2 text-xs font-semibold text-green-600">
                      Coupon {appliedCoupon.code} applied: ৳
                      {formatPrice(couponDiscount)} discount
                    </p>
                  )}
                </div>

                <div className="border-t border-dashed" />

                {/* Gift Voucher */}
                <div>
                  <h3 className="mb-3 text-sm font-bold">
                    Gift Voucher
                  </h3>

                  <form onSubmit={handleApplyVoucher}>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={voucherCode}
                        onChange={(e) => {
                          setVoucherCode(e.target.value);
                          setVoucherMessage("");
                        }}
                        disabled={!!appliedVoucher || voucherLoading}
                        placeholder="Enter gift voucher"
                        className="min-w-0 h-[46px] flex-1 rounded-xl border border-gray-200 px-3 text-sm uppercase outline-none focus:border-[#d4a979] disabled:bg-gray-100"
                      />

                      {appliedVoucher ? (
                        <button
                          type="button"
                          onClick={handleRemoveVoucher}
                          className="rounded-xl bg-red-50 px-4 text-xs font-bold text-red-600"
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="submit"
                          disabled={!voucherCode.trim() || voucherLoading}
                          className="rounded-xl bg-[#f5eee7] px-4 text-xs font-bold uppercase disabled:opacity-50"
                        >
                          {voucherLoading ? "..." : "Apply"}
                        </button>
                      )}
                    </div>
                  </form>

                  {voucherMessage && (
                    <p
                      className={`mt-2 text-xs ${
                        messageType.voucher === "success"
                          ? "text-green-600"
                          : "text-red-500"
                      }`}
                    >
                      {voucherMessage}
                    </p>
                  )}

                  {appliedVoucher && (
                    <p className="mt-2 text-xs font-semibold text-green-600">
                      Voucher {appliedVoucher.code} applied.
                      Available balance: ৳
                      {formatPrice(appliedVoucher.balance)}
                    </p>
                  )}
                </div>
              </div>

              {/* Order summary */}
              <div className="w-full max-w-sm rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <h3 className="mb-4 text-base font-bold">
                  Order Summary
                </h3>

                <div className="flex justify-between border-b border-dashed pb-3 text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-bold">
                    ৳ {formatPrice(subtotal)}
                  </span>
                </div>

                {appliedCoupon && (
                  <div className="flex justify-between py-3 text-sm">
                    <span className="text-gray-500">
                      Coupon ({appliedCoupon.code})
                    </span>
                    <span className="font-semibold text-green-600">
                      - ৳ {formatPrice(couponDiscount)}
                    </span>
                  </div>
                )}

                {appliedVoucher && (
                  <div className="flex justify-between py-3 text-sm">
                    <span className="text-gray-500">
                      Gift Voucher
                    </span>
                    <span className="font-semibold text-green-600">
                      - ৳ {formatPrice(voucherDiscount)}
                    </span>
                  </div>
                )}

                {totalDiscount > 0 && (
                  <div className="flex justify-between border-t border-dashed py-3 text-sm">
                    <span className="text-gray-500">
                      Total Discount
                    </span>
                    <span className="font-bold text-green-600">
                      - ৳ {formatPrice(totalDiscount)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between border-t border-dashed py-4 text-base">
                  <span className="font-bold">Payable Total</span>
                  <span className="font-bold text-[#111518]">
                    ৳ {formatPrice(payableTotal)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/Shop"
                    className="rounded-lg bg-[#d4a979] py-3 text-center text-sm font-medium text-white"
                  >
                    Continue Shopping
                  </Link>

                  <Link
                    href={checkoutUrl}
                    className="rounded-lg bg-[#111518] py-3 text-center text-sm font-medium text-white"
                  >
                    Checkout
                  </Link>
                </div>

                <p className="mt-3 text-[11px] leading-5 text-gray-400">
                  Final discount and voucher balance will be verified
                  again by the server during checkout.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default Cartpage;
