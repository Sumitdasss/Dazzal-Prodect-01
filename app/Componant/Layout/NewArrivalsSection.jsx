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

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

import useStore from "../../../Data/store";

import {
  ArrowRight,
  Eye,
  Heart,
  GitCompareArrows,
  ShoppingBasket,
  Check,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

const NEW_ARRIVALS_API = `${API_BASE}/newArrival/getPublicNewArrivals`;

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
  return slug ? `/products/${encodeURIComponent(slug)}` : "#";
};

const getImage = (image) => {
  if (!image) return "";
  if (typeof image === "string") return image;
  return image.url || image.secure_url || image.src || image.image || "";
};

const getProductImage = (product) => {
  const image =
    product?.images?.[0] || product?.image || product?.thumbnail || "";
  return getImage(image) || "/placeholder.png";
};

const getStock = (product) => {
  const variants = Array.isArray(product?.variants) ? product.variants : [];

  if (variants.length) {
    return variants.reduce(
      (total, variant) => total + Number(variant?.stock || 0),
      0
    );
  }

  if (typeof product?.stock === "number") return product.stock;
  if (typeof product?.inStock === "boolean") return product.inStock ? 1 : 0;
  return 0;
};

const getCurrentPrice = (product) => {
  const price = Number(product?.price || 0);
  const discountPrice = Number(product?.discountPrice || 0);

  return discountPrice > 0 && price > 0 && discountPrice < price
    ? discountPrice
    : price || discountPrice || 0;
};

const getOldPrice = (product) => {
  const currentPrice = getCurrentPrice(product);
  const oldPrice = Number(product?.oldPrice || 0);

  if (oldPrice > currentPrice) return oldPrice;

  const price = Number(product?.price || 0);
  if (price > currentPrice && currentPrice > 0) return price;

  return 0;
};

const getDiscountPercent = (product) => {
  const price = getOldPrice(product);
  const currentPrice = getCurrentPrice(product);

  if (price > 0 && currentPrice > 0 && currentPrice < price) {
    return Math.round(((price - currentPrice) / price) * 100);
  }

  return (
    Number(product?.discountPercent) ||
    Number(product?.discountPercentage) ||
    0
  );
};

const isValidHex = (value) =>
  /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(value || "").trim());

// ==========================================
// FETCH API
// ==========================================

