
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useStore from "../../../Data/store";

import { Swiper, SwiperSlide } from "swiper/react";
import {
  Navigation,
  Pagination,
  Autoplay,
  FreeMode,
} from "swiper/modules";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import "swiper/css/free-mode";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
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

const getProductUrl = (slug) =>
  slug ? `/products/${slug}` : "#";

const getImage = (image) => {
  if (typeof image === "string") return image;
  return image?.url || "";
};

const getProductImage = (product) =>
  getImage(product?.image) ||
  getImage(product?.images?.[0]) ||
  getImage(product?.thumbnail) ||
  "/placeholder.png";

// ==========================================
// FETCH API
// ==========================================

const fetchNewArrivals = async () => {
  const response = await fetch(NEW_ARRIVALS_API, {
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
      result?.message || "Failed to load New Arrivals."
    );
  }

  return result?.data ?? result;
};

// ==========================================
// BANNERS SWIPER
// ==========================================

function Banners({ list = [] }) {
  if (!Array.isArray(list) || list.length === 0) {
    return null;
  }

  return (
    <div className="new-arrivals-banner relative">
      <Swiper
        modules={[Navigation, Pagination, Autoplay]}
        spaceBetween={16}
        slidesPerView={1}
        navigation
        pagination={{ clickable: true }}
        autoplay={{
          delay: 3500,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
        loop={list.length > 1}
        breakpoints={{
          640: {
            slidesPerView: 2,
          },
        }}
        className="rounded-xl"
      >
        {list.map((banner) => (
          <SwiperSlide key={banner._id}>
            {banner.link ? (
              <Link
                href={banner.link}
                className="block overflow-hidden rounded-xl"
              >
                <img
                  src={
                    getImage(banner.image) ||
                    "/placeholder.png"
                  }
                  alt={
                    banner.alt ||
                    "New Arrivals offer banner"
                  }
                  loading="lazy"
                  className="aspect-[20/11] w-full rounded-xl object-cover"
                />
              </Link>
            ) : (
              <div className="overflow-hidden rounded-xl">
                <img
                  src={
                    getImage(banner.image) ||
                    "/placeholder.png"
                  }
                  alt={
                    banner.alt ||
                    "New Arrivals offer banner"
                  }
                  loading="lazy"
                  className="aspect-[20/11] w-full rounded-xl object-cover"
                />
              </div>
            )}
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
  const { addTocart } = useStore();

  const product = item?.product;

  if (!product) return null;

  const productUrl = getProductUrl(product.slug);

  const hasDiscount =
    Number(product.discountPrice) > 0 &&
    Number(product.discountPrice) < Number(product.price);

  const currentPrice = hasDiscount
    ? product.discountPrice
    : product.price;

  const oldPrice = hasDiscount
    ? product.price
    : product.oldPrice;

  const variants = Array.isArray(product.variants)
    ? product.variants
    : [];

  const stock = variants.length
    ? variants.reduce(
        (total, variant) =>
          total + Number(variant.stock || 0),
        0
      )
    : Number(product.stock || 0);

  const inStock = stock > 0;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">

      {/* DISCOUNT BADGE */}

      {Number(product.discountPercent) > 0 && (
        <span className="absolute left-3 top-3 z-10 rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white">
          {product.discountPercent}% OFF
        </span>
      )}

      {/* NEW ARRIVAL BADGE */}

      {BADGES[item.badge] && (
        <span className="absolute right-3 top-3 z-10 rounded-full bg-amber-950 px-3 py-1 text-xs font-semibold text-white">
          {BADGES[item.badge]}
        </span>
      )}

      {/* PRODUCT IMAGE */}

      <Link
        href={productUrl}
        className="block px-4 pb-2 pt-14"
      >
        <img
          src={getProductImage(product)}
          alt={product.name || "Product"}
          loading="lazy"
          className="h-40 w-full object-contain transition duration-300 group-hover:scale-105"
        />
      </Link>

      {/* OFFICIAL + ACTIONS */}

      <div className="flex min-h-10 items-center justify-between px-3 pb-2">
        {item.isOfficial ? (
          <span className="rounded-full bg-green-700 px-4 py-1 text-xs font-bold text-white">
            ✓ Official
          </span>
        ) : (
          <span />
        )}

        <div className="flex gap-2">
          {onWishlist && (
            <button
              type="button"
              aria-label="Add to wishlist"
              onClick={() => onWishlist(product)}
              className="grid h-8 w-8 place-items-center rounded-full border transition hover:bg-gray-100"
            >
              ♡
            </button>
          )}

          {onCompare && (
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
              inStock ? "text-green-600" : "text-red-600"
            }`}
          >
            {inStock ? "In Stock" : "Out of Stock"}
          </span>
        </Link>

        {/* PRICE */}

        <div className="mt-auto">
          <p className="font-bold text-gray-900">
            {taka(currentPrice)}

            {Number(oldPrice) > Number(currentPrice) && (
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
            onClick={() => {
              if (onAddToCart) {
                onAddToCart(product);
              } else {
                addTocart?.(product);
              }
            }}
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
  // FETCH NEW ARRIVALS
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const loadNewArrivals = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetchNewArrivals();

        if (cancelled) return;

        const items = Array.isArray(response?.items)
          ? response.items.filter((item) => item?.product)
          : [];

        const banners = Array.isArray(response?.banners)
          ? response.banners.filter(
              (banner) => banner?.isActive !== false
            )
          : [];

        setData({
          ...response,
          items,
          banners,
        });
      } catch (err) {
        if (!cancelled) {
          console.error("NEW ARRIVALS FETCH ERROR:", err);

          setError(
            err?.message || "Failed to load New Arrivals."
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
    console.error("New Arrivals section:", error);
    return null;
  }

  if (!data) return null;

  // ========================================
  // BANNERS
  // ========================================

  const topBanners = data.banners.filter(
    (banner) => banner.position === "top"
  );

  const bottomBanners = data.banners.filter(
    (banner) => banner.position === "bottom"
  );

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="mx-auto max-w-360 space-y-8 px-4 py-6">

      {/* TOP BANNERS */}

      <Banners list={topBanners} />

      {/* NEW ARRIVALS PRODUCTS */}

      {data.isActive && data.items.length > 0 && (
        <section>

          {/* SECTION HEADER */}

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="bg-gradient-to-r from-gray-800 to-amber-600 bg-clip-text text-3xl font-bold text-transparent">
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
              modules={[Navigation, Pagination, FreeMode]}
              spaceBetween={12}
              slidesPerView={2}
              freeMode={{
                enabled: true,
                sticky: false,
              }}
              navigation
              pagination={{
                clickable: true,
                dynamicBullets: true,
              }}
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
              {data.items.map((item) => (
                <SwiperSlide
                  key={item._id || item.product._id}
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
        </section>
      )}

      {/* BOTTOM BANNERS */}

      <Banners list={bottomBanners} />

      {/* SWIPER STYLES */}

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
    </div>
  );
}
