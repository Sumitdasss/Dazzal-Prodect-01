
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { Swiper, SwiperSlide } from "swiper/react";

import {
  Navigation,
  Pagination,
  Autoplay,
} from "swiper/modules";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

import useStore from "../../../Data/store";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

const NEW_ARRIVALS_API =
  `${API_BASE}/newArrival/getPublicNewArrivals`;

// ==========================================
// BADGES
// ==========================================

const BADGES = {
  new: "✨ New Arrival",
  hot: "🔥 Hot",
  exclusive: "⭐ Exclusive",
};

// ==========================================
// HELPERS
// ==========================================

const taka = (number) =>
  `৳ ${Number(number || 0).toLocaleString("en-BD")}`;

const getProductUrl = (product) => {
  const slug = product?.slug || product?._id;

  return slug
    ? `/products/${encodeURIComponent(slug)}`
    : "#";
};

const getImage = (image) => {
  if (!image) return "";

  if (typeof image === "string") {
    return image;
  }

  return (
    image.url ||
    image.secure_url ||
    image.src ||
    ""
  );
};

const getProductImage = (product) =>
  getImage(product?.image) ||
  getImage(product?.images?.[0]) ||
  getImage(product?.thumbnail) ||
  "/placeholder.png";

// ==========================================
// STOCK
// ==========================================

const getStock = (product) => {
  if (typeof product?.stock === "number") {
    return product.stock;
  }

  if (typeof product?.inStock === "boolean") {
    return product.inStock ? 1 : 0;
  }

  const variants = Array.isArray(product?.variants)
    ? product.variants
    : [];

  if (variants.length) {
    return variants.reduce(
      (total, variant) =>
        total + Number(variant.stock || 0),
      0
    );
  }

  return 0;
};

// ==========================================
// PRICE
// ==========================================

const getCurrentPrice = (product) => {
  return Number(
    product?.price ||
    product?.discountPrice ||
    0
  );
};

const getOldPrice = (product) => {
  const oldPrice = Number(product?.oldPrice || 0);
  const currentPrice = getCurrentPrice(product);

  if (oldPrice > currentPrice) {
    return oldPrice;
  }

  const price = Number(product?.price || 0);
  const discountPrice = Number(
    product?.discountPrice || 0
  );

  if (
    price > 0 &&
    discountPrice > 0 &&
    discountPrice < price
  ) {
    return price;
  }

  return 0;
};

const getDiscountPercent = (product) => {
  const existingPercent = Number(
    product?.discountPercent || 0
  );

  if (existingPercent > 0) {
    return existingPercent;
  }

  const currentPrice = getCurrentPrice(product);
  const oldPrice = getOldPrice(product);

  if (
    oldPrice > 0 &&
    currentPrice > 0 &&
    currentPrice < oldPrice
  ) {
    return Math.round(
      ((oldPrice - currentPrice) / oldPrice) * 100
    );
  }

  return 0;
};

// ==========================================
// HEX COLOR VALIDATION
// ==========================================

const isValidHex = (value) =>
  /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(
    String(value || "").trim()
  );

// ==========================================
// FETCH API
// ==========================================

const fetchNewArrivals = async (signal) => {
  const response = await fetch(
    NEW_ARRIVALS_API,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      credentials: "include",
      cache: "no-store",
      signal,
    }
  );

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("Invalid server response.");
  }

  if (
    !response.ok ||
    result?.success === false
  ) {
    throw new Error(
      result?.message ||
        "Failed to load New Arrivals."
    );
  }

  return result?.data ?? result;
};

// ==========================================
// PRODUCT SECTION BACKGROUND
// ==========================================

