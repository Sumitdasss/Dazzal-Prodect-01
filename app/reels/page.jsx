/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import useStore from "../../Data/store";

// ==========================================
// API CONFIGURATION
// ==========================================

const RAW_API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

const API = RAW_API.endsWith("/api")
  ? RAW_API
  : `${RAW_API}/api`;

const BASE = `${API}/reel`;

// ==========================================
// API FUNCTION
// ==========================================

async function reelApi(path = "", options = {}) {
  const isForm =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const headers = {
    ...(isForm || !options.body
      ? {}
      : { "Content-Type": "application/json" }),
    ...options.headers,
  };

  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      json.message || `Request failed (${response.status})`
    );
  }

  return json.data;
}

// ==========================================
// HELPERS
// ==========================================

const taka = (value) =>
  `৳${Number(value || 0).toLocaleString("en-IN")}`;

const productLink = (product) => {
  if (!product?.slug) return "/";

  return `/products/${product.slug}${
    product.variantId
      ? `?variant=${product.variantId}`
      : ""
  }`;
};

const roundButton =
  "grid h-11 w-11 place-items-center rounded-full bg-white/15 text-lg text-white backdrop-blur-sm transition hover:bg-white/25 disabled:opacity-30";

// ==========================================
// REEL PLAYER
// ==========================================

