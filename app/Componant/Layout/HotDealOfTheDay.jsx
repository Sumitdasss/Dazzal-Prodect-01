"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination } from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";

import useStore from "../../../Data/store";

import {
  ArrowRight,
  Eye,
  Flame,
  Heart,
  GitCompareArrows,
  ShoppingBasket,
  Trophy,
  TrendingUp,
  Check,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

const HOT_DEAL_API = `${API_BASE}/HotDeal`;

// ==========================================
// HELPERS
// ==========================================

const getProductImage = (product) => {
  const image =
    product?.images?.[0] ||
    product?.image ||
    product?.thumbnail ||
    "";

  if (typeof image === "string") {
    return image;
  }

  return image?.url || image?.secure_url || "";
};

const getStock = (product) => {
  const variants = Array.isArray(product?.variants)
    ? product.variants
    : [];

  if (variants.length) {
    return variants.reduce(
      (total, variant) =>
        total + Number(variant?.stock || 0),
      0
    );
  }

  return Number(product?.stock || 0);
};

const getPrice = (product) => {
  const price = Number(product?.price || 0);
  const discountPrice = Number(product?.discountPrice || 0);

  return (
    discountPrice > 0 &&
    discountPrice < price
  )
    ? discountPrice
    : price;
};

const getDiscountPercent = (product) => {
  const price = Number(product?.price || 0);
  const discountPrice = getPrice(product);

  if (
    price > 0 &&
    discountPrice > 0 &&
    discountPrice < price
  ) {
    return Math.round(
      ((price - discountPrice) / price) * 100
    );
  }

  return Number(product?.discountPercentage) || 0;
};

const formatPrice = (price) =>
  Number(price || 0).toLocaleString("en-BD");

// ==========================================
// BADGE
// ==========================================

const getBadge = (badge) => {
  const badges = {
    "high-demand": {
      label: "High Demand",
      icon: TrendingUp,
    },

    hot: {
      label: "Hot Product",
      icon: Flame,
    },

    "top-selling": {
      label: "Top Selling",
      icon: Trophy,
    },

    none: null,
  };

  return badges[badge] || null;
};

// ==========================================
// TEXT COLOR
// ==========================================

const getReadableTextColor = (hexColor) => {
  const hex = String(hexColor || "")
    .replace("#", "")
    .trim();

  if (
    !/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)
  ) {
    return "#ffffff";
  }

  const fullHex =
    hex.length === 3
      ? hex
          .split("")
          .map((char) => char + char)
          .join("")
      : hex;

  const red = parseInt(fullHex.slice(0, 2), 16);
  const green = parseInt(fullHex.slice(2, 4), 16);
  const blue = parseInt(fullHex.slice(4, 6), 16);

  const luminance =
    (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

  return luminance > 0.58
    ? "#242424"
    : "#ffffff";
};

// ==========================================
// PRODUCT CARD  (Flash Sale design)
// ==========================================

const actionButton =
  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-white shadow-[0_2px_8px_rgba(0,0,0,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md xl:h-9 xl:w-9";

function HotDealProductCard({ item }) {
  const router = useRouter();
  const addToCart = useStore((state) => state.addToCart);
  const product = item?.product;

  const [added, setAdded] = useState(false);
  const [liked, setLiked] = useState(false);
  const [compared, setCompared] = useState(false);

  useEffect(() => {
    if (!added) return;

    const timer = setTimeout(() => setAdded(false), 1500);

    return () => clearTimeout(timer);
  }, [added]);

  if (!product) return null;

  const image = getProductImage(product) || "/placeholder.png";
  const productUrl = product.slug
    ? `/products/${encodeURIComponent(product.slug)}`
    : `/products/${product._id}`;
  const currentPrice = getPrice(product);
  const oldPrice = Number(product.price || 0);
  const discount = getDiscountPercent(product);
  const inStock = product.isActive !== false && getStock(product) > 0;
  const badge = getBadge(item.badge);
  const BadgeIcon = badge?.icon;
  const warranty = product.warranty || product.warrantyPeriod || "";
  const hasVariants =
    Array.isArray(product.variants) && product.variants.length > 0;

  const handleCart = () => {
    if (!inStock) return;

    if (hasVariants) {
      router.push(productUrl);
      return;
    }

    addToCart({ ...product, image });
    setAdded(true);
  };

  const handleWishlist = () => setLiked((prev) => !prev);
  const handleCompare = () => setCompared((prev) => !prev);

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/placeholder.png";
  };

  return (
    <article className="group flex h-full min-h-[360px] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl xl:min-h-[410px]">

      {/* PRODUCT IMAGE SECTION */}

      <div className="relative bg-white">

        <Link href={productUrl} className="relative block">

          {/* TOP BADGES */}

          <div className="absolute left-2 right-2 top-2 z-10 flex items-start justify-between gap-1 xl:left-3 xl:right-3 xl:top-3">

            <div className="flex flex-col items-start gap-1">
              {discount > 0 && (
                <span className="whitespace-nowrap rounded-full bg-[#ff6b70] px-2 py-1 text-[10px] font-bold text-white shadow-md xl:px-3">
                  {discount}% OFF
                </span>
              )}

              {warranty && (
                <span className="rounded-full bg-[#8b673f] px-2 py-1 text-[10px] font-bold text-white shadow-md xl:px-3">
                  {warranty}
                </span>
              )}
            </div>

            {badge && (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#4a2c0f] px-2 py-1 text-[10px] font-bold text-white shadow-md xl:px-3 xl:py-1.5 xl:text-xs">
                {BadgeIcon && (
                  <BadgeIcon size={11} className="text-amber-300" />
                )}
                {badge.label}
              </span>
            )}

          </div>

          {/* PRODUCT IMAGE */}

          <div className="flex h-[190px] items-center justify-center overflow-hidden px-3 pt-9 xl:h-[250px] xl:px-4 xl:h-[260px]">
            <img
              src={image}
              alt={product.name || "Product"}
              loading="lazy"
              onError={handleImageError}
              className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-105"
            />
          </div>

        </Link>

      </div>

      {/* PRODUCT INFORMATION */}

      <div className="relative z-10 flex flex-1 flex-col gap-3 rounded-tl-[26px] bg-[#f7f7f7] px-2.5 pb-4 pt-4 xl:px-4 xl:pb-5">

        {/* FLOATING WISHLIST & COMPARE */}

        <div className="absolute -top-[39px] right-0 z-20 flex h-10 items-center gap-1.5 rounded-tr-[22px] bg-[#f7f7f7] pl-1 pr-2 xl:-top-[43px] xl:h-11 xl:gap-2 xl:rounded-tr-[26px] xl:pl-2 xl:pr-3">

          {/* LEFT CURVE */}

          <svg
            aria-hidden="true"
            viewBox="0 0 44 44"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 right-[calc(100%-1px)] h-10 w-8 fill-[#f7f7f7] xl:h-11 xl:w-11"
          >
            <path d="M0 44 C28 44 18 0 44 0 V44 Z" />
          </svg>

          <button
            type="button"
            onClick={handleWishlist}
            aria-label="Toggle wishlist"
            aria-pressed={liked}
            className={`${actionButton} ${
              liked
                ? "border-red-200 text-red-500"
                : "border-gray-200 text-gray-500 hover:border-red-200 hover:text-red-500"
            }`}
          >
            <Heart size={16} strokeWidth={1.7} fill={liked ? "currentColor" : "none"} />
          </button>

          <button
            type="button"
            onClick={handleCompare}
            aria-label="Toggle compare"
            aria-pressed={compared}
            className={`${actionButton} ${
              compared
                ? "border-[#6b3f0f] text-[#6b3f0f]"
                : "border-gray-200 text-gray-500 hover:border-[#6b3f0f] hover:text-[#6b3f0f]"
            }`}
          >
            <GitCompareArrows size={15} strokeWidth={1.7} />
          </button>

        </div>

        {/* NAME + STOCK */}

        <Link href={productUrl}>
          <p className="line-clamp-2 min-h-[40px] text-[13px] font-medium leading-5 text-gray-700 transition hover:text-[#6b3f0f] xl:text-sm">
            {product.name}{" "}
            <span
              className={`font-bold ${
                inStock ? "text-green-600" : "text-red-500"
              }`}
            >
              {inStock ? "In Stock" : "Out of Stock"}
            </span>
          </p>
        </Link>

        {/* PRICE */}

        <div className="flex min-h-8 flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-extrabold tracking-tight text-gray-950 xl:text-xl">
            ৳ {formatPrice(currentPrice)}
          </span>

          {oldPrice > currentPrice && (
            <del className="text-xs font-medium text-gray-400">
              ৳ {formatPrice(oldPrice)}
            </del>
          )}
        </div>

        {/* ADD TO CART + VIEW DETAILS */}

        <div className="mt-auto grid grid-cols-[1fr_36px] items-center gap-1.5 pt-2 xl:grid-cols-[1fr_46px] xl:gap-2">

          <button
            type="button"
            onClick={handleCart}
            disabled={!inStock}
            className="flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e8d5bd] bg-white px-1 text-[11px] font-semibold text-[#6b3f0f] shadow-sm transition hover:border-[#6b3f0f] hover:bg-[#fff9f1] disabled:cursor-not-allowed disabled:opacity-50 xl:min-h-[45px] xl:gap-2 xl:px-2 xl:text-sm"
          >
            {added ? <Check size={15} /> : <ShoppingBasket size={15} />}
            {added ? "Added" : hasVariants ? "Options" : "Add to Cart"}
          </button>

          <Link
            href={productUrl}
            aria-label="View product details"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition hover:border-[#6b3f0f] hover:text-[#6b3f0f] xl:h-[45px] xl:w-[45px]"
          >
            <Eye size={17} />
          </Link>

        </div>

      </div>

    </article>
  );
}

// ==========================================
// LOADING SKELETON
// ==========================================

function HotDealSkeleton() {
  return (
    <section className="w-full bg-[#222222] py-8 sm:py-10">
      <div className="mx-auto max-w-360 px-4 sm:px-6 md:px-8">
        <div className="mb-6 h-8 w-60 animate-pulse rounded bg-white/20" />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className={`overflow-hidden rounded-2xl bg-white ${
                item > 2 ? "hidden sm:block" : ""
              }`}
            >
              <div className="aspect-square animate-pulse bg-gray-100" />

              <div className="space-y-3 p-3">
                <div className="h-3 animate-pulse rounded bg-gray-100" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-gray-100" />
                <div className="h-10 animate-pulse rounded-lg bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ==========================================
// MAIN HOT DEAL VIEW
// ==========================================

export default function HotDealOfTheDay() {
  const [data, setData] = useState({
    title: "Hot Deal of the Day",
    seeAllLink: "/hot-deals",
    isActive: true,
    backgroundColor: "#222222",
    items: [],
  });

  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // ========================================
  // LOAD PUBLIC DATA
  // GET /api/HotDeal/getPublicHotDeal
  // ========================================

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();

    async function loadHotDeal() {
      try {
        const response = await fetch(
          `${HOT_DEAL_API}/getPublicHotDeal`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
            headers: {
              Accept: "application/json",
            },
          }
        );

        let result;

        try {
          result = await response.json();
        } catch {
          throw new Error("Invalid server response.");
        }

        if (!response.ok || result?.success === false) {
          throw new Error(
            result?.message || "Failed to load Hot Deal."
          );
        }

        if (mounted && result?.data) {
          const section = result.data;

          const backgroundColor =
            /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(
              section.backgroundColor || ""
            )
              ? section.backgroundColor
              : "#222222";

          setData({
            title:
              section.title || "Hot Deal of the Day",

            seeAllLink:
              section.seeAllLink || "/hot-deals",

            isActive:
              section.isActive ?? true,

            backgroundColor,

            items: Array.isArray(section.items)
              ? section.items
              : [],
          });
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("HOT DEAL LOAD ERROR:", error);

          if (mounted) {
            setFailed(true);
          }
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadHotDeal();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  // ========================================
  // FILTER PRODUCTS
  // ========================================

  const items = useMemo(
    () =>
      data.items.filter(
        (item) =>
          item?.product &&
          item.product.isActive !== false
      ),
    [data.items]
  );

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return <HotDealSkeleton />;
  }

  // ========================================
  // VISIBILITY
  // ========================================

  if (
    failed ||
    data.isActive === false ||
    items.length === 0
  ) {
    return null;
  }

  // ========================================
  // TEXT COLOR
  // ========================================

  const textColor = getReadableTextColor(
    data.backgroundColor
  );

  // ========================================
  // TITLE
  // ========================================

  const titleWords = data.title
    .trim()
    .split(/\s+/);

  const highlightedTitle =
    titleWords.length > 2
      ? titleWords.slice(-2).join(" ")
      : "";

  const mainTitle = highlightedTitle
    ? titleWords.slice(0, -2).join(" ")
    : data.title;

  // ========================================
  // RENDER
  // ========================================

  return (
    <section
      className="w-full py-8 sm:py-10 md:py-12"
      style={{
        backgroundColor: data.backgroundColor,
        color: textColor,
      }}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .hot-deal-swiper {
              padding-bottom: 30px !important;
            }

            .hot-deal-swiper .swiper-pagination {
              bottom: 0 !important;
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 5px;
            }

            .hot-deal-swiper .swiper-pagination-bullet {
              width: 8px;
              height: 8px;
              margin: 0 !important;
              border-radius: 999px;
              background: ${textColor};
              opacity: .55;
              transition: all .25s ease;
            }

            .hot-deal-swiper .swiper-pagination-bullet-active {
              width: 27px;
              background: #e6b534;
              opacity: 1;
            }
          `,
        }}
      />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 md:px-8 lg:px-0">

        {/* HEADER */}

        <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6 md:mb-7">
          <h2
            className="text-xl font-extrabold tracking-tight sm:text-2xl md:text-[28px]"
            style={{ color: textColor }}
          >
            {mainTitle}{" "}

            {highlightedTitle && (
              <span className="bg-gradient-to-r from-[#e8d6b8] to-[#c78a4c] bg-clip-text text-transparent">
                {highlightedTitle}
              </span>
            )}
          </h2>

          <Link
            href={data.seeAllLink || "/hot-deals"}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#fffaf1] px-4 text-[11px] font-semibold text-[#29231d] transition hover:bg-[#e9d6bb] sm:h-10 sm:px-5 sm:text-xs"
          >
            See all
            <ArrowRight size={13} />
          </Link>
        </div>

        {/* PRODUCT SLIDER */}

        <Swiper
          modules={[Pagination]}
          slidesPerView={1.55}
          spaceBetween={10}
          watchOverflow
          grabCursor
          pagination={{
            clickable: true,
          }}
          breakpoints={{
            480: {
              slidesPerView: 2,
              spaceBetween: 12,
            },

            640: {
              slidesPerView: 2.5,
              spaceBetween: 12,
            },

            768: {
              slidesPerView: 3,
              spaceBetween: 14,
            },

            1024: {
              slidesPerView: 4,
              spaceBetween: 14,
            },

            1280: {
              slidesPerView: 5,
              spaceBetween: 14,
            },
          }}
          className="hot-deal-swiper"
        >
          {items.map((item, index) => (
            <SwiperSlide
              key={
                item?._id ||
                item?.product?._id ||
                index
              }
              className="!h-auto"
            >
              <HotDealProductCard item={item} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}