const getProductSectionBackground = (data) => {
  const mode = data?.backgroundMode || "none";

  // NO BACKGROUND
  if (mode === "none") {
    return {};
  }

  // BACKGROUND COLOR
  if (mode === "color") {
    const color = String(
      data?.backgroundColor || ""
    ).trim();

    if (!isValidHex(color)) {
      return {};
    }

    return {
      backgroundColor: color,
    };
  }

  // BACKGROUND IMAGE
  if (
    mode === "image" &&
    data?.backgroundImage
  ) {
    return {
      backgroundImage: `url("${data.backgroundImage}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    };
  }

  return {};
};

// ==========================================
// BANNER ITEM
// ==========================================

function BannerItem({ banner }) {
  const image = getImage(banner?.image);

  if (!image) return null;

  const content = (
    <img
      src={image}
      alt={banner.alt || "New Arrivals banner"}
      loading="lazy"
      className="block aspect-[20/11] w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
    />
  );

  const link = String(
    banner?.link || ""
  ).trim();

  if (!link) {
    return (
      <div className="overflow-hidden rounded-xl">
        {content}
      </div>
    );
  }

  if (/^https?:\/\//i.test(link)) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          banner.alt || "Open banner link"
        }
        className="block overflow-hidden rounded-xl"
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      href={link}
      aria-label={
        banner.alt || "Open banner link"
      }
      className="block overflow-hidden rounded-xl"
    >
      {content}
    </Link>
  );
}

// ==========================================
// BANNERS SWIPER
// ==========================================

function Banners({ list = [] }) {
  if (
    !Array.isArray(list) ||
    list.length === 0
  ) {
    return null;
  }

  return (
    <div className="new-arrivals-banner relative w-full">
      <Swiper
        modules={[
          Navigation,
          Pagination,
          Autoplay,
        ]}
        spaceBetween={16}
        slidesPerView={1}
        navigation={list.length > 1}
        pagination={{
          clickable: true,
        }}
        autoplay={
          list.length > 1
            ? {
                delay: 3500,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }
            : false
        }
        loop={list.length > 1}
        watchOverflow
        breakpoints={{
          640: {
            slidesPerView: 2,
          },
        }}
        className="rounded-xl"
      >
        {list.map((banner, index) => (
          <SwiperSlide
            key={banner._id || index}
          >
            <BannerItem banner={banner} />
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}

// ==========================================
// PRODUCT CARD
// ==========================================

function ProductCard({
  item,
  onAddToCart,
  onWishlist,
  onCompare,
}) {
  const storeAddToCart = useStore(
    (state) => state.addTocart
  );

  const product = item?.product;

  if (!product) return null;

  const productUrl = getProductUrl(product);
  const image = getProductImage(product);

  const currentPrice = getCurrentPrice(product);
  const oldPrice = getOldPrice(product);

  const discountPercent =
    getDiscountPercent(product);

  const stock = getStock(product);
  const inStock = stock > 0;

  const badgeText =
    BADGES[item?.badge] || "";

  const handleAddToCart = () => {
    if (!inStock) return;

    if (typeof onAddToCart === "function") {
      onAddToCart(product);
      return;
    }

    if (typeof storeAddToCart === "function") {
      storeAddToCart(product);
    }
  };

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">

      {/* DISCOUNT BADGE */}

      {discountPercent > 0 && (
        <span className="absolute left-3 top-3 z-10 rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white">
          {discountPercent}% OFF
        </span>
      )}

      {/* NEW ARRIVAL BADGE */}

      {badgeText && (
        <span className="absolute right-3 top-3 z-10 rounded-full bg-amber-950 px-3 py-1 text-xs font-semibold text-white">
          {badgeText}
        </span>
      )}

      {/* PRODUCT IMAGE */}

      <Link
        href={productUrl}
        className="block bg-white px-4 pb-2 pt-14"
      >
        <img
          src={image}
          alt={product.name || "Product"}
          loading="lazy"
          className="h-40 w-full object-contain transition duration-300 group-hover:scale-105"
        />
      </Link>

      {/* OFFICIAL + ACTIONS */}

      <div className="flex min-h-10 items-center justify-between bg-white px-3 pb-2">
        {item?.isOfficial ? (
          <span className="rounded-full bg-green-700 px-4 py-1 text-xs font-bold text-white">
            ✓ Official
          </span>
        ) : (
          <span />
        )}

        <div className="flex gap-2">
          {typeof onWishlist === "function" && (
            <button
              type="button"
              aria-label="Add to wishlist"
              onClick={() => onWishlist(product)}
              className="grid h-8 w-8 place-items-center rounded-full border transition hover:bg-gray-100"
            >
              ♡
            </button>
          )}

          {typeof onCompare === "function" && (
            <button
              type="button"
              aria-label="Compare product"
              onClick={() => onCompare(product)}
              className="grid h-8 w-8 place-items-center rounded-full border transition hover:bg-gray-100"
            >
              ⇄
            </button>
          )}
        </div>
      </div>

      {/* PRODUCT DETAILS */}

      <div className="flex flex-1 flex-col gap-3 bg-gray-100 p-4">

        <Link
          href={productUrl}
          className="text-sm text-gray-700 transition hover:text-amber-800"
        >
          <span className="line-clamp-2 font-medium">
            {product.name}
          </span>

          <span
            className={`mt-1 block text-xs font-semibold ${
              inStock
                ? "text-green-600"
                : "text-red-600"
            }`}
          >
            {inStock
              ? "In Stock"
              : "Out of Stock"}
          </span>
        </Link>

        {/* PRICE */}

        <div className="mt-auto">
          <p className="font-bold text-gray-900">
            {taka(currentPrice)}

            {oldPrice > currentPrice && (
              <del className="ml-2 text-xs font-normal text-gray-400">
                {taka(oldPrice)}
              </del>
            )}
          </p>
        </div>

        {/* ACTION BUTTONS */}

        <div className="flex gap-2">
          <button
            type="button"
            disabled={!inStock}
            onClick={handleAddToCart}
            className="flex-1 rounded-xl border border-amber-200 bg-white py-2 text-sm font-semibold text-amber-900 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            🛒 Add to Cart
          </button>

          <Link
            href={productUrl}
            aria-label="View product"
            className="grid h-10 w-10 place-items-center rounded-full border bg-white transition hover:bg-gray-50"
          >
            👁
          </Link>
        </div>
      </div>
    </article>
  );
}

// ==========================================
// PRODUCT SKELETON
// ==========================================

function ProductSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
      <div className="aspect-square animate-pulse bg-gray-100" />

      <div className="space-y-3 p-4">
        <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-gray-100" />
        <div className="h-9 animate-pulse rounded-lg bg-gray-100" />
      </div>
    </div>
  );
}

// ==========================================
// LOADING SECTION
// ==========================================

function NewArrivalsSkeleton() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <ProductSkeleton key={index} />
        ))}
      </div>
    </section>
  );
}

// ==========================================
// MAIN NEW ARRIVALS SECTION
// ==========================================

export default function NewArrivalsSection({
  onAddToCart,
  onWishlist,
  onCompare,
}) {
  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ========================================
  // LOAD NEW ARRIVALS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let cancelled = false;

    const loadNewArrivals = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetchNewArrivals(
          controller.signal
        );

        if (cancelled) return;

        const items = Array.isArray(response?.items)
          ? response.items.filter(
              (item) => item?.product
            )
          : [];

        const banners = Array.isArray(response?.banners)
          ? response.banners.filter(
              (banner) =>
                banner?.image &&
                banner?.isActive !== false
            )
          : [];

        setData({
          ...response,

          items,
          banners,

          backgroundMode:
            response?.backgroundMode || "none",

          backgroundColor:
            response?.backgroundColor || "",

          backgroundImage:
            response?.backgroundImage || "",
        });
      } catch (err) {
        if (
          !cancelled &&
          err.name !== "AbortError"
        ) {
          console.error(
            "NEW ARRIVALS FETCH ERROR:",
            err
          );

          setError(
            err?.message ||
              "Failed to load New Arrivals."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadNewArrivals();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  // ========================================
  // BANNER POSITION
  // ========================================

  const banners = data?.banners || [];

  const topBanners = useMemo(
    () =>
      banners.filter(
        (banner) =>
          banner.position === "top"
      ),
    [banners]
  );

  const bottomBanners = useMemo(
    () =>
      banners.filter(
        (banner) =>
          banner.position === "bottom"
      ),
    [banners]
  );

  // ========================================
  // PRODUCT SECTION BACKGROUND
  // ========================================

  const productBackgroundStyle = useMemo(
    () => getProductSectionBackground(data),
    [
      data?.backgroundMode,
      data?.backgroundColor,
      data?.backgroundImage,
    ]
  );

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return <NewArrivalsSkeleton />;
  }

  // ========================================
  // ERROR
  // ========================================

  if (error) {
    console.error(
      "New Arrivals section:",
      error
    );

    return null;
  }

  if (!data) return null;

  // ========================================
  // SECTION VISIBILITY
  // ========================================

  if (data.isActive === false) {
    return null;
  }

  const hasProducts =
    data.items.length > 0;

  const hasTopBanners =
    topBanners.length > 0;

  const hasBottomBanners =
    bottomBanners.length > 0;

  if (
    !hasProducts &&
    !hasTopBanners &&
    !hasBottomBanners
  ) {
    return null;
  }

  // ========================================
  // MAIN RENDER
  // ========================================

  return (
    <>
      {/* ==================================
          TOP BANNERS
          No Product Background Here
      ================================== */}

      {hasTopBanners && (
        <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-5 md:px-6 lg:px-8">
          <Banners list={topBanners} />
        </div>
      )}

      {/* ==================================
          PRODUCT SECTION
          Background applies ONLY here
      ================================== */}

      {hasProducts && (
        <section
          className="w-full transition-colors duration-300"
          style={productBackgroundStyle}
        >
          <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-7 sm:px-5 sm:py-8 md:px-6 lg:px-8">

            {/* SECTION HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="bg-gradient-to-r from-gray-800 to-amber-600 bg-clip-text text-2xl font-bold text-transparent sm:text-3xl">
                  {data.title || "New Arrivals"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Discover our latest products.
                </p>
              </div>

              {data.seeAllLink && (
                <Link
                  href={data.seeAllLink}
                  className="rounded-lg bg-orange-50 px-4 py-2 text-sm font-semibold text-amber-900 transition hover:bg-orange-100"
                >
                  See All →
                </Link>
              )}
            </div>

            {/* PRODUCT SWIPER */}

            <div className="new-arrivals-products relative">
              <Swiper
                modules={[
                  Navigation,
                  Pagination,
                ]}
                spaceBetween={12}
                slidesPerView={2}
                navigation
                pagination={{
                  clickable: true,
                  dynamicBullets: true,
                }}
                watchOverflow
                breakpoints={{
                  480: {
                    slidesPerView: 2,
                    spaceBetween: 14,
                  },

                  640: {
                    slidesPerView: 3,
                    spaceBetween: 16,
                  },

                  768: {
                    slidesPerView: 4,
                    spaceBetween: 16,
                  },

                  1024: {
                    slidesPerView: 5,
                    spaceBetween: 18,
                  },

                  1280: {
                    slidesPerView: 6,
                    spaceBetween: 20,
                  },
                }}
                className="!pb-12"
              >
                {data.items.map((item, index) => (
                  <SwiperSlide
                    key={
                      item?._id ||
                      item?.product?._id ||
                      index
                    }
                    className="!h-auto"
                  >
                    <ProductCard
                      item={item}
                      onAddToCart={onAddToCart}
                      onWishlist={onWishlist}
                      onCompare={onCompare}
                    />
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          </div>
        </section>
      )}

      {/* ==================================
          BOTTOM BANNERS
          No Product Background Here
      ================================== */}

      {hasBottomBanners && (
        <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-5 md:px-6 lg:px-8">
          <Banners list={bottomBanners} />
        </div>
      )}

      {/* ==================================
          SWIPER STYLES
      ================================== */}

      <style jsx global>{`
        .new-arrivals-products .swiper-button-next,
        .new-arrivals-products .swiper-button-prev,
        .new-arrivals-banner .swiper-button-next,
        .new-arrivals-banner .swiper-button-prev {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: white;
          color: #78350f;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.12);
        }

        .new-arrivals-products .swiper-button-next:after,
        .new-arrivals-products .swiper-button-prev:after,
        .new-arrivals-banner .swiper-button-next:after,
        .new-arrivals-banner .swiper-button-prev:after {
          font-size: 14px;
          font-weight: 900;
        }

        .new-arrivals-products .swiper-pagination-bullet-active,
        .new-arrivals-banner .swiper-pagination-bullet-active {
          background: #92400e;
        }

        .new-arrivals-products .swiper-button-disabled,
        .new-arrivals-banner .swiper-button-disabled {
          opacity: 0.25;
        }
      `}</style>
    </>
  );
}
