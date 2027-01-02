
/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";

import {
  Heart,
  GitCompareArrows,
  Eye,
  ShoppingBasket,
  Flame,
  Check,
} from "lucide-react";

import "swiper/css";
import "swiper/css/pagination";

import useStore from "../../../Data/store";

// ==========================================
// API CONFIGURATION
// ==========================================

const API = process.env.NEXT_PUBLIC_API_URL;
const FLASH_SALE_API = `${API}/Flashsell`;

async function getJson(url, signal) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
    signal,
  });

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      json.message || `Request failed: ${response.status}`
    );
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

      const json = await getJson(
        `${FLASH_SALE_API}/${path}`,
        signal
      );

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
          item?.product &&
          typeof item.product === "object"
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
    <div className="flex items-center gap-1.5 text-xs font-bold text-white sm:gap-2 sm:text-sm">
      {parts.map((value, index) => (
        <span
          key={index}
          className="flex items-center gap-1.5 sm:gap-2"
        >
          {index > 0 && (
            <span className="text-white">:</span>
          )}

          <span className="rounded-lg bg-[#a07436] px-2 py-1.5 sm:px-3">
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
          className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
            tab === id
              ? "bg-white text-[#6b3f0f] shadow"
              : "border border-white/30 bg-white/10 text-white hover:bg-white/20"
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
  const [liked, setLiked] = useState(false);
  const [compared, setCompared] = useState(false);

  const addToCart = useStore(
    (state) => state.addToCart
  );

  // ========================================
  // ADDED MESSAGE TIMEOUT
  // ========================================

  useEffect(() => {
    if (!added) return;

    const timer = setTimeout(() => {
      setAdded(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [added]);

  // ========================================
  // PRODUCT DATA
  // ========================================

  const name =
    product.name ||
    product.title ||
    "Product";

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
  // IMAGE ERROR
  // ========================================

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/placeholder.png";
  };

  // ========================================
  // PRODUCT CARD UI
  // ========================================

  return (
    <article className="group flex min-h-[410px] h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">

      {/* ==================================
          PRODUCT IMAGE SECTION
      ================================== */}

      <div className="relative bg-white">

        <Link
          href={href}
          className="relative block"
        >

          {/* TOP BADGES */}

          <div className="absolute left-3 right-3 top-3 z-10 flex items-center justify-between gap-2">

            {/* DISCOUNT BADGE */}

            {discount > 0 ? (
              <span className="rounded-full bg-[#ff6b70] px-3 py-1.5 text-[10px] font-bold text-white shadow-md sm:text-xs">
                {discount}% OFF
              </span>
            ) : (
              <span />
            )}

            {/* HOT PRODUCT BADGE */}

            <span className="flex items-center gap-1 rounded-full bg-[#4a2c0f] px-3 py-1.5 text-[10px] font-bold text-white shadow-md sm:text-xs">
              <Flame
                size={12}
                className="text-orange-400"
              />

              {product.badge || "Hot Product"}
            </span>

          </div>

          {/* PRODUCT IMAGE */}

          <div className="flex h-[240px] items-center justify-center overflow-hidden px-4 pt-9 sm:h-[250px] md:h-[260px]">

            <img
              src={image}
              alt={name}
              loading="lazy"
              onError={handleImageError}
              className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-105"
            />

          </div>

        </Link>

      </div>

      {/* ==================================
          PRODUCT INFORMATION
      ================================== */}

      <div className="relative z-10 flex flex-1 flex-col gap-3 rounded-tl-[26px] bg-[#f7f7f7] px-3.5 pb-5 pt-4 sm:px-4 sm:pb-5">

        {/* ==================================
            FLOATING WISHLIST & COMPARE
        ================================== */}

        <div className="absolute -top-[43px] right-0 z-20 flex h-11 items-center gap-2 rounded-tr-[26px] bg-[#f7f7f7] pl-2 pr-3">

          {/* LEFT CURVE */}

          <svg
            aria-hidden="true"
            width="44"
            height="44"
            viewBox="0 0 44 44"
            className="pointer-events-none absolute bottom-0 right-[calc(100%-1px)]"
          >
            <path
              d="M0 44 C28 44 18 0 44 0 V44 Z"
              fill="#f7f7f7"
            />
          </svg>

          {/* WISHLIST BUTTON */}

          <button
            type="button"
            onClick={() => setLiked((prev) => !prev)}
            aria-label="Toggle wishlist"
            aria-pressed={liked}
            className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-white shadow-[0_2px_8px_rgba(0,0,0,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
              liked
                ? "border-red-200 text-red-500"
                : "border-gray-200 text-gray-500 hover:border-red-200 hover:text-red-500"
            }`}
          >
            <Heart
              size={17}
              strokeWidth={1.7}
              fill={liked ? "currentColor" : "none"}
            />
          </button>

          {/* COMPARE BUTTON */}

          <button
            type="button"
            onClick={() => setCompared((prev) => !prev)}
            aria-label="Toggle compare"
            aria-pressed={compared}
            className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-white shadow-[0_2px_8px_rgba(0,0,0,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
              compared
                ? "border-[#6b3f0f] text-[#6b3f0f]"
                : "border-gray-200 text-gray-500 hover:border-[#6b3f0f] hover:text-[#6b3f0f]"
            }`}
          >
            <GitCompareArrows
              size={16}
              strokeWidth={1.7}
            />
          </button>

        </div>

        {/* ==================================
            PRODUCT NAME + STOCK
        ================================== */}

        <Link href={href}>
          <p className="line-clamp-2 min-h-[40px] text-[13px] font-medium leading-5 text-gray-700 transition hover:text-[#6b3f0f] sm:text-sm">
            {name}{" "}

            <span
              className={`font-bold ${
                inStock
                  ? "text-green-600"
                  : "text-red-500"
              }`}
            >
              {inStock ? "In Stock" : "Out of Stock"}
            </span>
          </p>
        </Link>

        {/* ==================================
            PRICE SECTION
        ================================== */}

        <div className="flex min-h-8 flex-wrap items-baseline gap-2">
          <span className="text-lg font-extrabold tracking-tight text-gray-950 sm:text-xl">
            {taka(currentPrice)}
          </span>

          {discount > 0 && (
            <del className="text-xs font-medium text-gray-400">
              {taka(oldPrice)}
            </del>
          )}
        </div>

        {/* ==================================
            ADD TO CART + VIEW DETAILS
        ================================== */}

        <div className="mt-auto grid grid-cols-[1fr_46px] items-center gap-2 pt-2">

          {/* ADD TO CART */}

          <button
            type="button"
            onClick={handleCart}
            disabled={!inStock}
            className="flex min-h-[45px] items-center justify-center gap-2 rounded-xl border border-[#e8d5bd] bg-white px-2 text-xs font-semibold text-[#6b3f0f] shadow-sm transition hover:border-[#6b3f0f] hover:bg-[#fff9f1] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            {added ? (
              <>
                <Check size={17} />
                Added
              </>
            ) : (
              <>
                <ShoppingBasket size={17} />

                {hasVariants
                  ? "Choose Options"
                  : "Add to Cart"}
              </>
            )}
          </button>

          {/* VIEW DETAILS */}

          <Link
            href={href}
            aria-label="View product details"
            className="flex h-[45px] w-[45px] items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition hover:border-[#6b3f0f] hover:text-[#6b3f0f]"
          >
            <Eye size={18} />
          </Link>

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
        <div className="mx-auto max-w-360">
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
    <section className="bg-[#6b3f0f] px-3 py-7 sm:px-4 sm:py-9">

      <div className="mx-auto max-w-360">

        {/* HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex flex-wrap items-center gap-3 sm:gap-5">

            <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
              {sale.title || "Flash Sale"}
            </h2>

            <Countdown
              endAt={sale.endAt}
              serverTime={sale.serverTime}
              onEnd={end}
            />

          </div>

          {/* SEE ALL */}

          <Link
            href={`/offer/${sale.slug}`}
            className="rounded-lg bg-[#fff8ee] px-4 py-2 text-xs font-bold text-[#4a2c0f] transition hover:bg-white sm:text-sm"
          >
            See All →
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
          slidesPerView={1.35}
          breakpoints={{
            480: {
              slidesPerView: 2,
              spaceBetween: 14,
            },
            640: {
              slidesPerView: 2.5,
              spaceBetween: 14,
            },
            768: {
              slidesPerView: 3,
              spaceBetween: 16,
            },
            1024: {
              slidesPerView: 4,
              spaceBetween: 18,
            },
            1280: {
              slidesPerView: 5,
              spaceBetween: 18,
            },
          }}
          className="pb-10"
          style={{
            "--swiper-pagination-color": "#f2c94c",
          }}
        >

          {products.map((product) => (
            <SwiperSlide
              key={product._id}
              className="h-auto"
            >
              <FlashSaleCard product={product} />
            </SwiperSlide>
          ))}

        </Swiper>

      </div>

    </section>
  );
}
