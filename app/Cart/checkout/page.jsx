/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useStore from "../../../Data/store.js";
import { DISTRICTS, divisionOf, areasOf } from "../locations.js";

// NEXT_PUBLIC_API_URL-এর শেষে আগেই /api আছে
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const AUTH = `${API}/auth`; //⚠️ AuthRouter যে prefix-এ mount করা আছে
const ORDERS = `${API}/orders`;

// ⚠️ token header ব্যবহার করলে এখানে Authorization যোগ করুন
async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "include",
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || "Something went wrong");
    error.status = response.status;
    throw error;
  }
  return data;
}

// store.js-এর cart item থেকে checkout-এর জন্য দরকারি তথ্য
function toLine(item) {
  const variant = item.selectedVariant;
  const color = item.selectedColor || "";
  const ram = item.selectedRam || variant?.ram || "";
  const storage = item.selectedStorage || variant?.storage || "";
  const variantName = item.selectedVariantName || variant?.variantName || "";
  const region = variant?.region || "";

  return {
    key: item.key,
    name: item.name,
    image: item.image,
    price: Number(item.discountPrice) || Number(item.price) || 0, // বিক্রয় মূল্য
    oldPrice: Number(item.price) || 0,
    quantity: Number(item.quantity) || 1,
    stock: item.stock,
    variants: item.variants || [],
    selected: variant || null,
    details: [
      color && `Color: ${color}`,
      ram && `RAM: ${ram}`,
      storage && `Storage: ${storage}`,
      variantName,
      region,
    ].filter(Boolean),
    // server-এ যা যাবে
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

const taka = (amount) => `৳${amount.toLocaleString("en-IN")}`;
const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#d4a878] disabled:bg-gray-50";

function Card({ step, title, children }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
      <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-gray-900">
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d4a878] text-xs text-[#b98a55]">
          {step}
        </span>
        {title} <span className="-ml-2 text-red-500">*</span>
      </h2>
      {children}
    </section>
  );
}

function Option({ name, checked, onChange, title, subtitle }) {
  return (
    <label
      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
        checked ? "border-[#d4a878] bg-[#fffdf8]" : "border-gray-200"
      }`}
    >
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        {subtitle && <span className="block text-xs text-gray-400">{subtitle}</span>}
      </span>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="accent-[#d4a878]" />
    </label>
  );
}

function Field({ label, required, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-gray-600">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

const VARIANT_FIELDS = [
  ["color", "Color"],
  ["ram", "RAM"],
  ["storage", "Storage"],
];
// Color/RAM/Storage দিয়ে আলাদা করা না গেলে তবেই এগুলো লাগে
const EXTRA_FIELDS = [
  ["region", "Region"],
  ["variantName", "Variant"],
];

const picksFrom = (variant) =>
  variant
    ? Object.fromEntries(
        [...VARIANT_FIELDS, ...EXTRA_FIELDS].map(([key]) => [key, variant[key] || ""]).concat([["_id", variant._id]])
      )
    : {};

// বাছাই অনুযায়ী ধাপে ধাপে ড্রপডাউন ও মিলে যাওয়া ভেরিয়েন্ট বের করা
function resolveVariant(variants, picks) {
  let candidates = variants;
  const steps = [];
  const missing = [];

  const addStep = (field, label) => {
    const options = [...new Set(candidates.map((v) => v[field]).filter(Boolean))];
    if (!options.length) return;
    const value = options.includes(picks[field]) ? picks[field] : "";
    steps.push({ field, label, options, value, disabled: missing.length > 0 });
    if (value) candidates = candidates.filter((v) => v[field] === value);
    else missing.push(label);
  };

  VARIANT_FIELDS.forEach(([field, label]) => addStep(field, label));
  EXTRA_FIELDS.forEach(([field, label]) => {
    if (!missing.length && candidates.length > 1) addStep(field, label);
  });

  // তবুও একাধিক থাকলে SKU দিয়ে
  if (!missing.length && candidates.length > 1) {
    const value = candidates.some((v) => v._id === picks._id) ? picks._id : "";
    steps.push({
      field: "_id",
      label: "Option",
      options: candidates.map((v) => v._id),
      names: Object.fromEntries(candidates.map((v, i) => [v._id, v.sku || `Option ${i + 1}`])),
      value,
      disabled: false,
    });
    if (value) candidates = candidates.filter((v) => v._id === value);
    else missing.push("Option");
  }

  return { steps, missing, variant: !missing.length && candidates.length === 1 ? candidates[0] : null };
}

function VariantSelector({ steps, missing, variant, onPick }) {
  return (
    <div className="mt-3 space-y-2">
      {steps.map((step, index) => (
        <label key={step.field} className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700">Select {step.label}</span>
          <select
            value={step.value}
            disabled={step.disabled}
            onChange={(e) => onPick(steps, index, e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs disabled:bg-gray-100"
          >
            <option value="">
              {step.disabled ? `Select ${steps[index - 1].label} First` : `Select ${step.label}`}
            </option>
            {step.options.map((option) => (
              <option key={option} value={option}>{step.names?.[option] || option}</option>
            ))}
          </select>
        </label>
      ))}

      {steps.some((step) => step.value) && (
        <p className="rounded-md bg-[#fffaea] px-2 py-1.5 text-[11px] text-[#a87838]">
          <b>Selected:</b>{" "}
          {steps.filter((step) => step.value)
            .map((step) => `${step.label}: ${step.names?.[step.value] || step.value}`)
            .join(" • ")}
        </p>
      )}
      {variant?.sku && <p className="text-[10px] text-gray-400">SKU: {variant.sku}</p>}

      {missing.length > 0 ? (
        <p className="rounded-md bg-gray-50 px-2 py-1.5 text-[11px] text-gray-500">
          <b>Please select {missing.join(", ")}</b>
        </p>
      ) : !variant ? (
        <p className="rounded-md bg-red-50 px-2 py-1.5 text-[11px] text-red-600">
          <b>এই combination-এর variant available নেই।</b>
        </p>
      ) : variant.stock === 0 ? (
        <p className="rounded-md bg-red-50 px-2 py-1.5 text-[11px] text-red-600">
          <b>এই selected variant-এর stock শেষ।</b>
        </p>
      ) : (
        <p className="rounded-md bg-green-50 px-2 py-1.5 text-[11px] text-green-700">
          <b>✓ Variant Available</b>
          {variant.stock != null && <span className="ml-2">Stock: {variant.stock}</span>}
        </p>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const cart = useStore((s) => s.cart);
  const increaseQuantity = useStore((s) => s.increaseQuantity);
  const decreaseQuantity = useStore((s) => s.decreaseQuantity);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const changeVariant = useStore((s) => s.changeVariant);
  const syncProducts = useStore((s) => s.syncProducts);
  const clearCart = useStore((s) => s.clearCart);

  const [mounted, setMounted] = useState(false);
  const [deliveryMethod, setDeliveryMethod] = useState("courier_service");
  const [addresses, setAddresses] = useState([]);
  const [addressTab, setAddressTab] = useState("new");
  const [addressId, setAddressId] = useState("");
  // অসম্পূর্ণ ভেরিয়েন্ট বাছাই (cart line অনুযায়ী)
  const [drafts, setDrafts] = useState({});
  const [saveAddress, setSaveAddress] = useState(true);
  const [form, setForm] = useState({
    fullName: "", phone: "", email: "", fullAddress: "", district: "", area: "",
  });
  const [services, setServices] = useState([]);
  const [serviceCode, setServiceCode] = useState("");
  const [stores, setStores] = useState([]);
  const [storeId, setStoreId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");
  const [gateway, setGateway] = useState("bkash");
  const [note, setNote] = useState("");
  const [agreed, setAgreed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const checkoutKey = useRef("");

  const items = cart.map(toLine).map((item) => {
    if (!item.variants.length) return { ...item, ready: true };
    const draft = drafts[item.key];
    const choice = resolveVariant(item.variants, draft ?? picksFrom(item.selected));
    return { ...item, choice, ready: !draft && Boolean(item.selected) && item.stock !== 0 };
  });

  // একটা বদলালে তার পরের বাছাইগুলো মুছে যাবে
  const pickVariant = (item, steps, index, value) => {
    const picks = Object.fromEntries(steps.slice(0, index).map((s) => [s.field, s.value]));
    picks[steps[index].field] = value;
    const { variant } = resolveVariant(item.variants, picks);
    const applied = variant ? changeVariant(item.key, variant._id) : false;
    setDrafts((previous) => {
      const next = { ...previous };
      if (applied) delete next[item.key];
      else next[item.key] = picks;
      return next;
    });
  };

  const selected = addresses.find((a) => a._id === addressId);
  const address = addressTab === "existing" && selected
    ? { ...selected, email: form.email }
    : form;

  const district = address.district;
  const service = services.find((s) => s.code === serviceCode);
  const subTotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const deliveryCharge =
    deliveryMethod === "courier_service" ? service?.charge || 0 : 0;
  const total = subTotal + deliveryCharge;

  useEffect(() => {
    setMounted(true);
    api(`${AUTH}/getaddresses`)
      .then((data) => {
        const list = data.addresses || data.data || [];
        setAddresses(list);
        const preferred = list.find((a) => a.isDefault) || list[0];
        if (preferred) {
          setAddressId(preferred._id);
          setAddressTab("existing");
        }
      })
      .catch(() => {}); // login না থাকলে অর্ডারের সময় login-এ পাঠানো হবে
  }, []);

  useEffect(() => {
    let active = true;
    setServices([]);
    setServiceCode("");
    api(`${ORDERS}/checkout-config?district=${encodeURIComponent(district || "")}`)
      .then((data) => {
        if (!active) return;
        setServices(data.services);
        setServiceCode(data.services[0]?.code || "");
        setStores(data.stores);
      })
      .catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [district]);

  // cart-এর প্রোডাক্টগুলোর সর্বশেষ ভেরিয়েন্ট ও স্টক আনা
  const productIds = [...new Set(cart.map((line) => line._id))].sort().join(",");
  useEffect(() => {
    if (!productIds) return;
    api(`${ORDERS}/cart-products`, {
      method: "POST",
      body: JSON.stringify({ productIds: productIds.split(",") }),
    })
      .then((data) => syncProducts(data.products))
      .catch(() => {}); // ব্যর্থ হলে store-এর তথ্যই থাকবে, server আবার যাচাই করবে
  }, [productIds, syncProducts]);

  const setField = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value, ...(key === "district" ? { area: "" } : {}) }));
  };

  async function submit() {
    setError("");
    const contact = deliveryMethod === "shop_pickup" ? form : address;
    const fail = (message) => setError(message);

    if (!items.length) return fail("Your cart is empty");
    const unselected = items.find((i) => !i.ready);
    if (unselected) return fail(`Select an available variant for ${unselected.name}`);
    const short = items.find((i) => i.stock != null && i.quantity > i.stock);
    if (short) return fail(`${short.name}: only ${short.stock} in stock`);
    if (!contact.fullName?.trim()) return fail("Enter your full name");
    if (!/^01[3-9]\d{8}$/.test(contact.phone?.trim() || "")) return fail("Enter a valid mobile number");
    if (deliveryMethod === "courier_service") {
      if (!address.fullAddress?.trim() || !address.district || !address.area)
        return fail("Complete your delivery address");
      if (!service) return fail("Select a delivery service");
    } else if (!storeId) return fail("Select a pickup store");
    if (!agreed) return fail("Please accept the policies");

    setSubmitting(true);
    checkoutKey.current ||= crypto.randomUUID();

    try {
      const data = await api(ORDERS, {
        method: "POST",
        body: JSON.stringify({
          checkoutKey: checkoutKey.current,
          deliveryMethod,
          customerName: contact.fullName,
          phone: contact.phone.trim(),
          email: form.email,
          fullAddress: address.fullAddress,
          division: divisionOf(address.district) || address.division,
          district: address.district,
          area: address.area,
          deliveryServiceCode: serviceCode,
          pickupStoreId: storeId,
          paymentMethod,
          paymentGateway: gateway,
          note,
          termsAgreed: agreed,
          expectedTotal: total,
          items: items.map((i) => ({ ...i.order, quantity: i.quantity })),
        }),
      });

      // ঠিকানা সেভ ব্যর্থ হলেও অর্ডার আটকাবে না
      if (deliveryMethod === "courier_service" && addressTab === "new" && saveAddress) {
        const { email, ...rest } = form;
        await api(`${AUTH}/add-address`, {
          method: "POST",
          body: JSON.stringify({ ...rest, division: divisionOf(form.district) }),
        }).catch(() => {});
      }

      if (data.gatewayUrl) {
        window.location.assign(data.gatewayUrl); // cart পেমেন্ট সফল হলে খালি হবে
        return;
      }
      clearCart?.();
      router.push(`/order-status?status=placed&orderId=${data.orderId}`);
    } catch (e) {
      if (e.status === 401) return router.push("/login?redirect=/checkout");
      // server উত্তর দিলে নতুন key; network error হলে আগেরটাই থাকবে
      if (e.status) checkoutKey.current = "";
      setError(e.message);
      setSubmitting(false);
    }
  }

  if (!mounted) return <div className="min-h-screen bg-[#fffcf7]" />;

  return (
    <main className="min-h-screen bg-[#fffcf7] px-4 py-8">
      <div className="mx-auto max-w-6xl">
        <nav className="mb-6 text-xs text-gray-400">
          <Link href="/">Home</Link> › <Link href="/cart">Cart</Link> ›{" "}
          <span className="text-gray-900">Checkout</span>
        </nav>
        <h1 className="mb-6 text-2xl font-bold">Checkout</h1>

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-5">
            <Card step={1} title="Delivery Method">
              <div className="grid gap-3 sm:grid-cols-2">
                <Option name="method" title="🏠 Home Delivery" subtitle="Delivered to your doorstep"
                  checked={deliveryMethod === "courier_service"}
                  onChange={() => setDeliveryMethod("courier_service")} />
                <Option name="method" title="🏪 Store Pickup" subtitle="Pick up from any of our stores"
                  checked={deliveryMethod === "shop_pickup"}
                  onChange={() => setDeliveryMethod("shop_pickup")} />
              </div>
            </Card>

            <Card step={2} title={deliveryMethod === "shop_pickup" ? "Your Information" : "Delivery Address"}>
              {deliveryMethod === "courier_service" && (
                <div className="mb-4 flex gap-2">
                  {[["existing", `Existing Address (${addresses.length})`], ["new", "New Address"]].map(([id, label]) => (
                    <button key={id} type="button" onClick={() => setAddressTab(id)}
                      className={`rounded-lg px-4 py-2 text-xs font-semibold ${
                        addressTab === id ? "bg-[#d4a878] text-white" : "bg-gray-50 text-gray-500"
                      }`}>
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {deliveryMethod === "courier_service" && addressTab === "existing" ? (
                <div className="space-y-3">
                  {!addresses.length && <p className="text-sm text-gray-400">No saved address yet.</p>}
                  {addresses.map((a) => (
                    <Option key={a._id} name="address" checked={addressId === a._id}
                      onChange={() => setAddressId(a._id)}
                      title={`${a.fullName} · ${a.phone}`}
                      subtitle={`${a.fullAddress}, ${a.area}, ${a.district}`} />
                  ))}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Field label="Full Name" required>
                      <input className={inputClass} placeholder="Full Name" value={form.fullName} onChange={setField("fullName")} />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Mobile" required>
                      <input className={inputClass} type="tel" maxLength={11} placeholder="01700000000" value={form.phone} onChange={setField("phone")} />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Email (optional)">
                      <input className={inputClass} type="email" placeholder="email@example.com" value={form.email} onChange={setField("email")} />
                    </Field>
                  </div>
                  {deliveryMethod === "courier_service" && (
                    <>
                      <div className="sm:col-span-2">
                        <Field label="Full Address" required>
                          <textarea className={inputClass} rows={2} placeholder="House, Road, Area" value={form.fullAddress} onChange={setField("fullAddress")} />
                        </Field>
                      </div>
                      <Field label="District" required>
                        <select className={inputClass} value={form.district} onChange={setField("district")}>
                          <option value="">Select District</option>
                          {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
                        </select>
                      </Field>
                      <Field label="Police Station / Area" required>
                        <select className={inputClass} value={form.area} onChange={setField("area")} disabled={!form.district}>
                          <option value="">Select Area</option>
                          {areasOf(form.district).map((a) => <option key={a}>{a}</option>)}
                        </select>
                      </Field>
                      <label className="flex items-center gap-2 text-xs text-gray-500 sm:col-span-2">
                        <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                        Save this address
                      </label>
                    </>
                  )}
                </div>
              )}
            </Card>

            <Card step={3} title={deliveryMethod === "shop_pickup" ? "Pickup Store" : "Delivery Service"}>
              <div className="space-y-3">
                {deliveryMethod === "shop_pickup" ? (
                  stores.map((s) => (
                    <Option key={s.storeId} name="store" title={s.name} subtitle={s.address}
                      checked={storeId === s.storeId} onChange={() => setStoreId(s.storeId)} />
                  ))
                ) : !district || !address.area ? (
                  <p className="rounded-xl bg-gray-50 px-4 py-2 text-xs text-gray-400">
                    ⚠️ Please select your district and area to see available delivery options.
                  </p>
                ) : (
                  services.map((s) => (
                    <Option key={s.code} name="service" title={s.name} subtitle={taka(s.charge)}
                      checked={serviceCode === s.code} onChange={() => setServiceCode(s.code)} />
                  ))
                )}
              </div>
            </Card>

            <Card step={4} title="Payment Method">
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["cash_on_delivery", deliveryMethod === "shop_pickup" ? "Pay at Store" : "Cash on Delivery"],
                  ["online_payment", "Full Online Payment"],
                  ["partial_payment", "Partial Payment"],
                ].map(([value, label]) => (
                  <Option key={value} name="payment" title={label}
                    checked={paymentMethod === value} onChange={() => setPaymentMethod(value)} />
                ))}
              </div>
              {paymentMethod === "partial_payment" && (
                <p className="mt-2 text-xs text-gray-500">
                  ডেলিভারি চার্জ অগ্রিম দিন (store pickup হলে ১০%), বাকিটা পণ্য নেওয়ার সময়।
                </p>
              )}
              <div className="mt-4 border-t border-gray-100 pt-4">
                <Field label="Remarks / Delivery Instructions (Optional)">
                  <input className={inputClass} placeholder="e.g. Call before delivery" value={note} onChange={(e) => setNote(e.target.value)} />
                </Field>
              </div>
            </Card>

            {paymentMethod !== "cash_on_delivery" && (
              <Card step={5} title="Payment Gateway">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Option name="gateway" title={<span className="text-[#e2136e]">bKash</span>}
                    checked={gateway === "bkash"} onChange={() => setGateway("bkash")} />
                  <Option name="gateway" title={<span className="text-[#2b5fad]">SSLCOMMERZ</span>}
                    checked={gateway === "sslcommerz"} onChange={() => setGateway("sslcommerz")} />
                </div>
              </Card>
            )}
          </div>

          <aside className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100 lg:sticky lg:top-6">
            <h2 className="mb-4 text-lg font-bold">Order ({items.length})</h2>
            <ul className="space-y-3">
              {items.map((item) => (
                <li key={item.key} className="flex gap-3 rounded-2xl bg-gray-50 p-3">
                  {item.image && <img src={item.image} alt={item.name} className="h-14 w-14 rounded-xl bg-white object-contain" />}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs">{item.name}</p>
                    {item.variants.length > 0 ? (
                      <VariantSelector {...item.choice}
                        onPick={(steps, index, value) => pickVariant(item, steps, index, value)} />
                    ) : item.details.length > 0 && (
                      <p className="mt-1 text-[11px] text-gray-400">{item.details.join(" · ")}</p>
                    )}
                    <div className="mt-2 flex items-center justify-between">
                      <span className="flex items-center gap-3 rounded-md border bg-white px-2 text-xs">
                        <button type="button" aria-label="Decrease" disabled={item.quantity <= 1} onClick={() => decreaseQuantity(item.key)}>−</button>
                        {item.quantity}
                        <button type="button" aria-label="Increase" disabled={!item.ready || (item.stock != null && item.quantity >= item.stock)} onClick={() => increaseQuantity(item.key)}>+</button>
                      </span>
                      <span className="text-xs font-semibold">
                        {item.oldPrice > item.price && (
                          <s className="mr-1 font-normal text-gray-400">{taka(item.oldPrice * item.quantity)}</s>
                        )}
                        {taka(item.price * item.quantity)}
                      </span>
                    </div>
                    <button type="button" onClick={() => removeFromCart(item.key)} className="mt-1 text-[11px] text-red-500">
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t pt-4 text-sm text-gray-500">
              <p className="flex justify-between"><span>Subtotal</span><span>{taka(subTotal)}</span></p>
              <p className="flex justify-between"><span>Delivery Fee</span><span>{taka(deliveryCharge)}</span></p>
              <p className="flex justify-between border-t border-dashed pt-3 text-base font-bold text-gray-900">
                <span>Total</span><span>{taka(total)}</span>
              </p>
            </div>

            <label className="mt-4 flex gap-2 text-xs text-gray-500">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>
                I accept the <Link className="text-[#d4a878]" href="/terms">Terms & Conditions</Link>,{" "}
                <Link className="text-[#d4a878]" href="/delivery-policy">Delivery</Link>,{" "}
                <Link className="text-[#d4a878]" href="/refund-policy">Refund</Link> &{" "}
                <Link className="text-[#d4a878]" href="/cancellation-policy">Cancellation</Link> policies.
              </span>
            </label>

            {error && <p role="alert" className="mt-3 text-xs text-red-500">{error}</p>}

            <button type="button" onClick={submit} disabled={submitting || !items.length}
              className="mt-4 w-full rounded-xl border border-[#d4a878] bg-[#fffaea] py-3 text-xs font-bold tracking-wider text-[#a87838] disabled:opacity-50">
              {submitting ? "PLEASE WAIT..." : `CONFIRM ORDER — ${taka(total)}`}
            </button>
            <p className="mt-4 text-center text-xs text-gray-400">🔒 Secured by SSL Encryption</p>
          </aside>
        </div>
      </div>
    </main>
  );
}