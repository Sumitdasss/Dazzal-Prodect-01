
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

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
// PRODUCT CARD
// ==========================================

function HotDealProductCard({ item }) {
  const product = item?.product;

  const addTocart = useStore(
    (state) => state.addTocart
  );

  const [liked, setLiked] = useState(false);
  const [compared, setCompared] = useState(false);

  if (!product) return null;

  const image = getProductImage(product);
  const price = getPrice(product);
  const oldPrice = Number(product?.price || 0);

  const discountPercent =
    getDiscountPercent(product);

  const stock = getStock(product);

  const inStock =
    product.isActive !== false &&
    stock > 0;

  const badge = getBadge(item.badge);
  const BadgeIcon = badge?.icon;

  const productHref = product.slug
    ? `/products/${encodeURIComponent(product.slug)}`
    : product._id
      ? `/products/${product._id}`
      : "#";

  // ========================================
  // ADD TO CART
  // ========================================

  const handleAddToCart = () => {
    if (
      !inStock ||
      typeof addTocart !== "function"
    ) {
      return;
    }

    addTocart(product);
  };

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[18px] border border-white/80 bg-white shadow-[0_3px_12px_rgba(0,0,0,0.10)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.18)]">

      {/* IMAGE AREA */}

      <div className="relative bg-white">
        <Link
          href={productHref}
          className="block"
        >
          <div className="relative flex aspect-[1.08/1] items-center justify-center overflow-hidden bg-white px-3 pb-3 pt-9 sm:pt-10">
            {image ? (
              <img
                src={image}
                alt={product.name || "Product"}
                loading="lazy"
                className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="text-xs text-gray-400">
                No Product Image
              </div>
            )}
          </div>
        </Link>

        {/* DISCOUNT */}

        {discountPercent > 0 && (
          <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-[#f47783] px-2.5 py-1 text-[9px] font-extrabold text-white shadow-sm sm:text-[10px]">
            {discountPercent}%
          </span>
        )}

        {/* BADGE */}

        {badge && (
          <span className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-[#422a10] px-2.5 py-1 text-[9px] font-bold text-white shadow-sm sm:text-[10px]">
            {BadgeIcon && (
              <BadgeIcon
                size={11}
                className="text-amber-300"
              />
            )}
            {badge.label}
          </span>
        )}

        {/* WARRANTY */}

        {(product.warranty || product.warrantyPeriod) && (
          <span className="absolute bottom-3 left-2.5 rounded bg-[#8b673f] px-1.5 py-0.5 text-[8px] font-semibold text-white">
            {product.warranty || product.warrantyPeriod}
          </span>
        )}

        {/* WISHLIST + COMPARE */}

        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">

          <button
            type="button"
            aria-label={
              liked
                ? "Remove from wishlist"
                : "Add to wishlist"
            }
            aria-pressed={liked}
            onClick={() =>
              setLiked((previous) => !previous)
            }
            className={`flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition ${
              liked
                ? "border-red-200 bg-red-50 text-red-500"
                : "border-gray-100 bg-white text-gray-500 hover:text-red-500"
            }`}
          >
            <Heart
              size={15}
              fill={liked ? "currentColor" : "none"}
            />
          </button>

          <button
            type="button"
            aria-label={
              compared
                ? "Remove comparison selection"
                : "Compare product"
            }
            aria-pressed={compared}
            onClick={() =>
              setCompared((previous) => !previous)
            }
            className={`flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition ${
              compared
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : "border-gray-100 bg-white text-gray-500 hover:text-amber-700"
            }`}
          >
            {compared ? (
              <Check size={15} />
            ) : (
              <GitCompareArrows size={15} />
            )}
          </button>
        </div>
      </div>

      {/* PRODUCT DETAILS */}

      <div className="flex flex-1 flex-col bg-[#f7f7f7] p-3">

        {/* NAME + STOCK */}

        <Link
          href={productHref}
          className="block min-h-[43px]"
        >
          <h3 className="line-clamp-2 text-[11px] font-medium leading-[1.65] text-[#333333] transition-colors hover:text-[#6b3b0a] sm:text-[13px]">
            {product.name || "Unnamed Product"}

            {inStock && (
              <span className="ml-1 font-semibold text-green-700">
                In Stock
              </span>
            )}
          </h3>
        </Link>

        {!inStock && (
          <span className="mt-1 text-[9px] font-semibold text-red-500">
            Out of Stock
          </span>
        )}

        {/* PRICE */}

        <div className="mt-2 flex min-h-[30px] flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-[15px] font-extrabold text-[#252525]">
            ৳ {formatPrice(price)}
          </span>

          {oldPrice > price && (
            <span className="text-[10px] font-medium text-gray-400 line-through">
              ৳ {formatPrice(oldPrice)}
            </span>
          )}
        </div>

        {/* ACTIONS */}

        <div className="mt-auto flex items-center gap-2 pt-3">
          <button
            type="button"
            disabled={
              !inStock ||
              typeof addTocart !== "function"
            }
            onClick={handleAddToCart}
            className="flex h-[42px] min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border border-[#ead5b8] bg-white px-2 text-[10px] font-semibold text-[#654016] shadow-[0_2px_8px_rgba(107,59,10,0.08)] transition hover:border-[#c9a27a] hover:bg-[#fffaf3] active:scale-[0.98] disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 sm:text-xs"
          >
            <ShoppingBasket size={15} />
            {inStock ? "Add to Cart" : "Discontinued"}
          </button>

          <Link
            href={productHref}
            title="View Product"
            aria-label={`View ${product.name || "product"}`}
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 shadow-sm transition hover:border-[#c9a27a] hover:text-[#6b3b0a]"
          >
            <Eye size={16} />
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
              className="h-auto"
            >
              <HotDealProductCard item={item} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}