const fetchNewArrivals = async (signal) => {
  const response = await fetch(NEW_ARRIVALS_API, {
    method: "GET",
    headers: { Accept: "application/json" },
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

  if (!response.ok || result?.success === false) {
    throw new Error(result?.message || "Failed to load New Arrivals.");
  }

  return result?.data ?? result;
};

// ==========================================
// PRODUCT SECTION BACKGROUND
// ==========================================

const getProductSectionBackground = (data) => {
  const mode = data?.backgroundMode || "none";

  if (mode === "none") return {};

  if (mode === "color") {
    const color = String(data?.backgroundColor || "").trim();
    if (!isValidHex(color)) return {};
    return { backgroundColor: color };
  }

  if (mode === "image" && data?.backgroundImage) {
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
// BANNER ITEM
// ==========================================

function BannerItem({ banner }) {
  const image = getImage(banner?.image);
  if (!image) return null;

  const link = String(banner?.link || "").trim();

  const content = (
    <img
      src={image}
      alt={banner?.alt || "New Arrivals banner"}
      loading="lazy"
      className="block aspect-[20/11] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
    />
  );

  const className = "group block overflow-hidden rounded-xl";

  if (!link) {
    return <div className={className}>{content}</div>;
  }

  if (/^https?:\/\//i.test(link)) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={banner?.alt || "Open banner link"}
        className={className}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      href={link}
      aria-label={banner?.alt || "Open banner link"}
      className={className}
    >
      {content}
    </Link>
  );
}

// ==========================================
// BANNERS SWIPER
// ==========================================

function Banners({ list = [] }) {
  if (!Array.isArray(list) || list.length === 0) return null;

  return (
    <div className="new-arrivals-banner relative w-full">
      <Swiper
        modules={[Navigation, Pagination, Autoplay]}
        spaceBetween={16}
        slidesPerView={1}
        navigation={list.length > 1}
        pagination={{ clickable: true }}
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
          640: { slidesPerView: 2 },
        }}
        className="rounded-xl"
      >
        {list.map((banner, index) => (
          <SwiperSlide key={banner?._id || index}>
            <BannerItem banner={banner} />
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}

// ==========================================
// PRODUCT CARD  (Flash Sale design)
// ==========================================

const actionButton =
  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-white shadow-[0_2px_8px_rgba(0,0,0,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md xl:h-9 xl:w-9";

function ProductCard({ item, onAddToCart, onWishlist, onCompare }) {
  const router = useRouter();
  const storeAddToCart = useStore((state) => state.addToCart);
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
  const inStock = product.isActive !== false && getStock(product) > 0;
  const badgeText = BADGES[item?.badge] || "";
  const warranty = product.warranty || product.warrantyPeriod;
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
      storeAddToCart({ ...product, image });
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

              {(warranty || product.carePlus) && (
                <span className="rounded-full bg-[#8b673f] px-2 py-1 text-[10px] font-bold text-white shadow-md xl:px-3">
                  Care+ {warranty || "1 YEAR"}
                </span>
              )}
            </div>

            {badgeText && (
              <span className="whitespace-nowrap rounded-full bg-[#4a2c0f] px-2 py-1 text-[10px] font-bold text-white shadow-md xl:px-3 xl:py-1.5 xl:text-xs">
                {badgeText}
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
    <div className="flex h-full flex-col overflow-hidden rounded-[18px] border border-white/80 bg-white shadow-[0_3px_12px_rgba(0,0,0,0.10)]">
      <div className="aspect-[1.08/1] animate-pulse bg-gray-100" />
      <div className="flex flex-1 flex-col bg-[#f7f7f7] p-3">
        <div className="min-h-[43px] space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-gray-200" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-gray-200" />
        </div>
        <div className="mt-2 h-[30px] w-1/2 animate-pulse rounded bg-gray-200" />
        <div className="mt-auto flex items-center gap-2 pt-3">
          <div className="h-[42px] flex-1 animate-pulse rounded-xl bg-gray-200" />
          <div className="h-[42px] w-[42px] animate-pulse rounded-full bg-gray-200" />
        </div>
      </div>
    </div>
  );
}

// ==========================================
// LOADING SECTION
// ==========================================

function NewArrivalsSkeleton() {
  return (
    <section className="w-full py-8 sm:py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 md:px-8 lg:px-0">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <div className="h-7 w-44 animate-pulse rounded bg-gray-200" />
            <div className="mt-2 h-3 w-36 animate-pulse rounded bg-gray-100" />
          </div>
          <div className="h-9 w-20 animate-pulse rounded-lg bg-gray-100" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((item) => (
            <ProductSkeleton key={item} />
          ))}
        </div>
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

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const loadNewArrivals = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetchNewArrivals(controller.signal);
        if (cancelled) return;

        const items = Array.isArray(response?.items)
          ? response.items.filter(
              (item) => item?.product && item.product.isActive !== false
            )
          : [];

        const banners = Array.isArray(response?.banners)
          ? response.banners
              .filter(
                (banner) => banner?.image && banner?.isActive !== false
              )
              .sort(
                (a, b) =>
                  Number(a?.sortOrder || 0) - Number(b?.sortOrder || 0)
              )
          : [];

        setData({
          ...response,
          items,
          banners,
          backgroundMode: response?.backgroundMode || "none",
          backgroundColor: response?.backgroundColor || "",
          backgroundImage: response?.backgroundImage || "",
        });
      } catch (err) {
        if (!cancelled && err.name !== "AbortError") {
          console.error("NEW ARRIVALS FETCH ERROR:", err);
          setError(err?.message || "Failed to load New Arrivals.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadNewArrivals();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  const banners = data?.banners || [];

  const topBanners = useMemo(
    () =>
      banners.filter(
        (banner) => banner?.position === "top" && banner?.isActive !== false
      ),
    [banners]
  );

  const bottomBanners = useMemo(
    () =>
      banners.filter(
        (banner) =>
          banner?.position === "bottom" && banner?.isActive !== false
      ),
    [banners]
  );

  const productBackgroundStyle = useMemo(
    () => getProductSectionBackground(data),
    [data?.backgroundMode, data?.backgroundColor, data?.backgroundImage]
  );

  if (loading) return <NewArrivalsSkeleton />;

  if (error) {
    console.error("New Arrivals section:", error);
    return null;
  }

  if (!data || data.isActive === false) return null;

  const items = Array.isArray(data.items) ? data.items : [];
  const hasProducts = items.length > 0;
  const hasTopBanners = topBanners.length > 0;
  const hasBottomBanners = bottomBanners.length > 0;

  if (!hasProducts && !hasTopBanners && !hasBottomBanners) return null;

  return (
    <>
      {/* TOP BANNERS */}
      {hasTopBanners && (
        <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 md:px-8 lg:px-0">
          <Banners list={topBanners} />
        </div>
      )}

      {/* PRODUCT SECTION */}
      {hasProducts && (
        <section
          className="w-full transition-colors duration-300"
          style={productBackgroundStyle}
        >
          <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 md:px-8 md:py-12 lg:px-0">
            {/* HEADER */}
            <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6 md:mb-7">
              <div>
                <h2 className="bg-gradient-to-r from-gray-800 to-amber-600 bg-clip-text text-xl font-extrabold tracking-tight text-transparent sm:text-2xl md:text-[28px]">
                  {data.title || "New Arrivals"}
                </h2>
                <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                  Discover our latest products.
                </p>
              </div>

              {data.seeAllLink && (
                <Link
                  href={data.seeAllLink}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#fffaf1] px-4 text-[11px] font-semibold text-[#29231d] transition hover:bg-[#e9d6bb] sm:h-10 sm:px-5 sm:text-xs"
                >
                  See All
                  <ArrowRight size={13} />
                </Link>
              )}
            </div>

            {/* PRODUCT SLIDER */}
            <div className="new-arrivals-products relative">
              <Swiper
                modules={[Navigation, Pagination, Autoplay]}
                slidesPerView={1.55}
                spaceBetween={10}
                watchOverflow
                grabCursor
                navigation
                pagination={{ clickable: true }}
                autoplay={{
                  delay: 4500,
                  disableOnInteraction: false,
                  pauseOnMouseEnter: true,
                }}
                breakpoints={{
                  480: { slidesPerView: 2, spaceBetween: 12 },
                  640: { slidesPerView: 2.5, spaceBetween: 12 },
                  768: { slidesPerView: 3, spaceBetween: 14 },
                  1024: { slidesPerView: 4, spaceBetween: 14 },
                  1280: { slidesPerView: 5, spaceBetween: 14 },
                }}
                className="new-arrivals-swiper"
              >
                {items.map((item, index) => (
                  <SwiperSlide
                    key={item?._id || item?.product?._id || index}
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

      {/* BOTTOM BANNERS */}
      {hasBottomBanners && (
        <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 md:px-8 lg:px-0">
          <Banners list={bottomBanners} />
        </div>
      )}

      {/* SWIPER STYLES */}
      <style jsx global>{`
        .new-arrivals-products .swiper {
          padding-bottom: 30px !important;
        }

        .new-arrivals-products .swiper-pagination {
          bottom: 0 !important;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
        }

        .new-arrivals-products .swiper-pagination-bullet,
        .new-arrivals-banner .swiper-pagination-bullet {
          background: #92400e;
        }

        .new-arrivals-products .swiper-pagination-bullet-active,
        .new-arrivals-banner .swiper-pagination-bullet-active {
          background: #e6b534;
          opacity: 1;
        }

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

        .new-arrivals-products .swiper-button-disabled,
        .new-arrivals-banner .swiper-button-disabled {
          opacity: 0.25;
        }
      `}</style>
    </>
  );
}