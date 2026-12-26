/* eslint-disable react-hooks/purity */
/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import useStore from "../../../Data/store.js";
import { DISTRICTS, divisionOf, areasOf } from "../locations.js";

// ==========================================
// API CONFIGURATION
// ==========================================

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api";

const AUTH = `${API}/auth`;
const ORDERS = `${API}/order`;
const COUPONS = `${API}/coupons`;
const VOUCHERS = `${API}/gift-voucher`;

// ==========================================
// API HELPER - EXPRESS SESSION
// ==========================================

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data.message || "Something went wrong"
    );

    error.status = response.status;
    throw error;
  }

  return data;
}

// ==========================================
// HELPERS
// ==========================================

const taka = (amount) =>
  `৳${Number(amount || 0).toLocaleString("en-IN")}`;

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#d4a878] disabled:bg-gray-50";

const PAYMENT_METHODS = [
  {
    value: "cash_on_delivery",
    title: "Cash on Delivery",
    description: "Pay when your order arrives.",
  },
  {
    value: "online_payment",
    title: "Online Payment",
    description: "Pay the full amount online.",
  },
  {
    value: "partial_payment",
    title: "Partial Payment",
    description:
      "Pay an advance amount now and the remaining amount later.",
  },
];

const PAYMENT_GATEWAYS = [
  {
    value: "sslcommerz",
    title: "SSLCommerz",
    description: "Cards, Mobile Banking and Internet Banking",
  },
  {
    value: "bkash",
    title: "bKash",
    description: "Pay securely using bKash",
  },
];

// ==========================================
// CART ITEM CONVERSION
// ==========================================

function toLine(item) {
  const variant = item.selectedVariant;

  const color = item.selectedColor || variant?.color || "";
  const ram = item.selectedRam || variant?.ram || "";
  const storage =
    item.selectedStorage || variant?.storage || "";

  const variantName =
    item.selectedVariantName || variant?.variantName || "";

  const region = variant?.region || "";

  return {
    key: item.key,
    name: item.name,
    image: item.image,

    price:
      Number(item.discountPrice) ||
      Number(item.price) ||
      0,

    oldPrice: Number(item.price) || 0,
    quantity: Number(item.quantity) || 1,
    stock: variant?.stock ?? item.stock,

    variants: item.variants || [],
    selected: variant || null,

    details: [
      color && `Color: ${color}`,
      ram && `RAM: ${ram}`,
      storage && `Storage: ${storage}`,
      variantName,
      region,
    ].filter(Boolean),

    order: {
      productId: item._id,
      variantId: variant?._id || null,
      sku: variant?.sku || "",
      color,
      ram,
      storage,
      variantName,
      region,
    },
  };
}

// ==========================================
// UI COMPONENTS
// ==========================================

function Card({ step, title, children }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
      <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-gray-900">
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d4a878] text-xs text-[#b98a55]">
          {step}
        </span>
        {title}
      </h2>

      {children}
    </section>
  );
}

