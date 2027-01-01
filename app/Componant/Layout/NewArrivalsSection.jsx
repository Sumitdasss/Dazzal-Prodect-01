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
// PRODUCT CARD
// ==========================================

function ProductCard({ item, onAddToCart, onWishlist, onCompare }) {
  const storeAddToCart = useStore((state) => state.addTocart);

  const product = item?.product;
  const [liked, setLiked] = useState(false);
  const [compared, setCompared] = useState(false);

  if (!product) return null;

  const image = getProductImage(product);
  const productUrl = getProductUrl(product);
  const currentPrice = getCurrentPrice(product);
  const oldPrice = getOldPrice(product);
  const discountPercent = getDiscountPercent(product);
  const stock = getStock(product);
  const inStock = product.isActive !== false && stock > 0;
  const badgeText = BADGES[item?.badge] || "";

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

  const handleWishlist = () => {
    setLiked((prev) => !prev);
    if (typeof onWishlist === "function") onWishlist(product);
  };

  const handleCompare = () => {
    setCompared((prev) => !prev);
    if (typeof onCompare === "function") onCompare(product);
  };

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[18px] border border-white/80 bg-white shadow-[0_3px_12px_rgba(0,0,0,0.10)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.18)]">
      {/* IMAGE AREA */}
      <div className="relative bg-white">
        <Link href={productUrl} className="block">
          <div className="relative flex aspect-[1.08/1] items-center justify-center overflow-hidden bg-white px-3 pb-3 pt-9 sm:pt-10">
            {image ? (
              <img
                src={image}
                alt={product.name || "Product"}
                loading="lazy"
                className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="text-xs text-gray-400">No Product Image</div>
            )}
          </div>
        </Link>

        {/* DISCOUNT */}
        {discountPercent > 0 && (
          <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-[#f47783] px-2.5 py-1 text-[9px] font-extrabold text-white shadow-sm sm:text-[10px]">
            {discountPercent}%
          </span>
        )}

        {/* NEW ARRIVAL BADGE */}
        {badgeText && (
          <span className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-[#422a10] px-2.5 py-1 text-[9px] font-bold text-white shadow-sm sm:text-[10px]">
            {badgeText}
          </span>
        )}

        {/* WARRANTY / DAZZLE CARE+ BADGE */}
        {(product.warranty || product.warrantyPeriod || product.carePlus) && (
          <div className="absolute bottom-3 left-2.5 z-10 flex items-center gap-1.5 rounded-md bg-[#8b673f] px-2 py-1 shadow-sm">
            <div className="text-[8px] font-bold leading-tight text-white">
              <div className="flex items-center gap-1">
                <span className="text-[9px]">dazzle</span>
                <span className="rounded bg-white/20 px-1 text-[8px]">
                  Care+
                </span>
              </div>
              <div className="mt-0.5 text-[7px] font-semibold uppercase tracking-wide">
                {product.warranty || product.warrantyPeriod || "1 YEAR"}{" "}
                REPLACEMENT GUARANTEE
              </div>
            </div>
            <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white/80 bg-[#a67c52]">
              <span className="text-sm font-bold text-white">+</span>
            </div>
          </div>
        )}

        {/* WISHLIST + COMPARE */}
        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
          <button
            type="button"
            aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={liked}
            onClick={handleWishlist}
            className={`flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition ${
              liked
                ? "border-red-200 bg-red-50 text-red-500"
                : "border-gray-100 bg-white text-gray-500 hover:text-red-500"
            }`}
          >
            <Heart size={15} fill={liked ? "currentColor" : "none"} />
          </button>

          <button
            type="button"
            aria-label={
              compared ? "Remove comparison selection" : "Compare product"
            }
            aria-pressed={compared}
            onClick={handleCompare}
            className={`flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition ${
              compared
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : "border-gray-100 bg-white text-gray-500 hover:text-amber-700"
            }`}
          >
            {compared ? <Check size={15} /> : <GitCompareArrows size={15} />}
          </button>
        </div>
      </div>

      {/* PRODUCT DETAILS */}
      <div className="flex flex-1 flex-col bg-[#f7f7f7] p-3">
        <Link href={productUrl} className="block min-h-[43px]">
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
            {taka(currentPrice)}
          </span>
          {oldPrice > currentPrice && (
            <span className="text-[10px] font-medium text-gray-400 line-through">
              {taka(oldPrice)}
            </span>
          )}
        </div>

        {/* ACTIONS */}
        <div className="mt-auto flex items-center gap-2 pt-3">
          <button
            type="button"
            disabled={
              !inStock ||
              (typeof onAddToCart !== "function" &&
                typeof storeAddToCart !== "function")
            }
            onClick={handleAddToCart}
            className="flex h-[42px] min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border border-[#ead5b8] bg-white px-2 text-[10px] font-semibold text-[#654016] shadow-[0_2px_8px_rgba(107,59,10,0.08)] transition hover:border-[#c9a27a] hover:bg-[#fffaf3] active:scale-[0.98] disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 sm:text-xs"
          >
            <ShoppingBasket size={15} />
            {inStock ? "Add to Cart" : "Discontinued"}
          </button>

          <Link
            href={productUrl}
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