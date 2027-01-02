"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Heart,
  GitCompareArrows,
  Eye,
  ShoppingBasket,
  Check,
} from "lucide-react";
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
// PRODUCT CARD  (Flash Sale design)
// ==========================================

const actionButton =
  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-white shadow-[0_2px_8px_rgba(0,0,0,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md xl:h-9 xl:w-9";

function ProductCard({ product, addToCart }) {
  const [added, setAdded] = useState(false);
  const [liked, setLiked] = useState(false);
  const [compared, setCompared] = useState(false);

  useEffect(() => {
    if (!added) return;

    const timer = setTimeout(() => setAdded(false), 1500);

    return () => clearTimeout(timer);
  }, [added]);

  const productUrl = `/products/${product.slug || product._id}`;
  const image = product.image || "/placeholder.png";

  const hasDiscount =
    Number(product.oldPrice) > Number(product.price);
  const discount =
    Number(product.discountPercent) ||
    (hasDiscount
      ? Math.round(
          ((product.oldPrice - product.price) / product.oldPrice) * 100
        )
      : 0);

  const handleCart = () => {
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

              {product.isOfficial && (
                <span className="whitespace-nowrap rounded-full bg-green-700 px-2 py-1 text-[10px] font-bold text-white shadow-md xl:px-3">
                  Official
                </span>
              )}
            </div>

            <div className="flex flex-col items-end gap-1">
              {product.isNewArrival && (
                <span className="whitespace-nowrap rounded-full bg-amber-600 px-2 py-1 text-[10px] font-bold text-white shadow-md xl:px-3">
                  ☀ New Arrival
                </span>
              )}

              {product.isTopSelling && (
                <span className="whitespace-nowrap rounded-full bg-[#4a2c0f] px-2 py-1 text-[10px] font-bold text-white shadow-md xl:px-3">
                  🏆 Top Selling
                </span>
              )}
            </div>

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
                product.inStock ? "text-green-600" : "text-red-500"
              }`}
            >
              {product.inStock ? "In Stock" : "Out of Stock"}
            </span>
          </p>
        </Link>

        {/* PRICE */}

        <div className="flex min-h-8 flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-extrabold tracking-tight text-gray-950 xl:text-xl">
            {money(product.price)}
          </span>

          {hasDiscount && (
            <del className="text-xs font-medium text-gray-400">
              {money(product.oldPrice)}
            </del>
          )}
        </div>

        {/* ADD TO CART + VIEW DETAILS */}

        <div className="mt-auto grid grid-cols-[1fr_36px] items-center gap-1.5 pt-2 xl:grid-cols-[1fr_46px] xl:gap-2">

          <button
            type="button"
            onClick={handleCart}
            disabled={!product.inStock}
            className="flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e8d5bd] bg-white px-1 text-[11px] font-semibold text-[#6b3f0f] shadow-sm transition hover:border-[#6b3f0f] hover:bg-[#fff9f1] disabled:cursor-not-allowed disabled:opacity-50 xl:min-h-[45px] xl:gap-2 xl:px-2 xl:text-sm"
          >
            {added ? <Check size={15} /> : <ShoppingBasket size={15} />}
            {added ? "Added" : "Add to Cart"}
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
// PRODUCT SWIPER
// ==========================================

function ProductSwiper({ products, addToCart }) {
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
            addToCart={addToCart}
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

  const addToCart = useStore((state) => state.addToCart);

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
                  addToCart={addToCart}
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