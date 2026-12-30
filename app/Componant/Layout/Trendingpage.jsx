
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
// PRODUCT CARD
// ==========================================

function ProductCard({
  item,
  onAddToCart,
  onWishlist,
  onCompare,
}) {
  const product = item?.product;
const {addTocart}=useStore()
  if (!product) return null;

  const productUrl = getProductUrl(product.slug);

  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md">

      {/* DISCOUNT */}

      {Number(product.discountPercent) > 0 && (
        <span className="absolute left-3 top-3 z-10 rounded-full bg-red-400 px-3 py-1 text-xs font-bold text-white">
          {product.discountPercent}%
        </span>
      )}

      {/* PRODUCT BADGE */}

      {BADGES[item.badge] && (
        <span className="absolute right-3 top-3 z-10 rounded-full bg-amber-950 px-3 py-1 text-xs font-semibold text-white">
          {BADGES[item.badge]}
        </span>
      )}

      {/* PRODUCT IMAGE */}

      <Link
        href={productUrl}
        className="block px-4 pb-2 pt-12"
      >
        <img
          src={getImage(product.image) || undefined}
          alt={product.name || "Product"}
          loading="lazy"
          className="h-40 w-full object-contain"
        />
      </Link>

      {/* OFFICIAL + ACTIONS */}

      <div className="flex min-h-10 items-center justify-between px-3 pb-2">

        {item.isOfficial ? (
          <span className="rounded-full bg-green-700 px-5 py-1 text-xs font-bold text-white">
            Official
          </span>
        ) : (
          <span />
        )}

        <div className="flex gap-2">

          {onWishlist && (
            <button
              type="button"
              aria-label="Wishlist"
              onClick={() => onWishlist(product)}
              className="h-8 w-8 rounded-full border transition hover:bg-gray-100"
            >
              ♡
            </button>
          )}

          {onCompare && (
            <button
              type="button"
              aria-label="Compare"
              onClick={() => onCompare(product)}
              className="h-8 w-8 rounded-full border transition hover:bg-gray-100"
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
          className="text-sm text-gray-700"
        >
          {product.name}

          {" "}

          <b
            className={
              product.inStock
                ? "text-green-600"
                : "text-red-600"
            }
          >
            {product.inStock ? "In Stock" : "Out of Stock"}
          </b>
        </Link>

        {/* PRICE */}

        <p className="mt-auto font-bold">
          {taka(product.price)}

          {Number(product.oldPrice) > 0 && (
            <del className="ml-2 text-xs font-normal text-gray-400">
              {taka(product.oldPrice)}
            </del>
          )}
        </p>

        {/* BUTTONS */}

        <div className="flex gap-2">

          <button
            type="button"
            disabled={!product.inStock}
            onClick={() => addTocart?.(product)}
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
