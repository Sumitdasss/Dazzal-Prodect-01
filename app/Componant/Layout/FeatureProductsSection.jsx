
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { Swiper, SwiperSlide } from "swiper/react";
import {
  Navigation,
  Pagination,
  Autoplay,
} from "swiper/modules";

import {
  ArrowRight,
  Eye,
  Flame,
  Image as ImageIcon,
  ShoppingCart,
  TrendingUp,
  Trophy,
} from "lucide-react";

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

const FEATURE_API =
  `${API_BASE}/FeatureProduct/getPublicFeatureProducts`;

// ==========================================
// HELPERS
// ==========================================

const taka = (number) =>
  `৳ ${Number(number || 0).toLocaleString("en-BD")}`;

const getImage = (image) => {
  if (!image) return "";

  if (typeof image === "string") {
    return image;
  }

  return (
    image.url ||
    image.secure_url ||
    image.src ||
    image.image ||
    ""
  );
};

const getProductImage = (product) =>
  getImage(product?.image) ||
  getImage(product?.images?.[0]) ||
  getImage(product?.thumbnail) ||
  "/placeholder.png";

const getProductUrl = (product) => {
  const slug = product?.slug || product?._id;

  return slug
    ? `/products/${encodeURIComponent(slug)}`
    : "#";
};

// ==========================================
// STOCK
// ==========================================

const getProductStock = (product) => {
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

  if (typeof product?.stock === "number") {
    return product.stock;
  }

  if (typeof product?.inStock === "boolean") {
    return product.inStock ? 1 : 0;
  }

  return 0;
};

// ==========================================
// PRICE
// ==========================================

const getCurrentPrice = (product) => {
  const price = Number(product?.price || 0);
  const discountPrice = Number(
    product?.discountPrice || 0
  );

  if (
    discountPrice > 0 &&
    price > 0 &&
    discountPrice < price
  ) {
    return discountPrice;
  }

  return price;
};

