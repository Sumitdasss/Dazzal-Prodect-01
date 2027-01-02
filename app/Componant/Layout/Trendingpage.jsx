"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Heart,
  GitCompareArrows,
  Eye,
  ShoppingBasket,
  Check,
} from "lucide-react";
import useStore from "../../../Data/store"
// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

const TRENDING_API = `${API_BASE}/trending/getPublicTrending`;

// ==========================================
// CONSTANTS
// ==========================================

const TABS = [
  ["newest", "Newest"],
  ["bestSeller", "Best Seller"],
  ["bestValue", "Best Value"],
];

const BADGES = {
  hot: "🔥 Hot Product",
  topSelling: "🛍️ Top Selling",
  highDemand: "👍 High Demand",
};

// ==========================================
// HELPERS
// ==========================================

const taka = (number) =>
  `৳ ${Number(number || 0).toLocaleString("en-IN")}`;

const getProductUrl = (slug) =>
  slug ? `/products/${slug}` : "#";

const getImage = (image) =>
  typeof image === "string" ? image : image?.url || "";

// ==========================================
// DIRECT API FETCH
// ==========================================

const fetchTrending = async () => {
  const response = await fetch(TRENDING_API, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    cache: "no-store",
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("Invalid server response.");
  }

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message || "Failed to load trending products."
    );
  }

  return result?.data ?? result;
};

// ==========================================
// BANNERS COMPONENT
// ==========================================

function Banners({ list = [] }) {
  if (!Array.isArray(list) || list.length === 0) {
    return null;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {list.map((banner) => {
        const image = (
          <img
            src={getImage(banner.image)}
            alt={banner.alt || "Offer banner"}
            loading="lazy"
            className="aspect-[20/11] w-full rounded-xl object-cover"
          />
        );

        return banner.link ? (
          <Link
            key={banner._id}
            href={banner.link}
            className="block overflow-hidden rounded-xl"
          >
            {image}
          </Link>
        ) : (
          <div key={banner._id}>
            {image}
          </div>
        );
      })}
    </div>
  );
}

// ==========================================
// PRODUCT CARD (Flash Sale design)
// ==========================================

