
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
// PRODUCT CARD
// ==========================================

function ProductCard({ item, addTocart }) {
  const product = item?.product;

  const [liked, setLiked] = useState(false);
  const [compared, setCompared] = useState(false);

  if (!product) return null;

  const image = getImage(product);
  const price = getPrice(product);
  const oldPrice = Number(product.price || 0);

  const stock = getStock(product);
  const discountPercent = getDiscountPercent(product);

  const badgeLabel = getBadgeLabel(item.badge);

  const warranty =
    product.warranty ||
    product.warrantyPeriod ||
    item.warranty ||
    "";

  const productHref = product.slug
    ? `/products/${product.slug}`
    : "#";

  const inStock = stock > 0;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-[16px] border border-[#eeeeee] bg-white shadow-[0_3px_12px_rgba(0,0,0,0.035)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_25px_rgba(0,0,0,0.09)]">

      {/* ==================================
          PRODUCT IMAGE
      ================================== */}

      <div className="relative bg-white">

        <Link
          href={productHref}
          className="relative block"
        >
          <div className="relative aspect-square overflow-hidden bg-white p-3 sm:p-4">

            {image ? (
              <img
                src={image}
                alt={product.name || "Product"}
                loading="lazy"
                className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-gray-400">
                <ImageIcon size={30} />
                <span className="mt-2 text-xs">
                  No Image
                </span>
              </div>
            )}

          </div>
        </Link>

        {/* DISCOUNT BADGE */}

        {discountPercent > 0 && (
          <span className="absolute left-2 top-2 z-10 rounded-full bg-[#f47783] px-2.5 py-1 text-[10px] font-extrabold text-white shadow-sm sm:left-2.5 sm:top-2.5">
            {discountPercent}%
          </span>
        )}

        {/* PRODUCT BADGE */}

        {badgeLabel && (
          <span className="absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-[#553014] px-2.5 py-1 text-[9px] font-bold text-white shadow-sm sm:right-2.5 sm:top-2.5 sm:text-[10px]">
            {item.badge === "hot" && (
              <Flame size={11} fill="#ffb14b" />
            )}

            {badgeLabel}
          </span>
        )}

        {/* WARRANTY */}

        {warranty && (
          <span className="absolute bottom-2 left-2 rounded bg-[#8b673f] px-1.5 py-0.5 text-[8px] font-semibold text-white">
            {warranty}
          </span>
        )}

        {/* WISHLIST / COMPARE */}

        <div className="absolute bottom-2 right-2 flex items-center gap-1.5">

          <button
            type="button"
            title={liked ? "Remove from favorites" : "Add to favorites"}
            aria-label={
              liked ? "Remove from favorites" : "Add to favorites"
            }
            aria-pressed={liked}
            onClick={() => setLiked((previous) => !previous)}
            className={`flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition ${
              liked
                ? "border-red-200 bg-red-50 text-red-500"
                : "border-gray-200 bg-white text-gray-500 hover:border-red-200 hover:text-red-500"
            }`}
          >
            <Heart
              size={15}
              fill={liked ? "currentColor" : "none"}
            />
          </button>

          <button
            type="button"
            title={compared ? "Remove comparison selection" : "Compare product"}
            aria-label={
              compared ? "Remove comparison selection" : "Compare product"
            }
            aria-pressed={compared}
            onClick={() => setCompared((previous) => !previous)}
            className={`flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition ${
              compared
                ? "border-amber-300 bg-amber-50 text-[#6b3b0a]"
                : "border-gray-200 bg-white text-gray-500 hover:border-amber-300 hover:text-[#6b3b0a]"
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

      {/* ==================================
          PRODUCT INFORMATION
      ================================== */}

      <div className="flex flex-1 flex-col bg-[#f8f8f7] p-3 sm:p-3.5">

        {/* PRODUCT NAME */}

        <Link
          href={productHref}
          className="block"
        >
          <h3 className="line-clamp-2 min-h-[38px] text-[11px] font-medium leading-[1.65] text-[#333333] transition-colors hover:text-[#6b3b0a] sm:text-xs">
            {product.name || "Unnamed Product"}

            {inStock && (
              <span className="ml-1 font-semibold text-green-700">
                In Stock
              </span>
            )}
          </h3>
        </Link>

        {/* STOCK */}

        {!inStock && (
          <span className="mt-1 text-[10px] font-semibold text-red-500">
            Out of Stock
          </span>
        )}

        {/* PRICE */}

        <div className="mt-2 flex min-h-[27px] flex-wrap items-baseline gap-x-2 gap-y-1">

          <span className="text-[14px] font-extrabold text-[#222222] sm:text-[15px]">
            ৳ {formatPrice(price)}
          </span>

          {oldPrice > price && (
            <span className="text-[9px] font-medium text-gray-400 line-through sm:text-[10px]">
              ৳ {formatPrice(oldPrice)}
            </span>
          )}

        </div>

        {/* ==================================
            ACTION BUTTONS
        ================================== */}

        <div className="mt-auto flex items-center gap-2 pt-3">

          {/* ADD TO CART */}

          <button
            type="button"
            disabled={!inStock || !addTocart}
            onClick={() => {
              if (addTocart && inStock) {
                addTocart(product);
              }
            }}
            className="flex h-[38px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#ead8c1] bg-white px-2 text-[10px] font-semibold text-[#654016] shadow-[0_2px_6px_rgba(107,59,10,0.08)] transition hover:border-[#c69c6d] hover:bg-[#fffaf3] active:scale-[0.98] disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 sm:text-xs"
          >
            <ShoppingBasket size={14} />

            {inStock ? "Add to Cart" : "Out of Stock"}
          </button>

          {/* QUICK VIEW */}

          <Link
            href={productHref}
            title="View Product"
            aria-label={`View ${product.name || "product"}`}
            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 shadow-sm transition hover:border-[#c69c6d] hover:text-[#6b3b0a]"
          >
            <Eye size={15} />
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

  const store = useStore();
  const addTocart = store?.addTocart;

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
              addTocart={addTocart}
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