function ReelPlayer({
  reels,
  index,
  setIndex,
  onClose,
}) {
  const videoRef = useRef(null);
  const touchY = useRef(null);

  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const reel = reels[index];
  const product = reel?.product;

  const go = useCallback(
    (step) => {
      setIndex((current) =>
        Math.min(
          Math.max(current + step, 0),
          reels.length - 1
        )
      );
    },
    [reels.length, setIndex]
  );

  // Background scroll বন্ধ
  useEffect(() => {
    const oldOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = oldOverflow;
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }

      if (
        event.key === "ArrowUp" ||
        event.key === "ArrowDown"
      ) {
        event.preventDefault();
        go(event.key === "ArrowUp" ? -1 : 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [go, onClose]);

  // Reel পরিবর্তন হলে autoplay
  useEffect(() => {
    setMuted(true);
    setPlaying(false);
    setVideoError(false);

    const video = videoRef.current;

    if (!video) return;

    video.muted = true;

    video.play().catch((error) => {
      if (error?.name !== "AbortError") {
        console.warn("Video autoplay unavailable:", error);
      }
    });
  }, [reel?._id]);

  // Play / Pause
  const togglePlayback = async () => {
    const video = videoRef.current;

    if (!video) return;

    try {
      if (video.paused) {
        await video.play();
      } else {
        video.pause();
      }
    } catch (error) {
      if (error?.name !== "AbortError") {
        console.error("Video playback error:", error);
      }
    }
  };

  // Sound
  const toggleSound = async () => {
    const video = videoRef.current;

    if (!video) return;

    const nextMuted = !muted;

    setMuted(nextMuted);
    video.muted = nextMuted;

    if (video.paused) {
      try {
        await video.play();
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.error(error);
        }
      }
    }
  };

  if (!reel || !product) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Clip to Cart player"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm"
    >
      {/* Close */}
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className={`${roundButton} absolute right-4 top-4 z-30`}
      >
        ✕
      </button>

      {/* Previous */}
      <button
        type="button"
        onClick={() => go(-1)}
        disabled={index === 0}
        className={`${roundButton} absolute left-5 z-20 hidden md:grid`}
      >
        ▲
      </button>

      {/* Next */}
      <button
        type="button"
        onClick={() => go(1)}
        disabled={index === reels.length - 1}
        className={`${roundButton} absolute right-5 z-20 hidden md:grid`}
      >
        ▼
      </button>

      {/* Video Container */}
      <div
        className="relative h-full w-full overflow-hidden bg-black md:h-[90vh] md:w-auto md:aspect-[9/16] md:rounded-2xl"
        onTouchStart={(event) => {
          touchY.current = event.touches[0].clientY;
        }}
        onTouchEnd={(event) => {
          if (touchY.current === null) return;

          const diff =
            touchY.current - event.changedTouches[0].clientY;

          if (Math.abs(diff) > 50) {
            go(diff > 0 ? 1 : -1);
          }

          touchY.current = null;
        }}
      >
        <video
          key={reel._id}
          ref={videoRef}
          src={reel.video}
          poster={reel.thumbnail}
          muted={muted}
          autoPlay
          loop
          playsInline
          preload="auto"
          controls={false}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setVideoError(true)}
          onClick={togglePlayback}
          className="h-full w-full cursor-pointer object-cover"
        />

        {/* Error */}
        {videoError && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-black/80 p-5 text-center text-white">
            <div>
              <p className="font-semibold">
                ভিডিও লোড করা যাচ্ছে না।
              </p>

              <button
                type="button"
                onClick={() => {
                  const video = videoRef.current;

                  if (!video) return;

                  setVideoError(false);
                  video.load();

                  video.play().catch((error) => {
                    if (error?.name !== "AbortError") {
                      console.error(error);
                    }
                  });
                }}
                className="mt-3 rounded-lg bg-white px-5 py-2 text-sm font-semibold text-black"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Play */}
        {!playing && !videoError && (
          <button
            type="button"
            aria-label="Play video"
            onClick={togglePlayback}
            className="absolute inset-0 z-10 m-auto grid h-16 w-16 place-items-center rounded-full bg-black/50 text-3xl text-white backdrop-blur-sm"
          >
            ▶
          </button>
        )}

        {/* Sound */}
        <button
          type="button"
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={toggleSound}
          className="absolute left-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-full bg-black/50 text-white"
        >
          {muted ? "🔇" : "🔊"}
        </button>

        {/* Product Details */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-5 pb-6 pt-28 text-white">
          <Link
            href={productLink(product)}
            onClick={onClose}
            className="pointer-events-auto mb-3 block h-16 w-16 overflow-hidden rounded-xl border border-white/50 bg-white"
          >
            <img
              src={product.image || undefined}
              alt={product.name}
              className="h-full w-full object-contain p-1.5"
            />
          </Link>

          <p className="text-xs text-white/60">
            {index + 1} / {reels.length}
          </p>

          <p className="mt-1 text-lg font-bold">
            {product.name}
          </p>

          {product.variantLabel && (
            <p className="mt-1 text-xs text-white/70">
              {product.variantLabel}
            </p>
          )}

          <p className="mt-2 text-xl font-bold text-amber-400">
            {taka(product.price)}

            {product.oldPrice > 0 && (
              <del className="ml-2 text-sm font-normal text-white/50">
                {taka(product.oldPrice)}
              </del>
            )}
          </p>

          <Link
            href={productLink(product)}
            onClick={onClose}
            className="pointer-events-auto mt-4 block rounded-xl bg-[#cb843b] py-3 text-center text-sm font-bold text-white"
          >
            See Details
          </Link>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// MAIN REELS PAGE
// ==========================================

export default function ReelsPage() {
  const { addTocart } = useStore();

  const [reels, setReels] = useState([]);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dot, setDot] = useState(0);

  const trackRef = useRef(null);

  // ========================================
  // LOAD REELS
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const loadReels = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await reelApi("/getPublicReels");

        if (!cancelled) {
          const validReels = Array.isArray(data)
            ? data.filter((r) => r?.video && r?.product)
            : [];

          setReels(validReels);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Reels load failed");
          console.error("Reels API error:", err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadReels();

    return () => {
      cancelled = true;
    };
  }, []);

  // ========================================
  // CAROUSEL SCROLL
  // ========================================

  const scrollToCard = (index) => {
    const track = trackRef.current;

    if (!track) return;

    const cards = track.children;
    const card = cards[index];

    if (!card) return;

    track.scrollTo({
      left: card.offsetLeft - cards[0].offsetLeft,
      behavior: "smooth",
    });
  };

  const scrollNext = () => {
    const track = trackRef.current;

    if (!track) return;

    track.scrollBy({
      left: track.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  const scrollPrevious = () => {
    const track = trackRef.current;

    if (!track) return;

    track.scrollBy({
      left: -track.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  const handleScroll = () => {
    const track = trackRef.current;

    if (!track || !track.children.length) return;

    const first = track.children[0];
    const second = track.children[1];

    const step = second
      ? second.offsetLeft - first.offsetLeft
      : first.offsetWidth;

    if (step <= 0) return;

    const current = Math.round(track.scrollLeft / step);

    setDot(Math.min(current, reels.length - 1));
  };

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <section className="bg-white py-10">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <h2 className="mb-5 text-3xl font-bold text-[#68401f]">
            Clip to Cart
          </h2>

          <p className="text-sm text-gray-500">
            Loading clips...
          </p>
        </div>
      </section>
    );
  }

  // ========================================
  // ERROR
  // ========================================

  if (error) {
    return (
      <section className="bg-white py-10">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <h2 className="mb-3 text-3xl font-bold text-[#68401f]">
            Clip to Cart
          </h2>

          <p className="text-sm text-red-600">{error}</p>
        </div>
      </section>
    );
  }

  if (!reels.length) return null;

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <section className="bg-white py-8 md:py-10">
      <div className="mx-auto max-w-[1440px] px-4 md:px-8">

        {/* Breadcrumb */}
        <div className="mb-5 flex items-center gap-2 text-sm text-gray-500">
          <Link href="/" className="hover:text-amber-700">
            Home
          </Link>

          <span>›</span>

          <span className="font-medium text-gray-800">
            Clip To Cart
          </span>
        </div>

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight text-[#68401f] md:text-3xl">
            Clip to Cart
          </h2>

          <div className="hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={scrollPrevious}
              className="grid h-9 w-9 place-items-center rounded-full border text-gray-700 transition hover:bg-gray-100"
              aria-label="Previous clips"
            >
              ←
            </button>

            <button
              type="button"
              onClick={scrollNext}
              className="grid h-9 w-9 place-items-center rounded-full border text-gray-700 transition hover:bg-gray-100"
              aria-label="Next clips"
            >
              →
            </button>
          </div>
        </div>

        {/* =================================
            REEL CAROUSEL
        ================================= */}

        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-4"
        >
          {reels.map((reel, index) => {
            const product = reel.product;

            return (
              <article
                key={reel._id}
                className="group w-[70%] shrink-0 snap-start overflow-hidden bg-white sm:w-[40%] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)]"
              >

                {/* Video Thumbnail */}
                <button
                  type="button"
                  onClick={() => setActive(index)}
                  aria-label={`Play ${product.name}`}
                  className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-black"
                >
                  <img
                    src={reel.thumbnail || product.image || undefined}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />

                  {/* Play Button */}
                  <span className="absolute inset-0 m-auto grid h-14 w-14 place-items-center rounded-full bg-black/50 text-xl text-white shadow-lg backdrop-blur-sm transition group-hover:scale-110">
                    ▶
                  </span>
                </button>

                {/* Product Image */}
                <div className="relative z-10 -mt-8 flex justify-center">
                  <Link
                    href={productLink(product)}
                    className="h-[66px] w-[66px] overflow-hidden rounded-full border-[3px] border-white bg-white shadow-md"
                  >
                    <img
                      src={product.image || undefined}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-contain p-1.5"
                    />
                  </Link>
                </div>

                {/* Product Information */}
                <div className="space-y-3 px-3 pb-3 pt-2.5 sm:px-3.5">

                  {/* Product Name */}
                  <Link
                    href={productLink(product)}
                    className="line-clamp-2 min-h-[2.5rem] text-[13px] font-semibold leading-snug text-[#b17b3e] transition hover:text-amber-700"
                  >
                    {product.name}
                  </Link>

                  {/* Variant */}
                  {product.variantLabel && (
                    <p className="truncate text-[11px] text-gray-500">
                      {product.variantLabel}
                    </p>
                  )}

                  {/* Price + Cart */}
                  <div className="flex min-h-[48px] items-center justify-between gap-2">

                    <div>
                      <p className="text-[16px] font-bold text-gray-900">
                        {taka(product.price)}
                      </p>

                      {product.oldPrice > 0 ? (
                        <del className="text-xs text-gray-400">
                          {taka(product.oldPrice)}
                        </del>
                      ) : (
                        <span className="block h-4" />
                      )}
                    </div>

                    {/* Add To Cart */}
                    <button
                      type="button"
                      aria-label="Add to cart"
                      disabled={!product.inStock}
                      onClick={() => addTocart(product)}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#111715] text-lg text-white transition hover:bg-amber-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      🛍
                    </button>

                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* =================================
            PAGINATION DOTS
        ================================= */}

        {reels.length > 1 && (
          <div className="mt-5 flex justify-center gap-1.5">
            {reels.map((reel, index) => (
              <button
                key={reel._id}
                type="button"
                aria-label={`Go to clip ${index + 1}`}
                onClick={() => scrollToCard(index)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  dot === index
                    ? "w-6 bg-amber-600"
                    : "w-2 bg-gray-300 hover:bg-gray-400"
                }`}
              />
            ))}
          </div>
        )}

      </div>

      {/* =================================
          FULLSCREEN PLAYER
      ================================= */}

      {active !== null && (
        <ReelPlayer
          reels={reels}
          index={active}
          setIndex={setActive}
          onClose={() => setActive(null)}
        />
      )}
    </section>
  );
}