const getOldPrice = (product) => {
  const currentPrice = getCurrentPrice(product);

  const oldPrice = Number(product?.oldPrice || 0);

  if (oldPrice > currentPrice) {
    return oldPrice;
  }

  const price = Number(product?.price || 0);
  const discountPrice = Number(
    product?.discountPrice || 0
  );

  if (
    discountPrice > 0 &&
    price > discountPrice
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
// PRODUCT BACKGROUND
// Only product section gets this background
// ==========================================

const getProductBackgroundStyle = (data) => {
  const mode = data?.backgroundMode || "none";

  if (mode === "color") {
    const color = String(
      data?.backgroundColor || ""
    ).trim();

    const validColor =
      /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color);

    if (!validColor) return {};

    return {
      backgroundColor: color,
    };
  }

  if (
    mode === "image" &&
    data?.backgroundImage
  ) {
    const image = getImage(data.backgroundImage);

    if (!image) return {};

    return {
      backgroundImage: `url("${image}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    };
  }

  return {};
};

// ==========================================
// BADGES
// ==========================================

const BADGES = {
  hot: {
    label: "Hot Product",
    icon: Flame,
  },

  "top-selling": {
    label: "Top Selling",
    icon: Trophy,
  },

  "high-demand": {
    label: "High Demand",
    icon: TrendingUp,
  },
};

// ==========================================
// FETCH FEATURE PRODUCTS
// ==========================================

async function fetchFeatureProducts(signal) {
  const response = await fetch(FEATURE_API, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    credentials: "include",
    cache: "no-store",
    signal,
  });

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
      "Failed to load Feature Products."
    );
  }

  return result?.data ?? result;
}

// ==========================================
// BANNER ITEM
// ==========================================

function BannerItem({ banner, index }) {
  const image = getImage(banner?.image);

  if (!image) return null;

  const link = String(
    banner?.link || ""
  ).trim();

  const content = (
    <>
      <img
        src={image}
        alt={
          banner?.alt ||
          `Feature Products Banner ${index + 1}`
        }
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />

      {/* SUBTLE OVERLAY */}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100" />

      {/* LINK ICON */}

      {link && (
        <span className="absolute bottom-2.5 right-2.5 flex h-8 w-8 translate-y-1 items-center justify-center rounded-full bg-white text-[#6b3b0a] opacity-0 shadow-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:bottom-3 sm:right-3 sm:h-9 sm:w-9">
          <ArrowRight size={15} />
        </span>
      )}
    </>
  );

  const className =
    "group relative block h-full w-full overflow-hidden rounded-xl bg-gray-100 shadow-sm ring-1 ring-black/[0.04]";

  if (!link) {
    return (
      <div className={className}>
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
          banner?.alt ||
          `Open banner ${index + 1}`
        }
        className={className}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      href={link}
      aria-label={
        banner?.alt ||
        `Open banner ${index + 1}`
      }
      className={className}
    >
      {content}
    </Link>
  );
}

// ==========================================
// BANNER SECTION
// REDUCED HEIGHT + RESPONSIVE WIDE DESIGN
// ==========================================

function FeatureBanners({ banners = [] }) {
  const list = Array.isArray(banners)
    ? banners
        .filter(
          (banner) =>
            banner?.image &&
            banner?.isActive !== false
        )
        .sort(
          (a, b) =>
            Number(a.sortOrder || 0) -
            Number(b.sortOrder || 0)
        )
        .slice(0, 2)
    : [];

  if (!list.length) return null;

  return (
    <section className="mx-auto w-full max-w-[1440px] px-3 py-3 sm:px-5 sm:py-4 md:px-6 lg:px-8">
      <div
        className={`grid grid-cols-1 gap-3 sm:gap-4 ${
          list.length > 1
            ? "md:grid-cols-[2fr_1fr]"
            : "grid-cols-1"
        }`}
      >
        {list.map((banner, index) => (
          <div
            key={banner?._id || index}
            className="h-[128px] min-w-0 sm:h-[160px] md:h-[192px] lg:h-[650px]"
          >
            <BannerItem
              banner={banner}
              index={index}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

// ==========================================
// PRODUCT CARD
// ==========================================

function FeatureProductCard({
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

  const image = getProductImage(product);
  const productUrl = getProductUrl(product);

  const currentPrice = getCurrentPrice(product);
  const oldPrice = getOldPrice(product);

  const discountPercent =
    getDiscountPercent(product);

  const stock = getProductStock(product);
  const inStock = stock > 0;

  const badge = BADGES[item?.badge];
  const BadgeIcon = badge?.icon;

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
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#eee9e3] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#d7c1a8] hover:shadow-[0_15px_35px_rgba(107,59,10,0.12)]">

      {/* IMAGE */}

      <Link
        href={productUrl}
        className="relative block overflow-hidden bg-white"
      >
        <div className="relative flex aspect-square items-center justify-center overflow-hidden p-3 sm:p-4">

          {image ? (
            <img
              src={image}
              alt={product.name || "Product"}
              loading="lazy"
              className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400">
              <ImageIcon size={32} />

              <span className="mt-2 text-xs">
                No Image Available
              </span>
            </div>
          )}

          {/* DISCOUNT */}

          {discountPercent > 0 && (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-[#f87171] px-2.5 py-1 text-[9px] font-extrabold text-white shadow-sm sm:left-3 sm:top-3 sm:text-[10px]">
              {discountPercent}% OFF
            </span>
          )}

          {/* PRODUCT BADGE */}

          {badge && (
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#4a2a08] px-2.5 py-1 text-[8px] font-bold text-white shadow-sm sm:right-3 sm:top-3 sm:text-[9px]">
              {BadgeIcon && <BadgeIcon size={10} />}
              {badge.label}
            </span>
          )}

          {/* OUT OF STOCK */}

          {!inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/65 backdrop-blur-[1px]">
              <span className="rounded-full bg-gray-900 px-4 py-2 text-[10px] font-bold uppercase tracking-wide text-white">
                Out of Stock
              </span>
            </div>
          )}

          {/* VIEW PRODUCT */}

          <span className="absolute bottom-3 right-3 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full bg-white text-[#6b3b0a] opacity-0 shadow-md transition-all group-hover:translate-y-0 group-hover:opacity-100">
            <Eye size={16} />
          </span>
        </div>
      </Link>

      {/* OFFICIAL + ACTIONS */}

      <div className="flex min-h-10 items-center justify-between bg-white px-3 pb-2">
        {item?.isOfficial ? (
          <span className="rounded-full bg-emerald-700 px-2.5 py-1 text-[8px] font-extrabold text-white sm:text-[9px]">
            ✓ OFFICIAL
          </span>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-1.5">
          {typeof onWishlist === "function" && (
            <button
              type="button"
              aria-label="Add to wishlist"
              onClick={() => onWishlist(product)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition hover:border-red-200 hover:text-red-500"
            >
              ♡
            </button>
          )}

          {typeof onCompare === "function" && (
            <button
              type="button"
              aria-label="Compare product"
              onClick={() => onCompare(product)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition hover:border-amber-300 hover:text-amber-800"
            >
              ⇄
            </button>
          )}
        </div>
      </div>

      {/* DETAILS */}

      <div className="flex flex-1 flex-col bg-[#f7f7f7] p-3 sm:p-3.5">
        <Link
          href={productUrl}
          className="min-h-[38px] text-[11px] font-medium leading-relaxed text-gray-700 transition hover:text-[#6b3b0a] sm:text-xs"
        >
          <span className="line-clamp-2">
            {product.name || "Unnamed Product"}
          </span>
        </Link>

        {/* STOCK */}

        <div className="mt-1">
          {inStock ? (
            <span className="text-[10px] font-semibold text-green-600 sm:text-[11px]">
              In Stock
            </span>
          ) : (
            <span className="text-[10px] font-semibold text-red-500 sm:text-[11px]">
              Out of Stock
            </span>
          )}
        </div>

        {/* PRICE */}

        <div className="mt-2 min-h-7">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-sm font-extrabold text-gray-900 sm:text-base">
              {taka(currentPrice)}
            </span>

            {oldPrice > currentPrice && (
              <del className="text-[10px] text-gray-400 sm:text-xs">
                {taka(oldPrice)}
              </del>
            )}
          </div>
        </div>

        {/* ACTIONS */}

        <div className="mt-auto flex items-center gap-2 pt-3">
          <button
            type="button"
            disabled={!inStock}
            onClick={handleAddToCart}
            className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#e8c99e] bg-white px-2 py-2.5 text-[10px] font-bold text-[#6b3b0a] shadow-sm transition hover:bg-[#fff8ef] disabled:cursor-not-allowed disabled:opacity-40 sm:text-xs"
          >
            <ShoppingCart size={13} />

            {inStock ? "Add to Cart" : "Unavailable"}
          </button>

          <Link
            href={productUrl}
            title="View Product"
            aria-label={`View ${product.name || "product"}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition hover:border-[#6b3b0a] hover:text-[#6b3b0a]"
          >
            <Eye size={15} />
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
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
      <div className="aspect-square animate-pulse bg-gray-100" />

      <div className="space-y-3 p-3">
        <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-gray-100" />
        <div className="h-8 animate-pulse rounded-lg bg-gray-100" />
      </div>
    </div>
  );
}

// ==========================================
// LOADING SKELETON
// ==========================================

function FeatureProductsSkeleton() {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-5 md:px-6 lg:px-8">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <div className="h-7 w-44 animate-pulse rounded bg-gray-200" />

          <div className="mt-2 h-3 w-36 animate-pulse rounded bg-gray-100" />
        </div>

        <div className="h-9 w-20 animate-pulse rounded-lg bg-gray-100" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {[1, 2, 3, 4, 5].map((number) => (
          <ProductSkeleton key={number} />
        ))}
      </div>
    </section>
  );
}

// ==========================================
// MAIN FEATURE PRODUCTS SECTION
// ==========================================

export default function FeatureProductsSection({
  onAddToCart,
  onWishlist,
  onCompare,
}) {
  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ========================================
  // LOAD DATA
  // ========================================

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetchFeatureProducts(
          controller.signal
        );

        if (cancelled) return;

        const items = Array.isArray(response?.items)
          ? response.items.filter(
              (item) => item?.product
            )
          : [];

        const banners = Array.isArray(response?.banners)
          ? response.banners
              .filter(
                (banner) =>
                  banner?.image &&
                  banner?.isActive !== false
              )
              .sort(
                (a, b) =>
                  Number(a.sortOrder || 0) -
                  Number(b.sortOrder || 0)
              )
              .slice(0, 2)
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
            "FEATURE PRODUCTS ERROR:",
            err
          );

          setError(
            err?.message ||
            "Failed to load Feature Products."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  // ========================================
  // PRODUCT BACKGROUND
  // ========================================

  const productBackgroundStyle = useMemo(
    () => getProductBackgroundStyle(data),
    [
      data?.backgroundMode,
      data?.backgroundColor,
      data?.backgroundImage,
    ]
  );

  // ========================================
  // BANNER POSITIONS
  // ========================================

  const banners = data?.banners || [];

  const topBanners = useMemo(
    () =>
      banners.filter(
        (banner) =>
          banner?.position === "top" &&
          banner?.isActive !== false
      ),
    [banners]
  );

  const bottomBanners = useMemo(
    () =>
      banners.filter(
        (banner) =>
          banner?.position !== "top" &&
          banner?.isActive !== false
      ),
    [banners]
  );

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return <FeatureProductsSkeleton />;
  }

  if (error) {
    console.error("Feature Products:", error);
    return null;
  }

  if (!data || data.isActive === false) {
    return null;
  }

  const items = Array.isArray(data.items)
    ? data.items
    : [];

  const hasProducts = items.length > 0;
  const hasTopBanners = topBanners.length > 0;
  const hasBottomBanners = bottomBanners.length > 0;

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
          Outside product background
      ================================== */}

      {hasTopBanners && (
        <FeatureBanners banners={topBanners} />
      )}

      {/* ==================================
          PRODUCT SECTION
          Background only applies here
      ================================== */}

      {hasProducts && (
        <section
          className="w-full transition-colors duration-300"
          style={productBackgroundStyle}
        >
          <div className="mx-auto w-full max-w-[1440px] px-3 py-6 sm:px-5 sm:py-8 md:px-6 lg:px-8">

            {/* HEADER */}

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
              <div>
                <h2 className="bg-gradient-to-r from-[#24201c] to-[#b98750] bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
                  {data.title || "Feature Products"}
                </h2>

                <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                  Discover our featured products.
                </p>
              </div>

              {data.seeAllLink && (
                <Link
                  href={data.seeAllLink}
                  className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#6b3b0a] shadow-sm transition hover:bg-[#6b3b0a] hover:text-white"
                >
                  See all

                  <ArrowRight
                    size={14}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </Link>
              )}
            </div>

            {/* PRODUCT SLIDER */}

            <div className="feature-products-swiper relative">
              <Swiper
                modules={[
                  Navigation,
                  Pagination,
                  Autoplay,
                ]}
                spaceBetween={12}
                slidesPerView={2}
                navigation
                pagination={{
                  clickable: true,
                  dynamicBullets: true,
                }}
                autoplay={{
                  delay: 4500,
                  disableOnInteraction: false,
                  pauseOnMouseEnter: true,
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
                    slidesPerView: 5,
                    spaceBetween: 20,
                  },
                }}
                className="!pb-12"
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
                    <FeatureProductCard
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
          Outside product background
      ================================== */}

      {hasBottomBanners && (
        <FeatureBanners banners={bottomBanners} />
      )}

      {/* ==================================
          SWIPER STYLES
      ================================== */}

      <style jsx global>{`
        .feature-products-swiper .swiper-button-next,
        .feature-products-swiper .swiper-button-prev {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: white;
          color: #6b3b0a;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.12);
        }

        .feature-products-swiper .swiper-button-next:after,
        .feature-products-swiper .swiper-button-prev:after {
          font-size: 13px;
          font-weight: 900;
        }

        .feature-products-swiper .swiper-pagination-bullet-active {
          background: #92400e;
        }

        .feature-products-swiper .swiper-button-disabled {
          opacity: 0.25;
        }
      `}</style>
    </>
  );
}
