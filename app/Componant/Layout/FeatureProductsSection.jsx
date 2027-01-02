"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
  Heart,
  GitCompareArrows,
  ShoppingBasket,
  Check,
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
// PRODUCT CARD  (Flash Sale design)
// ==========================================

const actionButton =
  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-white shadow-[0_2px_8px_rgba(0,0,0,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md xl:h-9 xl:w-9";

function FeatureProductCard({
  item,
  onAddToCart,
  onWishlist,
  onCompare,
}) {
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

  const image = getProductImage(product);
  const productUrl = getProductUrl(product);
  const currentPrice = getCurrentPrice(product);
  const oldPrice = getOldPrice(product);
  const discount = getDiscountPercent(product);
  const inStock = getProductStock(product) > 0;
  const badge = BADGES[item?.badge];
  const BadgeIcon = badge?.icon;
  const hasVariants =
    Array.isArray(product.variants) && product.variants.length > 0;

  const handleCart = () => {
    if (!inStock) return;

    if (typeof onAddToCart === "function") {
      onAddToCart(product);
    } else if (hasVariants) {
      router.push(productUrl);
      return;
    } else {
      addToCart({ ...product, image });
    }

    setAdded(true);
  };

  const handleWishlist = () => {
    setLiked((prev) => !prev);
    onWishlist?.(product);
  };

  const handleCompare = () => {
    setCompared((prev) => !prev);
    onCompare?.(product);
  };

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

              {item.isOfficial && (
                <span className="rounded-full bg-green-700 px-2 py-1 text-[10px] font-bold text-white shadow-md xl:px-3">
                  Official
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
            {taka(currentPrice)}
          </span>

          {oldPrice > currentPrice && (
            <del className="text-xs font-medium text-gray-400">
              {taka(oldPrice)}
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
          <div className="mx-auto w-full max-w-360 px-3 py-6 sm:px-5 sm:py-8 md:px-6 lg:px-0">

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