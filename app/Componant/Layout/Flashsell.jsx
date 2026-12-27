/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";

import useStore from "../../../Data/store";

// ==========================================
// API CONFIGURATION
// ==========================================

const API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const FLASH_SALE_API = `${API}/Flashsell`;

async function getJson(url, signal) {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(json.message || `Request failed: ${response.status}`);
  }

  return json;
}

// ==========================================
// FLASH SALE HOOK
// ==========================================

export function useFlashSale(path = "active") {
  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("newest");

  const fetchSale = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError(null);

      // আরও request লাগলে এই array-তে যোগ করলেই একসাথে চলবে
      const [json] = await Promise.all([
        getJson(`${FLASH_SALE_API}/${path}`, signal),
      ]);

      console.log("FLASH SALE RESPONSE:", json);

      const saleData =
        json?.data?.sale ||
        json?.data?.flashSale ||
        json?.sale ||
        json?.data ||
        null;

      if (!saleData) {
        setSale(null);
        return;
      }

      setSale(saleData);
    } catch (error) {
      if (error.name === "AbortError") return;

      console.error("FLASH SALE ERROR:", error);

      setError(error.message);
      setSale(null);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [path]);

  useEffect(() => {
    const controller = new AbortController();

    fetchSale(controller.signal);

    return () => controller.abort();
  }, [fetchSale]);

  // ========================================
  // PRODUCTS
  // Supports both products and items
  // ========================================

  const products = useMemo(() => {
    const list = Array.isArray(sale?.products)
      ? sale.products
      : Array.isArray(sale?.items)
        ? sale.items
        : [];

    const normalizedProducts = list
      .map((item) => {
        const product =
          item?.product && typeof item.product === "object"
            ? item.product
            : item;

        if (!product || !product._id) return null;

        return {
          ...product,
          badge: item?.badge || product.badge || "",
          tag: item?.tag || product.tag || "",
        };
      })
      .filter(Boolean);

    return [...normalizedProducts].sort((a, b) => {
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
  }, [sale, tab]);

  // ========================================
  // SALE END
  // ========================================

  const end = useCallback(() => {
    setSale(null);
  }, []);

  return {
    sale,
    products,
    loading,
    error,
    tab,
    setTab,
    end,
    refetch: () => fetchSale(),
  };
}

// ==========================================
// COUNTDOWN
// ==========================================

export function Countdown({ endAt, serverTime, onEnd }) {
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

      if (!Number.isFinite(endTimestamp)) {
        setLeft(0);
        return;
      }

      const ms = Math.max(
        0,
        endTimestamp - (Date.now() + offset)
      );

      const seconds = Math.floor(ms / 1000);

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
    <div className="flex items-center gap-2 text-sm font-bold text-white">
      {parts.map((value, index) => (
        <span
          key={index}
          className="flex items-center gap-2"
        >
          {index > 0 && ":"}

          <span className="rounded-xl bg-[#a07436] px-2 py-1">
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

export function Tabs({ tab, setTab }) {
  return (
    <div className="my-5 flex gap-2">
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
              ? "bg-[#a8835a] text-gray-900"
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
// PRICE FORMAT
// ==========================================

const taka = (value) =>
  `৳ ${Number(value || 0).toLocaleString("en-IN")}`;

// ==========================================
// FLASH SALE CARD
// ==========================================

export function FlashSaleCard({ product }) {
  const router = useRouter();
  const [added, setAdded] = useState(false);

  // "Added" লেখাটা ১.৫ সেকেন্ড পরে সরে যাবে
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1500);
    return () => clearTimeout(timer);
  }, [added]);

  const addToCart = useStore(
    (state) => state.addToCart
  );

  const name = product.name || product.title || "Product";

  const firstImage = product.images?.[0];

  const image =
    product.image ||
    product.thumbnail ||
    firstImage?.url ||
    firstImage ||
    "/placeholder.png";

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

  // ========================================
  // VARIANT CHECK
  // ========================================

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

  // ========================================
  // CART PRODUCT
  // ========================================

  const cartProduct = {
    ...product,
    name,
    image,
  };

  // ========================================
  // ADD TO CART
  // ========================================

  const handleCart = () => {
    if (!inStock) return;

    if (hasVariants) {
      router.push(href);
      return;
    }

    addToCart(cartProduct);
    setAdded(true);
  };

  // ========================================
  // BUY NOW
  // ========================================

  const handleBuyNow = () => {
    if (!inStock) return;

    if (hasVariants) {
      router.push(href);
      return;
    }

    addToCart(cartProduct);

    router.push("/Cart/checkout");
  };

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-md transition hover:shadow-xl">

      {/* PRODUCT IMAGE */}

      <Link href={href} className="relative block p-3">

        <div className="flex min-h-6 items-start justify-between gap-2 text-[11px] font-bold text-white">

          {discount > 0 ? (
            <span className="rounded-full bg-red-500 px-3 py-1">
              {discount}% OFF
            </span>
          ) : (
            <span />
          )}

          {product.badge && (
            <span className="rounded-full bg-[#4a2c0f] px-3 py-1">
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

      {/* PRODUCT INFORMATION */}

      <div className="flex flex-1 flex-col gap-3 bg-gray-100 p-4">

        <p className="line-clamp-2 text-sm text-gray-700">
          {name}{" "}

          <b
            className={
              inStock
                ? "text-green-600"
                : "text-red-500"
            }
          >
            {inStock ? "In Stock" : "Out of Stock"}
          </b>
        </p>

        {/* PRICE */}

        <p className="mt-auto flex flex-wrap items-baseline gap-2">

          <b className="text-xl text-gray-900">
            {taka(currentPrice)}
          </b>

          {discount > 0 && (
            <s className="text-xs text-gray-400">
              {taka(oldPrice)}
            </s>
          )}

        </p>

        {/* BUTTONS */}

        <div className="grid grid-cols-2 gap-2">

          {/* ADD TO CART */}

          <button
            type="button"
            onClick={handleCart}
            disabled={!inStock}
            className="rounded-xl border border-[#6b3f0f] bg-white px-2 py-2.5 text-xs font-bold text-[#6b3f0f] transition hover:bg-[#f8efe4] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!inStock
              ? "Out of Stock"
              : hasVariants
                ? "Choose Options"
                : added
                  ? "Added ✓"
                  : "Add to Cart"}
          </button>

          {/* BUY NOW */}

          <button
            type="button"
            onClick={handleBuyNow}
            disabled={!inStock}
            className="rounded-xl bg-[#6b3f0f] px-2 py-2.5 text-xs font-bold text-white transition hover:bg-[#4a2c0f] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Buy Now
          </button>

        </div>

      </div>
    </article>
  );
}

// ==========================================
// MAIN FLASH SALE
// ==========================================

export default function FlashSale() {
  const {
    sale,
    products,
    loading,
    error,
    tab,
    setTab,
    end,
  } = useFlashSale("active");

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <section className="bg-[#6b3f0f] px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-center text-white">
            Loading Flash Sale...
          </p>
        </div>
      </section>
    );
  }

  // ========================================
  // ERROR
  // ========================================

  if (error) {
    console.error("Flash Sale:", error);

    return null;
  }

  // ========================================
  // NO SALE
  // ========================================

  if (!sale || products.length === 0) {
    return null;
  }

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <section className="bg-[#6b3f0f] px-4 py-8">

      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex flex-wrap items-center gap-4">

            <h2 className="text-3xl font-bold text-white">
              {sale.title}
            </h2>

            <Countdown
              endAt={sale.endAt}
              serverTime={sale.serverTime}
              onEnd={end}
            />

          </div>

          <Link
            href={`/offer/${sale.slug}`}
            className="rounded-lg bg-[#fff8ee] px-4 py-2 text-sm font-medium text-gray-900 transition hover:bg-white"
          >
            See All
          </Link>

        </div>

        {/* TABS */}

        <Tabs
          tab={tab}
          setTab={setTab}
        />

        {/* PRODUCTS SLIDER */}

        <Swiper
          key={tab}
          modules={[Autoplay, Pagination]}
          autoplay={{
            delay: 3500,
            pauseOnMouseEnter: true,
            disableOnInteraction: false,
          }}
          pagination={{
            clickable: true,
            dynamicBullets: true,
          }}
          spaceBetween={12}
          slidesPerView={1.3}
          breakpoints={{
            640: {
              slidesPerView: 2.5,
            },
            768: {
              slidesPerView: 3,
            },
            1024: {
              slidesPerView: 4,
            },
            1280: {
              slidesPerView: 5,
            },
          }}
          className="!pb-10"
          style={{
            "--swiper-pagination-color": "#f2c94c",
          }}
        >

          {products.map((product) => (
            <SwiperSlide
              key={product._id}
              className="!h-auto"
            >
              <FlashSaleCard product={product} />
            </SwiperSlide>
          ))}

        </Swiper>

      </div>
    </section>
  );
}