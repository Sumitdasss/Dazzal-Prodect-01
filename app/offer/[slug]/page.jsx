/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import useStore from "../../../Data/store";

// ==========================================
// API CONFIGURATION
// ==========================================

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const FLASH_SALE_API = `${API}/Flashsell`;

// ==========================================
// HELPERS
// ==========================================

const taka = (value) =>
  `৳ ${Number(value || 0).toLocaleString("en-IN")}`;

const getSaleData = (json) =>
  json?.data?.sale ||
  json?.data ||
  json?.sale ||
  null;

const getProducts = (sale) => {
  if (!Array.isArray(sale?.products)) return [];

  return sale.products
    .map((item) => {
      if (item?.product && typeof item.product === "object") {
        return {
          ...item.product,
          badge: item.badge || item.product.badge || "",
          tag: item.tag || item.product.tag || "",
        };
      }

      return item;
    })
    .filter((product) => product && product._id);
};

// ==========================================
// FLASH SALE HOOK
// ==========================================

function useFlashSale(slug) {
  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("newest");

  const fetchSale = useCallback(async (signal) => {
    if (!slug) {
      setSale(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${FLASH_SALE_API}/getFlashSaleBySlug/${encodeURIComponent(slug)}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
          signal,
        }
      );

      const json = await response.json();

      console.log("FLASH SALE RESPONSE:", json);

      if (!response.ok) {
        throw new Error(
          json.message || "Unable to load flash sale"
        );
      }

      const saleData = getSaleData(json);

      if (!saleData) {
        setSale(null);
        return;
      }

      setSale(saleData);

    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("FLASH SALE ERROR:", err);
        setError(err.message);
        setSale(null);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [slug]);

  useEffect(() => {
    const controller = new AbortController();

    fetchSale(controller.signal);

    return () => controller.abort();
  }, [fetchSale]);

  const products = useMemo(
    () => getProducts(sale),
    [sale]
  );

  const sortedProducts = useMemo(() => {
    const list = [...products];

    return list.sort((a, b) => {
      if (tab === "popular") {
        return (
          (Number(b.sold) || 0) -
          (Number(a.sold) || 0)
        );
      }

      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    });
  }, [products, tab]);

  const end = useCallback(() => {
    setSale(null);
  }, []);

  return {
    sale,
    products: sortedProducts,
    loading,
    error,
    tab,
    setTab,
    end,
  };
}

// ==========================================
// COUNTDOWN
// ==========================================

function Countdown({ endAt, serverTime, onEnd }) {
  const [left, setLeft] = useState(null);

  useEffect(() => {
    if (!endAt) return;

    const serverTimestamp = serverTime
      ? new Date(serverTime).getTime()
      : Date.now();

    const offset = Number.isFinite(serverTimestamp)
      ? serverTimestamp - Date.now()
      : 0;

    let timer;

    const tick = () => {
      const endTimestamp = new Date(endAt).getTime();

      if (!Number.isFinite(endTimestamp)) return;

      const milliseconds = Math.max(
        0,
        endTimestamp - (Date.now() + offset)
      );

      const seconds = Math.floor(milliseconds / 1000);

      setLeft(seconds);

      if (seconds <= 0) {
        clearInterval(timer);
        onEnd?.();
      }
    };

    tick();

    timer = setInterval(tick, 1000);

    return () => clearInterval(timer);
  }, [endAt, serverTime, onEnd]);

  if (left === null) return null;

  const parts = [
    Math.floor(left / 86400),
    Math.floor(left / 3600) % 24,
    Math.floor(left / 60) % 60,
    left % 60,
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-white">
      {parts.map((value, index) => (
        <span key={index} className="flex items-center gap-2">
          {index > 0 && ":"}

          <span className="rounded-lg bg-[#a07436] px-3 py-2 tabular-nums">
            {String(value).padStart(2, "0")}
          </span>
        </span>
      ))}
    </div>
  );
}

// ==========================================
// TABS
// ==========================================

function Tabs({ tab, setTab }) {
  return (
    <div className="flex gap-2">
      {[
        ["newest", "Newest"],
        ["popular", "Popular"],
      ].map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => setTab(id)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === id
              ? "bg-[#a8835a] text-white"
              : "bg-white text-gray-700 hover:bg-gray-100"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// ==========================================
// FLASH SALE PRODUCT CARD
// ==========================================

function FlashSaleCard({ product }) {
  const router = useRouter();
  const addToCart = useStore((state) => state.addToCart);

  const name = product.name || product.title || "Product";

  const firstImage = product.images?.[0];

  const image =
    product.image ||
    product.thumbnail ||
    firstImage?.url ||
    firstImage ||
    "/placeholder.png";

  // তোমার product details route অনুযায়ী
  const href = `/products/${product.slug || product._id}`;

  const oldPrice = Number(product.price) || 0;

  const currentPrice =
    Number(product.discountPrice) || oldPrice;

  const discount =
    oldPrice > currentPrice
      ? Math.round(
          ((oldPrice - currentPrice) / oldPrice) * 100
        )
      : 0;

  const hasVariants =
    Array.isArray(product.variants) &&
    product.variants.length > 0;

  const inStock = hasVariants
    ? product.variants.some(
        (variant) =>
          variant.stock == null ||
          Number(variant.stock) > 0
      )
    : product.stock == null ||
      Number(product.stock) > 0;

  const handleCart = () => {
    if (!inStock) return;

    if (hasVariants) {
      router.push(href);
      return;
    }

    addToCart({
      ...product,
      name,
      image,
      price: currentPrice,
      discountPrice: currentPrice,
    });
  };

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-lg">

      <Link href={href} className="block p-3">

        <div className="flex min-h-6 items-start justify-between gap-2">

          {discount > 0 ? (
            <span className="rounded-full bg-red-500 px-3 py-1 text-[11px] font-bold text-white">
              {discount}% OFF
            </span>
          ) : (
            <span />
          )}

          {product.badge && (
            <span className="rounded-full bg-[#4a2c0f] px-3 py-1 text-[11px] font-bold text-white">
              {product.badge}
            </span>
          )}

        </div>

        <img
          src={image}
          alt={name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.src = "/placeholder.png";
          }}
          className="mx-auto my-3 h-40 w-full object-contain"
        />

        <div className="min-h-6">
          {product.tag && (
            <span className="rounded-full bg-green-700 px-4 py-1 text-[11px] font-bold text-white">
              {product.tag}
            </span>
          )}
        </div>

      </Link>

      <div className="flex flex-1 flex-col gap-3 bg-gray-100 p-4">

        <p className="line-clamp-2 text-sm text-gray-700">
          {name}{" "}
          <b className={inStock ? "text-green-600" : "text-red-500"}>
            {inStock ? "In Stock" : "Out of Stock"}
          </b>
        </p>

        <div className="mt-auto flex flex-wrap items-baseline gap-2">

          <b className="text-xl text-gray-900">
            {taka(currentPrice)}
          </b>

          {discount > 0 && (
            <s className="text-xs text-gray-400">
              {taka(oldPrice)}
            </s>
          )}

        </div>

        <button
          type="button"
          onClick={handleCart}
          disabled={!inStock}
          className="w-full rounded-xl border border-[#f1d9b5] bg-white py-2.5 text-sm font-semibold text-[#6b3f0f] transition hover:bg-[#fff8ee] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {!inStock
            ? "Out of Stock"
            : hasVariants
              ? "Choose Options"
              : "Add to Cart"}
        </button>

      </div>
    </article>
  );
}

// ==========================================
// MAIN OFFER PAGE
// ==========================================

export default function OfferPage() {
  const params = useParams();

  const slug = params?.slug;

  const {
    sale,
    products,
    loading,
    error,
    tab,
    setTab,
    end,
  } = useFlashSale(slug || "");

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <main className="min-h-screen bg-[#fffcf7] px-4 py-10">
        <div className="mx-auto max-w-7xl animate-pulse space-y-6">

          <div className="h-32 rounded-2xl bg-gray-200" />

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, index) => (
              <div
                key={index}
                className="h-72 rounded-xl bg-gray-200"
              />
            ))}
          </div>

        </div>
      </main>
    );
  }

  // ========================================
  // ERROR / NOT FOUND
  // ========================================

  if (error || !sale) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#fffcf7] px-4 text-center">

        <div className="text-5xl">⏰</div>

        <h1 className="text-2xl font-bold text-gray-900">
          {error ? "Unable to load offer" : "This offer has ended"}
        </h1>

        <p className="max-w-md text-sm text-gray-500">
          {error || "This flash sale is no longer available."}
        </p>

        <Link
          href="/"
          className="rounded-xl bg-[#6b3f0f] px-6 py-3 text-sm font-semibold text-white"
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

      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-gradient-to-r from-[#6b3f0f] to-[#95622b] p-5 md:p-7">

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#f4d8b2]">
              Limited Time Offer
            </p>

            <h1 className="text-2xl font-bold text-white md:text-3xl">
              {sale.title}
            </h1>

            <p className="mt-2 text-sm text-[#f4dfc5]">
              Grab your favourite products before the sale ends.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#f4dfc5]">
              Sale Ends In
            </p>

            <Countdown
              endAt={sale.endAt}
              serverTime={sale.serverTime}
              onEnd={end}
            />
          </div>

        </div>

        {/* PRODUCTS HEADER */}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">

          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Flash Sale Products
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {products.length} products available
            </p>
          </div>

          {products.length > 0 && (
            <Tabs
              tab={tab}
              setTab={setTab}
            />
          )}

        </div>

        {/* PRODUCTS */}

        {products.length > 0 ? (

          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">

            {products.map((product) => (
              <FlashSaleCard
                key={product._id}
                product={product}
              />
            ))}

          </div>

        ) : (

          <div className="flex min-h-[35vh] flex-col items-center justify-center text-center">

            <div className="mb-4 text-5xl">
              🛍️
            </div>

            <h2 className="text-xl font-bold text-gray-800">
              No Products Available
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              There are currently no products in this flash sale.
            </p>

            <Link
              href="/"
              className="mt-5 rounded-xl bg-[#6b3f0f] px-6 py-3 text-sm font-semibold text-white"
            >
              Continue Shopping
            </Link>

          </div>

        )}

      </div>

    </main>
  );
}