const actionButton =
  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-white shadow-[0_2px_8px_rgba(0,0,0,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:h-9 sm:w-9";

function ProductCard({
  item,
  onAddToCart,
  onWishlist,
  onCompare,
}) {
  const product = item?.product;
  const addToCart = useStore((state) => state.addToCart);

  const [added, setAdded] = useState(false);
  const [liked, setLiked] = useState(false);
  const [compared, setCompared] = useState(false);

  useEffect(() => {
    if (!added) return;

    const timer = setTimeout(() => setAdded(false), 1500);

    return () => clearTimeout(timer);
  }, [added]);

  if (!product) return null;

  const productUrl = getProductUrl(product.slug);
  const image = getImage(product.image) || "/placeholder.png";

  const handleCart = () => {
    const cartProduct = { ...product, image };

    if (onAddToCart) {
      onAddToCart(cartProduct);
    } else {
      addToCart(cartProduct);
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
    <article className="group flex h-full min-h-[360px] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:min-h-[410px]">

      {/* PRODUCT IMAGE SECTION */}

      <div className="relative bg-white">

        <Link href={productUrl} className="relative block">

          {/* TOP BADGES */}

          <div className="absolute left-2 right-2 top-2 z-10 flex items-start justify-between gap-1 sm:left-3 sm:right-3 sm:top-3">

            <div className="flex flex-col items-start gap-1">
              {Number(product.discountPercent) > 0 && (
                <span className="whitespace-nowrap rounded-full bg-[#ff6b70] px-2 py-1 text-[10px] font-bold text-white shadow-md sm:px-3 sm:py-1.5 sm:text-xs">
                  {product.discountPercent}% OFF
                </span>
              )}

              {item.isOfficial && (
                <span className="rounded-full bg-green-700 px-2 py-1 text-[10px] font-bold text-white shadow-md sm:px-3">
                  Official
                </span>
              )}
            </div>

            {BADGES[item.badge] && (
              <span className="whitespace-nowrap rounded-full bg-[#4a2c0f] px-2 py-1 text-[10px] font-bold text-white shadow-md sm:px-3 sm:py-1.5 sm:text-xs">
                {BADGES[item.badge]}
              </span>
            )}

          </div>

          {/* PRODUCT IMAGE */}

          <div className="flex h-[190px] items-center justify-center overflow-hidden px-3 pt-9 sm:h-[250px] sm:px-4 md:h-[260px]">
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

      <div className="relative z-10 flex flex-1 flex-col gap-3 rounded-tl-[26px] bg-[#f7f7f7] px-2.5 pb-4 pt-4 sm:px-4 sm:pb-5">

        {/* FLOATING WISHLIST & COMPARE */}

        <div className="absolute -top-[39px] right-0 z-20 flex h-10 items-center gap-1.5 rounded-tr-[22px] bg-[#f7f7f7] pl-1 pr-2 sm:-top-[43px] sm:h-11 sm:gap-2 sm:rounded-tr-[26px] sm:pl-2 sm:pr-3">

          {/* LEFT CURVE */}

          <svg
            aria-hidden="true"
            viewBox="0 0 44 44"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 right-[calc(100%-1px)] h-10 w-8 fill-[#f7f7f7] sm:h-11 sm:w-11"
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
          <p className="line-clamp-2 min-h-[40px] text-[13px] font-medium leading-5 text-gray-700 transition hover:text-[#6b3f0f] sm:text-sm">
            {product.name}{" "}
            <span
              className={`font-bold ${
                product.inStock ? "text-green-600" : "text-red-500"
              }`}
            >
              {product.inStock ? "In Stock" : "Out of Stock"}
            </span>
          </p>
        </Link>

        {/* PRICE */}

        <div className="flex min-h-8 flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-extrabold tracking-tight text-gray-950 sm:text-xl">
            {taka(product.price)}
          </span>

          {Number(product.oldPrice) > Number(product.price) && (
            <del className="text-xs font-medium text-gray-400">
              {taka(product.oldPrice)}
            </del>
          )}
        </div>

        {/* ADD TO CART + VIEW DETAILS */}

        <div className="mt-auto grid grid-cols-[1fr_36px] items-center gap-1.5 pt-2 sm:grid-cols-[1fr_46px] sm:gap-2">

          <button
            type="button"
            onClick={handleCart}
            disabled={!product.inStock}
            className="flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e8d5bd] bg-white px-1 text-[11px] font-semibold text-[#6b3f0f] shadow-sm transition hover:border-[#6b3f0f] hover:bg-[#fff9f1] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[45px] sm:gap-2 sm:px-2 sm:text-sm"
          >
            {added ? <Check size={15} /> : <ShoppingBasket size={15} />}
            {added ? "Added" : "Add to Cart"}
          </button>

          <Link
            href={productUrl}
            aria-label="View product details"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition hover:border-[#6b3f0f] hover:text-[#6b3f0f] sm:h-[45px] sm:w-[45px]"
          >
            <Eye size={17} />
          </Link>

        </div>

      </div>

    </article>
  );
}

// ==========================================
// MAIN TRENDING SECTION
// ==========================================

export default function TrendingSection({
  onAddToCart,
  onWishlist,
  onCompare,
}) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("newest");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ========================================
  // FETCH TRENDING DATA
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const loadTrending = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetchTrending();

        if (cancelled) return;

        const items = Array.isArray(response?.items)
          ? response.items.filter(
              (item) => item?.product
            )
          : [];

        const banners = Array.isArray(response?.banners)
          ? response.banners.filter(
              (banner) => banner?.isActive !== false
            )
          : [];

        const nextData = {
          ...response,
          items,
          banners,
        };

        setData(nextData);

        // Select first tab containing products
        const firstAvailableTab = TABS.find(([key]) =>
          items.some(
            (item) =>
              Array.isArray(item.tabs) &&
              item.tabs.includes(key)
          )
        );

        setTab(firstAvailableTab?.[0] || "newest");

      } catch (err) {
        if (!cancelled) {
          console.error("TRENDING FETCH ERROR:", err);
          setError(
            err?.message || "Failed to load trending section."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadTrending();

    return () => {
      cancelled = true;
    };
  }, []);

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-2xl bg-gray-100"
            />
          ))}
        </div>
      </section>
    );
  }

  // ========================================
  // ERROR
  // ========================================

  if (error) {
    console.error("Trending section:", error);
    return null;
  }

  if (!data) return null;

  // ========================================
  // FILTER PRODUCTS BY TAB
  // ========================================

  const items = data.items.filter(
    (item) =>
      Array.isArray(item.tabs) &&
      item.tabs.includes(tab)
  );

  // ========================================
  // FILTER BANNERS
  // ========================================

  const topBanners = data.banners.filter(
    (banner) => banner.position === "top"
  );

  const bottomBanners = data.banners.filter(
    (banner) => banner.position === "bottom"
  );

  // ========================================
  // AVAILABLE TABS
  // ========================================

  const availableTabs = TABS.filter(([key]) =>
    data.items.some(
      (item) =>
        Array.isArray(item.tabs) &&
        item.tabs.includes(key)
    )
  );

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="mx-auto max-w-360 space-y-10 px-4 py-6">

      {/* TOP BANNERS */}

      <Banners list={topBanners} />

      {/* TRENDING PRODUCTS */}

      {data.isActive && data.items.length > 0 && (
        <section>

          {/* SECTION HEADER */}

          <div className="flex flex-wrap items-center justify-between gap-3">

            <h2 className="bg-gradient-to-r from-gray-800 to-amber-600 bg-clip-text text-3xl font-bold text-transparent">
              {data.title || "Trending"}
            </h2>

            {data.seeAllLink && (
              <Link
                href={data.seeAllLink}
                className="rounded-lg bg-orange-50 px-4 py-2 text-sm font-semibold text-amber-900 transition hover:bg-orange-100"
              >
                See All →
              </Link>
            )}

          </div>

          {/* TABS */}

          {availableTabs.length > 0 && (
            <div className="my-4 flex flex-wrap gap-2">

              {availableTabs.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    tab === key
                      ? "bg-orange-100 text-amber-900"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {label}
                </button>
              ))}

            </div>
          )}

          {/* PRODUCTS */}

          {items.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">

              {items.map((item) => (
                <ProductCard
                  key={item.product._id}
                  item={item}
                  onAddToCart={onAddToCart}
                  onWishlist={onWishlist}
                  onCompare={onCompare}
                />
              ))}

            </div>
          ) : (
            <div className="rounded-xl bg-gray-50 px-4 py-10 text-center">
              <p className="text-sm text-gray-500">
                No products available in this category.
              </p>
            </div>
          )}

        </section>
      )}

      {/* BOTTOM BANNERS */}

      <Banners list={bottomBanners} />

    </div>
  );
}