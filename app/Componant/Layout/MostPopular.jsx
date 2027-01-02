"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useStore from "../../../Data/store";

import {
  ArrowRight,
  Eye,
  Flame,
  Heart,
  GitCompareArrows,
  ShoppingBasket,
  Check,
  Package,
  Image as ImageIcon,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

const MOST_POPULAR_API = `${API_BASE}/MostPopuler`;

// ==========================================
// HELPERS
// ==========================================

const getImage = (product) => {
  const image =
    product?.images?.[0] ||
    product?.image ||
    product?.thumbnail ||
    "";

  if (typeof image === "string") return image;

  return image?.url || image?.secure_url || "";
};

const getPrice = (product) => {
  const price = Number(product?.price || 0);
  const discountPrice = Number(product?.discountPrice || 0);

  if (
    discountPrice > 0 &&
    price > 0 &&
    discountPrice < price
  ) {
    return discountPrice;
  }

  return price;
};

const getStock = (product) => {
  if (
    Array.isArray(product?.variants) &&
    product.variants.length
  ) {
    return product.variants.reduce(
      (total, variant) =>
        total + Number(variant.stock || 0),
      0
    );
  }

  return Number(product?.stock || 0);
};

const formatPrice = (price) =>
  Number(price || 0).toLocaleString("en-BD");

const getDiscountPercent = (product) => {
  const price = Number(product?.price || 0);
  const discountPrice = Number(product?.discountPrice || 0);

  if (
    price > 0 &&
    discountPrice > 0 &&
    discountPrice < price
  ) {
    return Math.round(
      ((price - discountPrice) / price) * 100
    );
  }

  return 0;
};

const getBadgeLabel = (badge) => {
  const badges = {
    hot: "Hot Product",
    popular: "Popular",
    trending: "Trending",
    none: "",
  };

  return badges[badge] || "";
};

// ==========================================
// PRODUCT CARD  (Flash Sale design)
// ==========================================

const actionButton =
  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-white shadow-[0_2px_8px_rgba(0,0,0,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md xl:h-9 xl:w-9";

function ProductCard({ item, addToCart }) {
  const router = useRouter();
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

  const image = getImage(product) || "/placeholder.png";
  const productUrl = product.slug ? `/products/${product.slug}` : "#";
  const currentPrice = getPrice(product);
  const oldPrice = Number(product.price || 0);
  const discount = getDiscountPercent(product);
  const inStock = getStock(product) > 0;
  const badgeText = getBadgeLabel(item.badge);
  const warranty =
    product.warranty || product.warrantyPeriod || item.warranty || "";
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

            {badgeText && (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#4a2c0f] px-2 py-1 text-[10px] font-bold text-white shadow-md xl:px-3 xl:py-1.5 xl:text-xs">
                {item.badge === "hot" && (
                  <Flame size={11} fill="#ffb14b" />
                )}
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
// BANNER CARD
// ==========================================

function BannerCard({ banner, index }) {
  const content = (
    <img
      src={banner.image}
      alt={
        banner.alt ||
        `Most Popular Banner ${index + 1}`
      }
      loading="lazy"
      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.025]"
    />
  );

  return (
    <div className="group relative h-full w-full overflow-hidden bg-[#f4f1ed]">

      {banner.link ? (
        <Link
          href={banner.link}
          aria-label={
            banner.alt ||
            `Most Popular Banner ${index + 1}`
          }
          className="block h-full w-full"
        >
          {content}
        </Link>
      ) : (
        content
      )}

    </div>
  );
}

// ==========================================
// BANNER SECTION
// ==========================================

function BannerSection({ banners }) {
  if (!banners?.length) return null;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 md:gap-4">

      {banners.slice(0, 3).map((banner, index) => (
        <div
          key={banner._id || index}
          className="aspect-[2/3] overflow-hidden"
        >
          <BannerCard
            banner={banner}
            index={index}
          />
        </div>
      ))}

    </div>
  );
}

// ==========================================
// LOADING SKELETON
// ==========================================

function MostPopularSkeleton() {
  return (
    <section className="mx-auto max-w-[1500px] px-4 py-8">

      <div className="mb-6 flex items-center justify-between">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-gray-200" />
        <div className="h-6 w-16 animate-pulse rounded bg-gray-200" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {[1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            className="overflow-hidden rounded-2xl bg-gray-100"
          >
            <div className="aspect-square animate-pulse bg-gray-200" />
            <div className="space-y-3 p-3">
              <div className="h-3 animate-pulse rounded bg-gray-200" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-gray-200" />
              <div className="h-9 animate-pulse rounded bg-gray-200" />
            </div>
          </div>
        ))}
      </div>

    </section>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function MostPopular() {
  const [data, setData] = useState({
    title: "Most Popular",
    seeAllLink: "/most-popular",
    isActive: true,
    imagePosition: "bottom",
    items: [],
    banners: [],
  });

  const [loading, setLoading] = useState(true);

  // ========================================
  // CART STORE
  // ========================================

  const addToCart = useStore((state) => state.addToCart);

  // ========================================
  // LOAD MOST POPULAR
  // ========================================

  useEffect(() => {
    let mounted = true;

    const controller = new AbortController();

    const load = async () => {
      try {
        const response = await fetch(
          `${MOST_POPULAR_API}/public`,
          {
            cache: "no-store",
            signal: controller.signal,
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
            result?.message ||
              "Failed to load Most Popular."
          );
        }

        if (mounted && result?.data) {
          const responseData = result.data;

          setData({
            title:
              responseData.title || "Most Popular",

            seeAllLink:
              responseData.seeAllLink ||
              "/most-popular",

            isActive:
              responseData.isActive ?? true,

            imagePosition:
              responseData.imagePosition === "bottom"
                ? "bottom"
                : "top",

            items: Array.isArray(responseData.items)
              ? responseData.items
              : [],

            banners: Array.isArray(responseData.banners)
              ? responseData.banners
              : [],
          });
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error(
            "MOST POPULAR LOAD ERROR:",
            error
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return <MostPopularSkeleton />;
  }

  // ========================================
  // VISIBILITY
  // ========================================

  if (data.isActive === false) {
    return null;
  }

  // ========================================
  // FILTER DATA
  // ========================================

  const visibleBanners = data.banners.filter(
    (banner) =>
      banner?.image &&
      banner.isActive !== false
  );

  const hasProducts = data.items.length > 0;
  const hasBanners = visibleBanners.length > 0;

  if (!hasProducts && !hasBanners) {
    return null;
  }

  const imagePosition =
    data.imagePosition === "bottom"
      ? "bottom"
      : "top";

  // ========================================
  // MAIN RENDER
  // ========================================

  return (
    <section className="mx-auto w-full max-w-[1500px] px-3 py-7 sm:px-5 md:px-7 lg:px-8">

      {/* ==================================
          SECTION HEADER
      ================================== */}

      {hasProducts && (
        <div className="mb-5 flex items-center justify-between gap-3">

          <h2 className="text-[23px] font-extrabold tracking-tight text-[#28231f] sm:text-[26px] md:text-[28px]">
            {data.title || "Most Popular"}
          </h2>

          <Link
            href={data.seeAllLink || "/most-popular"}
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#51483f] transition hover:text-[#6b3b0a] sm:text-xs"
          >
            See all

            <ArrowRight
              size={13}
              className="transition-transform hover:translate-x-1"
            />
          </Link>

        </div>
      )}

      {/* ==================================
          TOP BANNERS
      ================================== */}

      {imagePosition === "top" && hasBanners && (
        <div className={hasProducts ? "mb-5" : ""}>
          <BannerSection banners={visibleBanners} />
        </div>
      )}

      {/* ==================================
          PRODUCT GRID
      ================================== */}

      {hasProducts && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5">

          {data.items.map((item, index) => (
            <ProductCard
              key={
                item?._id ||
                item?.product?._id ||
                index
              }
              item={item}
              addToCart={addToCart}
            />
          ))}

        </div>
      )}

      {/* ==================================
          BOTTOM BANNERS
      ================================== */}

      {imagePosition === "bottom" && hasBanners && (
        <div className={hasProducts ? "mt-5" : ""}>
          <BannerSection banners={visibleBanners} />
        </div>
      )}

    </section>
  );
}