function Option({
  name,
  checked,
  onChange,
  title,
  subtitle,
}) {
  return (
    <label
      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
        checked
          ? "border-[#d4a878] bg-[#fffdf8]"
          : "border-gray-200"
      }`}
    >
      <span>
        <span className="block text-sm font-semibold">
          {title}
        </span>

        {subtitle && (
          <span className="block text-xs text-gray-400">
            {subtitle}
          </span>
        )}
      </span>

      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="accent-[#d4a878]"
      />
    </label>
  );
}

function Field({ label, required, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-gray-600">
        {label}
        {required && (
          <span className="text-red-500"> *</span>
        )}
      </span>

      {children}
    </label>
  );
}

// ==========================================
// VARIANT HELPERS
// ==========================================

const VARIANT_FIELDS = [
  ["color", "Color"],
  ["ram", "RAM"],
  ["storage", "Storage"],
];

const EXTRA_FIELDS = [
  ["region", "Region"],
  ["variantName", "Variant"],
];

function picksFrom(variant) {
  if (!variant) return {};

  return {
    color: variant.color || "",
    ram: variant.ram || "",
    storage: variant.storage || "",
    region: variant.region || "",
    variantName: variant.variantName || "",
    _id: variant._id,
  };
}

function resolveVariant(variants, picks) {
  let candidates = variants;

  const steps = [];
  const missing = [];

  const addStep = (field, label) => {
    const options = [
      ...new Set(
        candidates.map((v) => v[field]).filter(Boolean)
      ),
    ];

    if (!options.length) return;

    const value = options.includes(picks[field])
      ? picks[field]
      : "";

    steps.push({
      field,
      label,
      options,
      value,
      disabled: missing.length > 0,
    });

    if (value) {
      candidates = candidates.filter(
        (v) => v[field] === value
      );
    } else {
      missing.push(label);
    }
  };

  VARIANT_FIELDS.forEach(([field, label]) => {
    addStep(field, label);
  });

  EXTRA_FIELDS.forEach(([field, label]) => {
    if (!missing.length && candidates.length > 1) {
      addStep(field, label);
    }
  });

  if (!missing.length && candidates.length > 1) {
    const value = candidates.some(
      (v) => v._id === picks._id
    )
      ? picks._id
      : "";

    steps.push({
      field: "_id",
      label: "Option",
      options: candidates.map((v) => v._id),
      names: Object.fromEntries(
        candidates.map((v, i) => [
          v._id,
          v.sku || `Option ${i + 1}`,
        ])
      ),
      value,
      disabled: false,
    });

    if (value) {
      candidates = candidates.filter(
        (v) => v._id === value
      );
    } else {
      missing.push("Option");
    }
  }

  return {
    steps,
    missing,
    variant:
      !missing.length && candidates.length === 1
        ? candidates[0]
        : null,
  };
}

// ==========================================
// VARIANT SELECTOR
// ==========================================

function VariantSelector({
  steps = [],
  missing = [],
  variant,
  onPick,
}) {
  return (
    <div className="mt-3 space-y-2">
      {steps.map((step, index) => (
        <label key={step.field} className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700">
            Select {step.label}
          </span>

          <select
            value={step.value}
            disabled={step.disabled}
            onChange={(e) =>
              onPick(steps, index, e.target.value)
            }
            className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs disabled:bg-gray-100"
          >
            <option value="">
              {step.disabled
                ? `Select ${steps[index - 1]?.label} First`
                : `Select ${step.label}`}
            </option>

            {step.options.map((option) => (
              <option key={option} value={option}>
                {step.names?.[option] || option}
              </option>
            ))}
          </select>
        </label>
      ))}

      {steps.some((step) => step.value) && (
        <p className="rounded-md bg-[#fffaea] px-2 py-1.5 text-[11px] text-[#a87838]">
          <b>Selected:</b>{" "}
          {steps
            .filter((step) => step.value)
            .map(
              (step) =>
                `${step.label}: ${
                  step.names?.[step.value] || step.value
                }`
            )
            .join(" • ")}
        </p>
      )}

      {variant?.sku && (
        <p className="text-[10px] text-gray-400">
          SKU: {variant.sku}
        </p>
      )}

      {missing.length > 0 ? (
        <p className="rounded-md bg-gray-50 px-2 py-1.5 text-[11px] text-gray-500">
          Please select {missing.join(", ")}
        </p>
      ) : !variant ? (
        <p className="rounded-md bg-red-50 px-2 py-1.5 text-[11px] text-red-600">
          এই combination-এর variant available নেই।
        </p>
      ) : variant.stock === 0 ? (
        <p className="rounded-md bg-red-50 px-2 py-1.5 text-[11px] text-red-600">
          এই variant-এর stock শেষ।
        </p>
      ) : (
        <p className="rounded-md bg-green-50 px-2 py-1.5 text-[11px] text-green-700">
          ✓ Variant Available

          {variant.stock != null && (
            <span className="ml-2">
              Stock: {variant.stock}
            </span>
          )}
        </p>
      )}
    </div>
  );
}

// ==========================================
// CHECKOUT PAGE
// ==========================================

export default function CheckoutPage() {
  const router = useRouter();

  // Zustand
  const cart = useStore((s) => s.cart);
  const increaseQuantity = useStore((s) => s.increaseQuantity);
  const decreaseQuantity = useStore((s) => s.decreaseQuantity);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const changeVariant = useStore((s) => s.changeVariant);
  const clearCart = useStore((s) => s.clearCart);

  // ========================================
  // STATES
  // ========================================

  const [mounted, setMounted] = useState(false);

  const [deliveryMethod, setDeliveryMethod] =
    useState("courier_service");

  const [addresses, setAddresses] = useState([]);
  const [addressTab, setAddressTab] = useState("new");
  const [addressId, setAddressId] = useState("");

  const [drafts, setDrafts] = useState({});
  const [saveAddress, setSaveAddress] = useState(true);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    fullAddress: "",
    district: "",
    area: "",
  });

  const [services, setServices] = useState([]);
  const [serviceCode, setServiceCode] = useState("");

  const [stores, setStores] = useState([]);
  const [storeId, setStoreId] = useState("");

  const [note, setNote] = useState("");
  const [agreed, setAgreed] = useState(true);

  // PAYMENT STATES
  const [paymentMethod, setPaymentMethod] =
    useState("cash_on_delivery");

  const [paymentGateway, setPaymentGateway] =
    useState("sslcommerz");

  const [partialAmount, setPartialAmount] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const checkoutKey = useRef("");

  // ========================================
  // COUPON STATES
  // ========================================

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [couponMessage, setCouponMessage] = useState("");

  const couponRequestRef = useRef(0);

  // ========================================
  // GIFT VOUCHER STATES
  // ========================================

  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherError, setVoucherError] = useState("");
  const [urlVoucher, setUrlVoucher] = useState("");

  // ========================================
  // URL COUPON
  // ========================================

  const [urlCoupon, setUrlCoupon] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setUrlCoupon(
      (params.get("coupon") || "").trim().toUpperCase()
    );
    setUrlVoucher(
      (params.get("voucher") || "").trim().toUpperCase()
    );
  }, []);

  // ========================================
  // CART ITEMS
  // ========================================

  const items = cart.map(toLine).map((item) => {
    if (!item.variants.length) {
      return {
        ...item,
        ready: true,
      };
    }

    const draft = drafts[item.key];

    const choice = resolveVariant(
      item.variants,
      draft ?? picksFrom(item.selected)
    );

    return {
      ...item,
      choice,
      ready:
        !draft &&
        Boolean(item.selected) &&
        item.stock !== 0,
    };
  });

  // ========================================
  // VARIANT SELECTION
  // ========================================

  const pickVariant = (item, steps, index, value) => {
    const picks = Object.fromEntries(
      steps.slice(0, index).map((s) => [
        s.field,
        s.value,
      ])
    );

    picks[steps[index].field] = value;

    const { variant } = resolveVariant(
      item.variants,
      picks
    );

    const applied = variant
      ? changeVariant(item.key, variant._id)
      : false;

    setDrafts((previous) => {
      const next = { ...previous };

      if (applied) {
        delete next[item.key];
      } else {
        next[item.key] = picks;
      }

      return next;
    });
  };

  // ========================================
  // ADDRESS DATA
  // ========================================

  const selected = addresses.find(
    (a) => a._id === addressId
  );

  const address =
    addressTab === "existing" && selected
      ? { ...selected, email: form.email }
      : form;

  const district = address.district;

  const service = services.find(
    (s) => s.code === serviceCode
  );

  // ========================================
  // TOTAL CALCULATION
  // ========================================

  const subTotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const discount = Math.min(
    Math.max(0, Number(couponDiscount) || 0),
    subTotal
  );

  const deliveryCharge =
    deliveryMethod === "courier_service"
      ? Number(service?.charge || 0)
      : 0;

  // আগে coupon, তারপর voucher। Voucher শুধু product-এর দাম থেকে কাটে
  // (Cart page-এর হিসাবের মতো), delivery fee থেকে নয়।
  const voucherDiscount = appliedVoucher
    ? Math.min(appliedVoucher.balance, subTotal - discount)
    : 0;

  const total = Math.max(
    0,
    subTotal - discount - voucherDiscount + deliveryCharge
  );

  const payableNow =
    paymentMethod === "cash_on_delivery"
      ? 0
      : paymentMethod === "online_payment"
        ? total
        : Number(partialAmount || 0);

  const dueAmount = Math.max(0, total - payableNow);

  // ========================================
  // COUPON APPLY
  // ========================================

  async function applyCoupon(code = couponCode) {
    const normalizedCode = String(code || "")
      .trim()
      .toUpperCase();

    if (!normalizedCode) {
      setCouponError("Please enter a coupon code.");
      return;
    }

    if (subTotal <= 0) {
      setCouponError("Your cart is empty.");
      return;
    }

    const requestId = ++couponRequestRef.current;

    setCouponLoading(true);
    setCouponError("");
    setCouponMessage("");

    // Remove old discount while validating new code.
    setAppliedCoupon(null);
    setCouponDiscount(0);

    try {
      const response = await api(`${COUPONS}/apply`, {
        method: "POST",
        body: JSON.stringify({
          code: normalizedCode,
          subtotal: subTotal,
        }),
      });

      // Ignore older requests.
      if (requestId !== couponRequestRef.current) {
        return;
      }

      const result = response.data || {};

      const discountValue = Number(result.discount);

      if (
        !Number.isFinite(discountValue) ||
        discountValue < 0
      ) {
        throw new Error(
          "Invalid coupon response from server."
        );
      }

      const safeDiscount = Math.min(
        Math.round(discountValue),
        subTotal
      );

      setAppliedCoupon({
        couponId: result.couponId || null,
        code: result.code || normalizedCode,
        subtotal: subTotal,
      });

      setCouponCode(result.code || normalizedCode);
      setCouponDiscount(safeDiscount);

      setCouponMessage(
        response.message || "Coupon applied successfully."
      );
    } catch (err) {
      if (requestId !== couponRequestRef.current) {
        return;
      }

      setAppliedCoupon(null);
      setCouponDiscount(0);
      setCouponError(
        err.message || "Unable to apply coupon."
      );
    } finally {
      if (requestId === couponRequestRef.current) {
        setCouponLoading(false);
      }
    }
  }

  // ========================================
  // REMOVE COUPON
  // ========================================

  function removeCoupon() {
    couponRequestRef.current += 1;

    setAppliedCoupon(null);
    setCouponDiscount(0);
    setCouponCode("");
    setCouponError("");
    setCouponMessage("");
    setCouponLoading(false);

    setUrlCoupon("");
  }

  // ========================================
  // AUTO APPLY URL COUPON
  // ========================================

  useEffect(() => {
    if (!mounted || !urlCoupon || subTotal <= 0) return;

    setCouponCode(urlCoupon);
    applyCoupon(urlCoupon);
    setUrlCoupon("");
  }, [mounted, urlCoupon, subTotal]);

  // Cart-এর দাম বদলালে coupon আবার যাচাই হবে
  useEffect(() => {
    if (!appliedCoupon || appliedCoupon.subtotal === subTotal) return;

    if (subTotal <= 0) {
      removeCoupon();
      return;
    }

    applyCoupon(appliedCoupon.code);
  }, [appliedCoupon, subTotal]);

  // ========================================
  // GIFT VOUCHER APPLY / REMOVE
  // ========================================

  async function applyVoucher(code = voucherCode) {
    const normalizedCode = String(code || "").trim().toUpperCase();

    if (!normalizedCode) {
      setVoucherError("Please enter a gift voucher code.");
      return;
    }

    setVoucherLoading(true);
    setVoucherError("");
    setAppliedVoucher(null);

    try {
      const response = await api(`${VOUCHERS}/apply`, {
        method: "POST",
        body: JSON.stringify({ code: normalizedCode }),
      });

      const result = response.data || {};
      const balance = Number(result.balance);

      if (response.success === false || !(balance > 0)) {
        throw new Error(
          response.message || "This voucher has no balance."
        );
      }

      setAppliedVoucher({
        voucherId: result.voucherId || null,
        code: result.code || normalizedCode,
        balance,
      });
      setVoucherCode(result.code || normalizedCode);
    } catch (err) {
      setVoucherError(err.message || "Unable to apply voucher.");
    } finally {
      setVoucherLoading(false);
    }
  }

  function removeVoucher() {
    setAppliedVoucher(null);
    setVoucherCode("");
    setVoucherError("");
  }

  useEffect(() => {
    if (!mounted || !urlVoucher) return;

    setVoucherCode(urlVoucher);
    applyVoucher(urlVoucher);
    setUrlVoucher("");
  }, [mounted, urlVoucher]);

  // Total 0 হলে online payment-এর কিছু নেই
  useEffect(() => {
    if (subTotal > 0 && total === 0) {
      setPaymentMethod("cash_on_delivery");
    }
  }, [subTotal, total, paymentMethod]);

  // ========================================
  // SESSION & ADDRESS INITIALIZATION
  // ========================================

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const data = await api(`${AUTH}/getaddresses`);

        if (!active) return;

        const list = data.addresses || data.data || [];

        setAddresses(list);

        const preferred =
          list.find((a) => a.isDefault) || list[0];

        if (preferred) {
          setAddressId(preferred._id);
          setAddressTab("existing");
        }
      } catch (err) {
        if (!active) return;

        if (err.status === 401) {
          router.replace(
            `/auth/login?redirect=${encodeURIComponent(
              `/Cart/checkout${window.location.search}`
            )}`
          );

          return;
        }
      } finally {
        if (active) setMounted(true);
      }
    }

    initialize();

    return () => {
      active = false;
    };
  }, [router]);

  // ========================================
  // DELIVERY CONFIGURATION
  // ========================================

  useEffect(() => {
    let active = true;

    setServices([]);
    setServiceCode("");

    api(
      `${ORDERS}/checkout-config?district=${encodeURIComponent(
        district || ""
      )}`
    )
      .then((data) => {
        if (!active) return;

        setServices(data.services || []);
        setServiceCode(data.services?.[0]?.code || "");
        setStores(data.stores || []);

        const advance =
          data.partialAmount ??
          data.partialPaymentAmount ??
          data.partialPayment?.amount ??
          0;

        setPartialAmount(Number(advance) || 0);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, [district]);

  // ========================================
  // FORM HANDLER
  // ========================================

  const setField = (key) => (e) => {
    const value = e.target.value;

    setForm((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "district" ? { area: "" } : {}),
    }));
  };

  // ========================================
  // PAYMENT METHOD HANDLER
  // ========================================

  const handlePaymentMethod = (method) => {
    setPaymentMethod(method);
    setError("");

    if (method === "cash_on_delivery") {
      setPaymentGateway("");
    } else if (!paymentGateway) {
      setPaymentGateway("sslcommerz");
    }
  };

  // ========================================
  // ORDER SUBMISSION
  // ========================================

  async function submit() {
    setError("");

    const contact =
      deliveryMethod === "shop_pickup"
        ? form
        : address;

    const fail = (message) => setError(message);

    if (!items.length) {
      return fail("Your cart is empty");
    }

    if (couponLoading) {
      return fail("Please wait while coupon is being verified.");
    }

    if (voucherLoading) {
      return fail("Please wait while voucher is being verified.");
    }

    const unselected = items.find(
      (item) => !item.ready
    );

    if (unselected) {
      return fail(
        `Select an available variant for ${unselected.name}`
      );
    }

    const short = items.find(
      (item) =>
        item.stock != null &&
        item.quantity > item.stock
    );

    if (short) {
      return fail(
        `${short.name}: only ${short.stock} in stock`
      );
    }

    if (!contact.fullName?.trim()) {
      return fail("Enter your full name");
    }

    if (
      !/^01[3-9]\d{8}$/.test(
        contact.phone?.trim() || ""
      )
    ) {
      return fail("Enter a valid mobile number");
    }

    if (deliveryMethod === "courier_service") {
      if (
        !address.fullAddress?.trim() ||
        !address.district ||
        !address.area
      ) {
        return fail("Complete your delivery address");
      }

      if (!service) {
        return fail("Select a delivery service");
      }
    } else if (!storeId) {
      return fail("Select a pickup store");
    }

    if (paymentMethod !== "cash_on_delivery") {
      if (!paymentGateway) {
        return fail("Select a payment gateway");
      }
    }

    if (
      paymentMethod === "partial_payment" &&
      (
        !partialAmount ||
        partialAmount <= 0 ||
        partialAmount >= total
      )
    ) {
      return fail(
        "Partial payment amount is not configured correctly. Please contact support."
      );
    }

    if (!agreed) {
      return fail("Please accept the policies");
    }

    setSubmitting(true);

    if (!checkoutKey.current) {
      checkoutKey.current =
        typeof crypto !== "undefined" &&
        crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;
    }

    try {
      const payload = {
        checkoutKey: checkoutKey.current,

        deliveryMethod,

        customerName: contact.fullName.trim(),
        phone: contact.phone.trim(),
        email: form.email.trim(),

        fullAddress: address.fullAddress || "",
        deliveryAddress: address.fullAddress || "",

        division:
          divisionOf(address.district) ||
          address.division ||
          "",

        district: address.district || "",

        area: address.area || "",
        selectArea: address.area || "",

        deliveryServiceCode:
          deliveryMethod === "courier_service"
            ? serviceCode
            : "",

        pickupStoreId:
          deliveryMethod === "shop_pickup"
            ? storeId
            : "",

        note,

        termsAgreed: agreed,

        // Frontend display total.
        // Backend must recalculate this from DB prices.
        expectedTotal: total,

        // Coupon information.
        couponCode: appliedCoupon?.code || "",
        couponId: appliedCoupon?.couponId || null,

        // Gift voucher. Backend-কে আবার যাচাই করে balance কাটতে হবে।
        voucherCode: appliedVoucher?.code || "",
        voucherId: appliedVoucher?.voucherId || null,

        // Item information.
        items: items.map((item) => ({
          ...item.order,
          quantity: item.quantity,
        })),

        // PAYMENT INFORMATION
        paymentMethod,

        paymentGateway:
          paymentMethod === "cash_on_delivery"
            ? ""
            : paymentGateway,

        paymentAmount: payableNow,
      };

      const data = await api(ORDERS, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      // Save new address after order creation.
      if (
        deliveryMethod === "courier_service" &&
        addressTab === "new" &&
        saveAddress
      ) {
        const { email, ...rest } = form;

        await api(`${AUTH}/add-address`, {
          method: "POST",
          body: JSON.stringify({
            ...rest,
            division: divisionOf(form.district),
          }),
        }).catch(() => {});
      }

      // Gateway redirect
      const gatewayUrl =
        data.gatewayUrl ||
        data.data?.gatewayUrl ||
        data.url ||
        data.data?.url;

      if (paymentMethod !== "cash_on_delivery") {
        if (!gatewayUrl) {
          throw new Error(
            "Payment gateway URL was not returned by the server."
          );
        }

        // Keep cart until payment is confirmed.
        window.location.assign(gatewayUrl);
        return;
      }

      // COD order.
      clearCart?.();

      const orderId =
        data.orderId ||
        data.data?.orderId ||
        "";

      router.push(
        `/order-status?status=placed&orderId=${encodeURIComponent(
          orderId
        )}`
      );
    } catch (err) {
      if (err.status === 401) {
        router.push(
          `/auth/login?redirect=${encodeURIComponent(
              `/Cart/checkout${window.location.search}`
            )}`
        );

        return;
      }

      setError(err.message);
      setSubmitting(false);
    }
  }

  // ========================================
  // LOADING
  // ========================================

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#fffcf7]" />
    );
  }

  // ========================================
  // EMPTY CART
  // ========================================

  if (!items.length) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#fffcf7]">
        <h1 className="text-2xl font-bold">
          Your cart is empty
        </h1>

        <Link
          href="/"
          className="rounded-xl bg-[#d4a878] px-6 py-3 text-sm font-semibold text-white"
        >
          Continue Shopping
        </Link>
      </main>
    );
  }

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <main className="min-h-screen bg-[#fffcf7] px-4 py-8">
      <div className="mx-auto max-w-6xl">

        {/* BREADCRUMB */}

        <nav className="mb-6 text-xs text-gray-400">
          <Link href="/">Home</Link>
          {" "}›{" "}
          <Link href="/Cart">Cart</Link>
          {" "}›{" "}
          <span className="text-gray-900">
            Checkout
          </span>
        </nav>

        <h1 className="mb-6 text-2xl font-bold">
          Checkout
        </h1>

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">

          {/* LEFT SIDE */}

          <div className="space-y-5">

            {/* STEP 1 - DELIVERY METHOD */}

            <Card step={1} title="Delivery Method">
              <div className="grid gap-3 sm:grid-cols-2">

                <Option
                  name="method"
                  title="🏠 Home Delivery"
                  subtitle="Delivered to your doorstep"
                  checked={
                    deliveryMethod === "courier_service"
                  }
                  onChange={() =>
                    setDeliveryMethod("courier_service")
                  }
                />

                <Option
                  name="method"
                  title="🏪 Store Pickup"
                  subtitle="Pick up from our store"
                  checked={
                    deliveryMethod === "shop_pickup"
                  }
                  onChange={() =>
                    setDeliveryMethod("shop_pickup")
                  }
                />

              </div>
            </Card>

            {/* STEP 2 - ADDRESS */}

            <Card
              step={2}
              title={
                deliveryMethod === "shop_pickup"
                  ? "Your Information"
                  : "Delivery Address"
              }
            >
              {deliveryMethod === "courier_service" && (
                <div className="mb-4 flex flex-wrap gap-2">
                  {[
                    [
                      "existing",
                      `Existing Address (${addresses.length})`,
                    ],
                    ["new", "New Address"],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAddressTab(id)}
                      className={`rounded-lg px-4 py-2 text-xs font-semibold ${
                        addressTab === id
                          ? "bg-[#d4a878] text-white"
                          : "bg-gray-50 text-gray-500"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {deliveryMethod === "courier_service" &&
              addressTab === "existing" ? (
                <div className="space-y-3">
                  {!addresses.length && (
                    <p className="text-sm text-gray-400">
                      No saved address yet.
                    </p>
                  )}

                  {addresses.map((a) => (
                    <Option
                      key={a._id}
                      name="address"
                      checked={addressId === a._id}
                      onChange={() => setAddressId(a._id)}
                      title={`${a.fullName} · ${a.phone}`}
                      subtitle={`${a.fullAddress}, ${a.area}, ${a.district}`}
                    />
                  ))}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">

                  <div className="sm:col-span-2">
                    <Field label="Full Name" required>
                      <input
                        className={inputClass}
                        placeholder="Full Name"
                        value={form.fullName}
                        onChange={setField("fullName")}
                      />
                    </Field>
                  </div>

                  <div className="sm:col-span-2">
                    <Field label="Mobile" required>
                      <input
                        className={inputClass}
                        type="tel"
                        maxLength={11}
                        placeholder="01700000000"
                        value={form.phone}
                        onChange={setField("phone")}
                      />
                    </Field>
                  </div>

                  <div className="sm:col-span-2">
                    <Field label="Email (optional)">
                      <input
                        className={inputClass}
                        type="email"
                        placeholder="email@example.com"
                        value={form.email}
                        onChange={setField("email")}
                      />
                    </Field>
                  </div>

                  {deliveryMethod === "courier_service" && (
                    <>
                      <div className="sm:col-span-2">
                        <Field label="Full Address" required>
                          <textarea
                            className={inputClass}
                            rows={2}
                            placeholder="House, Road, Area"
                            value={form.fullAddress}
                            onChange={setField("fullAddress")}
                          />
                        </Field>
                      </div>

                      <Field label="District" required>
                        <select
                          className={inputClass}
                          value={form.district}
                          onChange={setField("district")}
                        >
                          <option value="">
                            Select District
                          </option>

                          {DISTRICTS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </Field>

                      <Field
                        label="Police Station / Area"
                        required
                      >
                        <select
                          className={inputClass}
                          value={form.area}
                          onChange={setField("area")}
                          disabled={!form.district}
                        >
                          <option value="">
                            Select Area
                          </option>

                          {areasOf(form.district).map((a) => (
                            <option key={a} value={a}>
                              {a}
                            </option>
                          ))}
                        </select>
                      </Field>

                      <label className="flex items-center gap-2 text-xs text-gray-500 sm:col-span-2">
                        <input
                          type="checkbox"
                          checked={saveAddress}
                          onChange={(e) =>
                            setSaveAddress(e.target.checked)
                          }
                        />

                        Save this address
                      </label>
                    </>
                  )}
                </div>
              )}
            </Card>

            {/* STEP 3 - DELIVERY SERVICE / STORE */}

            <Card
              step={3}
              title={
                deliveryMethod === "shop_pickup"
                  ? "Pickup Store"
                  : "Delivery Service"
              }
            >
              <div className="space-y-3">

                {deliveryMethod === "shop_pickup" ? (
                  stores.map((s) => (
                    <Option
                      key={s.storeId}
                      name="store"
                      title={s.name}
                      subtitle={s.address}
                      checked={storeId === s.storeId}
                      onChange={() => setStoreId(s.storeId)}
                    />
                  ))
                ) : !district || !address.area ? (
                  <p className="rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-400">
                    Select your district and area to see delivery options.
                  </p>
                ) : (
                  services.map((s) => (
                    <Option
                      key={s.code}
                      name="service"
                      title={s.name}
                      subtitle={taka(s.charge)}
                      checked={serviceCode === s.code}
                      onChange={() => setServiceCode(s.code)}
                    />
                  ))
                )}

              </div>
            </Card>

            {/* STEP 4 - PAYMENT METHOD */}

            <Card step={4} title="Payment Method">

              <div className="space-y-3">
                {PAYMENT_METHODS.map((method) => (
                  <Option
                    key={method.value}
                    name="paymentMethod"
                    title={method.title}
                    subtitle={method.description}
                    checked={
                      paymentMethod === method.value
                    }
                    onChange={() =>
                      handlePaymentMethod(method.value)
                    }
                  />
                ))}
              </div>

              {/* GATEWAY OPTIONS */}

              {paymentMethod !== "cash_on_delivery" && (
                <div className="mt-5 rounded-2xl border border-[#eadcc9] bg-[#fffdf8] p-4">

                  <h3 className="mb-3 text-sm font-bold">
                    Select Payment Gateway
                  </h3>

                  <div className="space-y-3">
                    {PAYMENT_GATEWAYS.map((gateway) => (
                      <Option
                        key={gateway.value}
                        name="paymentGateway"
                        title={gateway.title}
                        subtitle={gateway.description}
                        checked={
                          paymentGateway === gateway.value
                        }
                        onChange={() =>
                          setPaymentGateway(gateway.value)
                        }
                      />
                    ))}
                  </div>

                  <div className="mt-4 rounded-xl bg-white p-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">
                        Order Total
                      </span>

                      <b>{taka(total)}</b>
                    </div>

                    <div className="mt-2 flex justify-between">
                      <span className="text-gray-500">
                        Pay Now
                      </span>

                      <b className="text-[#a87838]">
                        {taka(payableNow)}
                      </b>
                    </div>

                    {paymentMethod === "partial_payment" && (
                      <div className="mt-2 flex justify-between border-t pt-2">
                        <span className="text-gray-500">
                          Remaining Due
                        </span>

                        <b>{taka(dueAmount)}</b>
                      </div>
                    )}
                  </div>

                  {paymentMethod === "partial_payment" && (
                    <p className="mt-3 text-xs leading-5 text-gray-500">
                      Advance amount is calculated from the
                      payment configuration on the server.
                      Remaining amount will be due later.
                    </p>
                  )}
                </div>
              )}

              {paymentMethod === "cash_on_delivery" && (
                <p className="mt-3 rounded-xl bg-gray-50 p-3 text-xs text-gray-500">
                  You will pay {taka(total)} when you receive
                  your order.
                </p>
              )}

            </Card>

            {/* STEP 5 - REMARKS */}

            <Card step={5} title="Order Instructions">
              <Field label="Remarks / Delivery Instructions (Optional)">
                <input
                  className={inputClass}
                  placeholder="e.g. Call before delivery"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </Field>
            </Card>

          </div>

          {/* RIGHT SIDE - ORDER SUMMARY */}

          <aside className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100 lg:sticky lg:top-6">

            <h2 className="mb-4 text-lg font-bold">
              Order ({items.length})
            </h2>

            <ul className="space-y-3">

              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex gap-3 rounded-2xl bg-gray-50 p-3"
                >
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-14 rounded-xl bg-white object-contain"
                    />
                  )}

                  <div className="min-w-0 flex-1">

                    <p className="line-clamp-2 text-xs">
                      {item.name}
                    </p>

                    {item.variants.length > 0 ? (
                      <VariantSelector
                        {...item.choice}
                        onPick={(steps, index, value) =>
                          pickVariant(item, steps, index, value)
                        }
                      />
                    ) : item.details.length > 0 ? (
                      <p className="mt-1 text-[11px] text-gray-400">
                        {item.details.join(" · ")}
                      </p>
                    ) : null}

                    <div className="mt-2 flex items-center justify-between">

                      <span className="flex items-center gap-3 rounded-md border bg-white px-2 text-xs">

                        <button
                          type="button"
                          aria-label="Decrease"
                          disabled={item.quantity <= 1}
                          onClick={() =>
                            decreaseQuantity(item.key)
                          }
                        >
                          −
                        </button>

                        {item.quantity}

                        <button
                          type="button"
                          aria-label="Increase"
                          disabled={
                            !item.ready ||
                            (
                              item.stock != null &&
                              item.quantity >= item.stock
                            )
                          }
                          onClick={() =>
                            increaseQuantity(item.key)
                          }
                        >
                          +
                        </button>

                      </span>

                      <span className="text-xs font-semibold">
                        {taka(item.price * item.quantity)}
                      </span>

                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        removeFromCart(item.key)
                      }
                      className="mt-1 text-[11px] text-red-500"
                    >
                      Remove
                    </button>

                  </div>
                </li>
              ))}

            </ul>

            {/* COUPON SECTION */}

            <div className="mt-5 border-y border-dashed border-gray-200 py-4">

              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
                <span>🎟️</span>
                Apply Coupon
              </h3>

              {appliedCoupon ? (
                <div className="rounded-xl border border-green-200 bg-green-50 p-3">

                  <div className="flex items-center justify-between gap-2">

                    <div className="flex min-w-0 items-center gap-2">

                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
                        ✓
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-green-800">
                          {appliedCoupon.code}
                        </p>

                        <p className="text-[11px] text-green-600">
                          Coupon applied successfully
                        </p>
                      </div>

                    </div>

                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="shrink-0 text-xs font-semibold text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>

                  </div>

                  <div className="mt-3 flex justify-between border-t border-green-200 pt-2 text-xs text-green-700">
                    <span>You saved</span>
                    <b>{taka(discount)}</b>
                  </div>

                </div>
              ) : (
                <div className="flex gap-2">

                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => {
                      setCouponCode(
                        e.target.value.toUpperCase()
                      );

                      setCouponError("");
                      setCouponMessage("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        applyCoupon();
                      }
                    }}
                    placeholder="Enter coupon code"
                    disabled={couponLoading}
                    className="min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-xs uppercase outline-none focus:border-[#d4a878] disabled:bg-gray-50"
                  />

                  <button
                    type="button"
                    disabled={couponLoading || !couponCode.trim()}
                    onClick={() => applyCoupon()}
                    className="rounded-xl bg-[#d4a878] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#bd925d] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {couponLoading ? "Checking..." : "Apply"}
                  </button>

                </div>
              )}

              {couponLoading && (
                <p className="mt-2 text-[11px] text-gray-400">
                  Verifying coupon...
                </p>
              )}

              {couponError && (
                <p
                  role="alert"
                  className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-600"
                >
                  {couponError}
                </p>
              )}

              {couponMessage && appliedCoupon && (
                <p className="mt-2 text-xs text-green-600">
                  {couponMessage}
                </p>
              )}

            </div>

            {/* GIFT VOUCHER SECTION */}

            <div className="border-b border-dashed border-gray-200 py-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
                <span>🎁</span>
                Gift Voucher
              </h3>

              {appliedVoucher ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-green-200 bg-green-50 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-green-800">
                      {appliedVoucher.code}
                    </p>
                    <p className="text-[11px] text-green-600">
                      Balance: {taka(appliedVoucher.balance)} · Used:{" "}
                      {taka(voucherDiscount)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={removeVoucher}
                    className="shrink-0 text-xs font-semibold text-red-500 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => {
                      setVoucherCode(e.target.value.toUpperCase());
                      setVoucherError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        applyVoucher();
                      }
                    }}
                    placeholder="Enter gift voucher"
                    disabled={voucherLoading}
                    className="min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-xs uppercase outline-none focus:border-[#d4a878] disabled:bg-gray-50"
                  />

                  <button
                    type="button"
                    disabled={voucherLoading || !voucherCode.trim()}
                    onClick={() => applyVoucher()}
                    className="rounded-xl bg-[#d4a878] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#bd925d] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {voucherLoading ? "Checking..." : "Apply"}
                  </button>
                </div>
              )}

              {voucherError && (
                <p
                  role="alert"
                  className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-600"
                >
                  {voucherError}
                </p>
              )}
            </div>

            {/* PRICE SUMMARY */}

            <div className="mt-4 space-y-2 border-t pt-4 text-sm text-gray-500">

              <p className="flex justify-between">
                <span>Subtotal</span>
                <span>{taka(subTotal)}</span>
              </p>

              {discount > 0 && (
                <p className="flex justify-between text-green-600">
                  <span>Coupon Discount</span>
                  <span>-{taka(discount)}</span>
                </p>
              )}

              {voucherDiscount > 0 && (
                <p className="flex justify-between text-green-600">
                  <span>Gift Voucher</span>
                  <span>-{taka(voucherDiscount)}</span>
                </p>
              )}

              <p className="flex justify-between">
                <span>Delivery Fee</span>
                <span>{taka(deliveryCharge)}</span>
              </p>

              <p className="flex justify-between border-t border-dashed pt-3 text-base font-bold text-gray-900">
                <span>Total</span>
                <span>{taka(total)}</span>
              </p>

              <p className="flex justify-between text-xs">
                <span>Payment Method</span>

                <span className="font-semibold text-gray-800">
                  {PAYMENT_METHODS.find(
                    (m) => m.value === paymentMethod
                  )?.title}
                </span>
              </p>

              {paymentMethod !== "cash_on_delivery" && (
                <>
                  <p className="flex justify-between text-xs">
                    <span>Pay Now</span>

                    <b className="text-[#a87838]">
                      {taka(payableNow)}
                    </b>
                  </p>

                  {paymentMethod === "partial_payment" && (
                    <p className="flex justify-between text-xs">
                      <span>Remaining Due</span>
                      <b>{taka(dueAmount)}</b>
                    </p>
                  )}
                </>
              )}

            </div>

            {/* TERMS */}

            <label className="mt-4 flex gap-2 text-xs text-gray-500">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) =>
                  setAgreed(e.target.checked)
                }
              />

              <span>
                I accept the{" "}
                <Link
                  className="text-[#d4a878]"
                  href="/terms"
                >
                  Terms & Conditions
                </Link>
                ,{" "}
                <Link
                  className="text-[#d4a878]"
                  href="/delivery-policy"
                >
                  Delivery
                </Link>
                ,{" "}
                <Link
                  className="text-[#d4a878]"
                  href="/refund-policy"
                >
                  Refund
                </Link>
                {" "}&{" "}
                <Link
                  className="text-[#d4a878]"
                  href="/cancellation-policy"
                >
                  Cancellation
                </Link>
                {" "}policies.
              </span>
            </label>

            {/* ERROR */}

            {error && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-600"
              >
                {error}
              </p>
            )}

            {/* SUBMIT */}

            <button
              type="button"
              onClick={submit}
              disabled={
                submitting ||
                !items.length ||
                couponLoading ||
                voucherLoading
              }
              className="mt-4 w-full rounded-xl border border-[#d4a878] bg-[#fffaea] py-3 text-xs font-bold tracking-wider text-[#a87838] disabled:opacity-50"
            >
              {submitting
                ? "PLEASE WAIT..."
                : paymentMethod === "cash_on_delivery"
                  ? `PLACE ORDER — ${taka(total)}`
                  : `PAY ${taka(payableNow)} & CONTINUE`}
            </button>

            <p className="mt-4 text-center text-xs text-gray-400">
              🔒 Secure Session-Based Checkout
            </p>

          </aside>
        </div>
      </div>
    </main>
  );
}