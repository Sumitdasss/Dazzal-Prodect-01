"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useStore from "../../../Data/store";

import { Swiper, SwiperSlide } from "swiper/react";
import {
  Navigation,
  Pagination,
  FreeMode,
} from "swiper/modules";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

const RAW_API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api";

const API = RAW_API.replace(/\/+$/, "");

const BASE = API.endsWith("/api")
  ? `${API}/homeBrand`
  : `${API}/api/homeBrand`;

// ==========================================
// HELPERS
// ==========================================

const money = (value) =>
  `৳ ${Number(value || 0).toLocaleString("en-IN")}`;

async function getHomepageSection() {
  const response = await fetch(
    `${BASE}/getPublicHomepageBrandSection`,
    {
      credentials: "include",
      cache: "no-store",
    }
  );

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      json.message || "Homepage brand section failed."
    );
  }

  return json.data;
}

// ==========================================
// BANNER COMPONENT
// ==========================================

function BannerList({ banners }) {
  if (!banners?.length) return null;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {banners.map((banner) => {
        const content = (
          <img
            src={banner.image}
            alt={banner.alt || "Homepage banner"}
            className="h-full w-full rounded-2xl object-cover transition duration-300 hover:brightness-95"
          />
        );

        return (
          <div
            key={banner._id}
            className="overflow-hidden rounded-2xl shadow-sm"
          >
            {banner.link ? (
              <Link
                href={banner.link}
                className="block aspect-[16/9]"
              >
                {content}
              </Link>
            ) : (
              <div className="aspect-[16/9]">{content}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ==========================================
// PRODUCT CARD  (Screenshot style)
// ==========================================

function ProductCard({ product, addTocart }) {
  const hasDiscount = Number(product.oldPrice || 0) > 0;
  const discount =
    product.discountPercent ||
    (hasDiscount
      ? Math.round(
          ((product.oldPrice - product.price) /
            product.oldPrice) *
            100
        )
      : 0);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-md">
      {/* IMAGE AREA */}
      <div className="relative">
        <Link
          href={`/products/${product.slug}`}
          className="relative block aspect-square overflow-hidden bg-white"
        >
          <img
            src={product.image || ""}
            alt={product.name || "Product"}
            loading="lazy"
            className="h-full w-full object-contain p-4 transition duration-300 group-hover:scale-105"
          />
        </Link>

        {/* Discount Badge */}
        {discount > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
            {discount}%
          </span>
        )}

        {/* Extra Badges (New Arrival / Top Selling etc.) */}
        <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1">
          {product.isNewArrival && (
            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
              ☀ New Arrival
            </span>
          )}
          {product.isTopSelling && (
            <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
              🏆 Top Selling
            </span>
          )}
          {product.isOfficial && (
            <span className="rounded bg-black px-1.5 py-0.5 text-[10px] font-bold text-white">
              OFFICIAL
            </span>
          )}
        </div>

        {/* Wishlist + Share */}
        <div className="absolute bottom-2.5 right-2.5 flex gap-1.5 opacity-0 transition group-hover:opacity-100">
          <button
            type="button"
            aria-label="Wishlist"
            className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-gray-600 shadow-sm backdrop-blur-sm transition hover:bg-rose-50 hover:text-rose-500"
          >
            ♡
          </button>
          <button
            type="button"
            aria-label="Share"
            className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-gray-600 shadow-sm backdrop-blur-sm transition hover:bg-gray-100"
          >
            ↗
          </button>
        </div>
      </div>

      {/* INFO */}
      <div className="flex flex-1 flex-col p-3.5">
        {/* Name + Stock */}
        <Link
          href={`/products/${product.slug}`}
          className="mb-1.5 line-clamp-2 min-h-[2.6rem] text-[13px] font-medium leading-snug text-gray-800 transition hover:text-amber-700"
        >
          {product.name}
          {product.inStock && (
            <span className="ml-1.5 text-[11px] font-semibold text-emerald-600">
              In Stock
            </span>
          )}
        </Link>

        {/* Price */}
        <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[15px] font-bold text-gray-900">
            {money(product.price)}
          </span>
          {hasDiscount && (
            <del className="text-xs text-gray-400">
              {money(product.oldPrice)}
            </del>
          )}
        </div>

        {/* Buttons */}
        <div className="mt-auto flex items-center gap-2">
          <button
            type="button"
            disabled={!product.inStock}
            onClick={() => addTocart?.(product)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-white py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="text-sm">🛒</span>
            Add to Cart
          </button>

          <Link
            href={`/products/${product.slug}`}
            aria-label="View product"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white text-gray-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
          >
            👁
          </Link>
        </div>
      </div>
    </article>
  );
}

// ==========================================
// PRODUCT SWIPER
// ==========================================

function ProductSwiper({ products, addTocart }) {
  if (!products?.length) {
    return (
      <div className="rounded-2xl bg-white py-12 text-center">
        <p className="text-sm text-gray-500">
          No products available for this brand.
        </p>
      </div>
    );
  }

  return (
    <Swiper
      modules={[Navigation, Pagination, FreeMode]}
      spaceBetween={14}
      slidesPerView={2}
      navigation
      freeMode={{
        enabled: true,
        sticky: false,
      }}
      pagination={{
        clickable: true,
        dynamicBullets: true,
      }}
      breakpoints={{
        480: { slidesPerView: 2, spaceBetween: 14 },
        640: { slidesPerView: 3, spaceBetween: 16 },
        768: { slidesPerView: 4, spaceBetween: 16 },
        1024: { slidesPerView: 5, spaceBetween: 18 },
        1280: { slidesPerView: 5, spaceBetween: 18 },
        1440: { slidesPerView: 5, spaceBetween: 20 },
      }}
      className="homepage-brand-product-swiper !pb-12"
    >
      {products.map((product) => (
        <SwiperSlide key={product._id} className="!h-auto">
          <ProductCard
            product={product}
            addTocart={addTocart}
          />
        </SwiperSlide>
      ))}
    </Swiper>
  );
}

// ==========================================
// MAIN HOMEPAGE BRAND SECTION
// ==========================================

export default function HomepageBrandSection() {
  const [section, setSection] = useState(null);
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { addTocart } = useStore();

  // ========================================
  // FETCH
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const loadSection = async () => {
      try {
        const data = await getHomepageSection();
        if (cancelled) return;

        setSection(data);

        const activeSections = (data.brandSections || [])
          .filter(
            (item) =>
              item.isActive !== false &&
              item.brand &&
              item.products?.length
          )
          .sort(
            (a, b) =>
              Number(a.sortOrder || 0) -
              Number(b.sortOrder || 0)
          );

        if (activeSections.length > 0) {
          setSelectedBrandId(
            String(activeSections[0].brand._id)
          );
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadSection();
    return () => {
      cancelled = true;
    };
  }, []);

  // ========================================
  // DERIVED DATA
  // ========================================

  const banners = useMemo(() => {
    return [...(section?.banners || [])].sort(
      (a, b) =>
        Number(a.sortOrder || 0) - Number(b.sortOrder || 0)
    );
  }, [section]);

  const topBanners = banners.filter(
    (b) => b.placement === "top"
  );
  const bottomBanners = banners.filter(
    (b) => b.placement === "bottom"
  );

  const brandSections = useMemo(() => {
    return (section?.brandSections || [])
      .filter(
        (item) =>
          item.isActive !== false &&
          item.brand &&
          item.products?.length
      )
      .sort(
        (a, b) =>
          Number(a.sortOrder || 0) - Number(b.sortOrder || 0)
      );
  }, [section]);

  const selectedBrand = useMemo(() => {
    return (
      brandSections.find(
        (item) =>
          String(item.brand._id) === String(selectedBrandId)
      ) || null
    );
  }, [brandSections, selectedBrandId]);

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <section className="mx-auto max-w-[1500px] px-4 py-8">
        <div className="h-7 w-48 animate-pulse rounded bg-gray-100" />
        <div className="mt-6 flex gap-3 overflow-hidden">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-28 w-28 shrink-0 animate-pulse rounded-2xl bg-gray-100"
            />
          ))}
        </div>
        <div className="mt-6 flex gap-3 overflow-hidden">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-72 w-48 shrink-0 animate-pulse rounded-2xl bg-gray-100"
            />
          ))}
        </div>
      </section>
    );
  }

  if (error || !section || !section.isActive) return null;

  if (
    !topBanners.length &&
    !bottomBanners.length &&
    !brandSections.length
  ) {
    return null;
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <section className="bg-[#fffaf2] py-8 sm:py-10">
      <div className="mx-auto max-w-[1500px] space-y-8 px-3 sm:px-5 lg:px-8">
        {/* TOP BANNERS */}
        <BannerList banners={topBanners} />

        {/* BRAND SECTION */}
        {brandSections.length > 0 && (
          <div>
            {/* Title */}
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-[28px]">
                {section.title || "Shop by Brand"}
              </h2>
              <Link
                href={section.seeAllLink || "/brands"}
                className="rounded-full border border-gray-200 bg-white px-4 py-1.5 text-xs font-medium text-gray-600 transition hover:border-amber-300 hover:text-amber-700"
              >
                See all
              </Link>
            </div>

            {/* Brand Selector */}
      {/* Brand Selector */}
<div className="mb-7">
  <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
    {brandSections.map((item) => {
      const brand = item.brand;
      const isSelected =
        String(selectedBrandId) === String(brand._id);

      return (
        <button
          key={item._id}
          type="button"
          onClick={() => setSelectedBrandId(String(brand._id))}
          aria-pressed={isSelected}
          className={`group flex w-[100px] shrink-0 flex-col items-center sm:w-[110px]`}
        >
          {/* Logo Box */}
          <div
            className={`grid h-[88px] w-full place-items-center rounded-[18px] p-3 transition-all duration-200 sm:h-[96px] ${
              isSelected
                ? "bg-[#FFF3E0] shadow-sm"
                : "bg-[#F5F5F7] hover:bg-[#EFEFEF]"
            }`}
          >
            {brand.brandImage?.url ? (
              <img
                src={brand.brandImage.url}
                alt={brand.name}
                loading="lazy"
                className="max-h-[52px] max-w-full object-contain sm:max-h-[58px]"
              />
            ) : (
              <span className="text-center text-sm font-semibold text-gray-800">
                {brand.name}
              </span>
            )}
          </div>

          {/* Brand Name */}
          <span
            className={`mt-2.5 line-clamp-1 w-full text-center text-[13px] font-medium transition-colors ${
              isSelected
                ? "text-gray-900"
                : "text-gray-500 group-hover:text-gray-700"
            }`}
          >
            {brand.name}
          </span>
        </button>
      );
    })}
  </div>
</div>

            {/* Selected Brand Products */}
            {selectedBrand && (
              <div>
                <ProductSwiper
                  products={selectedBrand.products}
                  addTocart={addTocart}
                />
              </div>
            )}
          </div>
        )}

        {/* BOTTOM BANNERS */}
        <BannerList banners={bottomBanners} />
      </div>

      {/* Swiper Custom CSS */}
      <style jsx global>{`
        .homepage-brand-product-swiper {
          width: 100%;
        }

        .homepage-brand-product-swiper .swiper-slide {
          height: auto;
        }

        .homepage-brand-product-swiper .swiper-button-next,
        .homepage-brand-product-swiper .swiper-button-prev {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: white;
          color: #92400e;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
        }

        .homepage-brand-product-swiper
          .swiper-button-next::after,
        .homepage-brand-product-swiper
          .swiper-button-prev::after {
          font-size: 14px;
          font-weight: 700;
        }

        .homepage-brand-product-swiper
          .swiper-pagination-bullet-active {
          background: #d97706;
        }

        @media (max-width: 640px) {
          .homepage-brand-product-swiper .swiper-button-next,
          .homepage-brand-product-swiper .swiper-button-prev {
            display: none;
          }
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </section>
  );
}