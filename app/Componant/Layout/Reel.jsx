
/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import useStore from "../../../Data/store";

// Swiper
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, FreeMode } from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/free-mode";

// ==========================================
// API CONFIGURATION
// ==========================================

const RAW_API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const API = RAW_API.replace(/\/+$/, "");

const BASE = API.endsWith("/api")
  ? `${API}/reel`
  : `${API}/api/reel`;

// ==========================================
// API FUNCTION
// ==========================================

async function reelApi(path = "", options = {}) {
  const isForm =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: isForm || !options.body
      ? options.headers || {}
      : {
          "Content-Type": "application/json",
          ...options.headers,
        },
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      json.message || `Request failed (${res.status})`
    );
  }

  return json.data;
}

// ==========================================
// HELPERS
// ==========================================

const taka = (n) =>
  `৳${Number(n || 0).toLocaleString("en-IN")}`;

const productLink = (p) => {
  if (!p?.slug) return "/";

  return `/products/${p.slug}${
    p.variantId ? `?variant=${p.variantId}` : ""
  }`;
};

const round =
  "grid h-11 w-11 place-items-center rounded-full bg-white/15 text-lg text-white backdrop-blur-sm transition hover:bg-white/25 disabled:opacity-30";

// ==========================================
// REEL PLAYER
// ==========================================

function ReelPlayer({ reels, index, setIndex, onClose }) {
  const videoRef = useRef(null);
  const touchY = useRef(null);

  // Sound ON by default
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const reel = reels[index];
  const p = reel?.product;

  // ========================================
  // REEL NAVIGATION
  // ========================================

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

  // ========================================
  // PREVENT BACKGROUND SCROLL
  // ========================================

  useEffect(() => {
    const oldOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = oldOverflow;
    };
  }, []);

  // ========================================
  // KEYBOARD NAVIGATION
  // ========================================

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose();
      }

      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown"
      ) {
        e.preventDefault();
        go(e.key === "ArrowUp" ? -1 : 1);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [go, onClose]);

  // ========================================
  // VIDEO CHANGE
  // ========================================

  useEffect(() => {
    const video = videoRef.current;

    setVideoError(false);
    setPlaying(false);

    if (!video) return;

    // Keep current sound preference.
    video.muted = muted;
    video.volume = 1;

    const playVideo = async () => {
      try {
        await video.play();
      } catch (error) {
        // Sound autoplay may be blocked by browser.
        if (error?.name !== "AbortError") {
          console.warn(
            "Video autoplay unavailable:",
            error
          );
        }
      }
    };

    playVideo();

    return () => {
      video.pause();
    };
  }, [reel?._id, muted]);

  // ========================================
  // PLAY / PAUSE
  // ========================================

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

  // ========================================
  // SOUND ON / OFF
  // ========================================

  const toggleSound = async () => {
    const video = videoRef.current;

    if (!video) return;

    const nextMuted = !muted;

    setMuted(nextMuted);

    video.muted = nextMuted;
    video.volume = 1;

    // If video is paused, start playing.
    if (video.paused) {
      try {
        await video.play();
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.warn(
            "Could not start video:",
            error
          );
        }
      }
    }
  };

  // ========================================
  // RETRY VIDEO
  // ========================================

  const retryVideo = async () => {
    const video = videoRef.current;

    if (!video) return;

    setVideoError(false);

    video.muted = muted;
    video.volume = 1;

    try {
      video.load();
      await video.play();
    } catch (error) {
      if (error?.name !== "AbortError") {
        console.error("Video retry error:", error);
      }
    }
  };

  if (!reel || !p) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reel player"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm"
    >
      {/* Close */}
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className={`${round} absolute right-4 top-4 z-30`}
      >
        ✕
      </button>

      {/* Previous */}
      <button
        type="button"
        aria-label="Previous"
        onClick={() => go(-1)}
        disabled={index === 0}
        className={`${round} absolute left-5 z-20 hidden md:grid`}
      >
        ▲
      </button>

      {/* Next */}
      <button
        type="button"
        aria-label="Next"
        onClick={() => go(1)}
        disabled={index === reels.length - 1}
        className={`${round} absolute right-5 z-20 hidden md:grid`}
      >
        ▼
      </button>

      {/* Video Container */}
      <div
        className="relative h-full w-full overflow-hidden bg-black md:h-[90vh] md:w-auto md:aspect-[9/16] md:rounded-2xl md:shadow-2xl"
        onTouchStart={(e) => {
          touchY.current = e.touches[0].clientY;
        }}
        onTouchEnd={(e) => {
          if (touchY.current === null) return;

          const diff =
            touchY.current -
            e.changedTouches[0].clientY;

          if (Math.abs(diff) > 50) {
            go(diff > 0 ? 1 : -1);
          }

          touchY.current = null;
        }}
      >
        {/* Video */}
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

        {/* Video Error */}
        {videoError && (
          <div className="absolute inset-0 grid place-items-center bg-black/70 p-5 text-center text-white">
            <div>
              <p className="font-semibold">
                ভিডিও লোড করা যাচ্ছে না।
              </p>

              <button
                type="button"
                onClick={retryVideo}
                className="mt-3 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Play Icon */}
        {!playing && !videoError && (
          <button
            type="button"
            aria-label="Play video"
            onClick={togglePlayback}
            className="absolute inset-0 m-auto grid h-16 w-16 place-items-center rounded-full bg-black/50 text-3xl text-white backdrop-blur-sm"
          >
            ▶
          </button>
        )}

        {/* Sound Button */}
        <button
          type="button"
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={toggleSound}
          className="absolute left-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-full bg-black/50 text-xl text-white backdrop-blur-sm transition hover:bg-black/70"
        >
          {muted ? "🔇" : "🔊"}
        </button>

        {/* Product Details */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-5 pb-6 pt-28 text-white">
          <Link
            href={productLink(p)}
            onClick={onClose}
            aria-label={p.name}
            className="pointer-events-auto mb-3 block h-16 w-16 overflow-hidden rounded-xl border border-white/50 bg-white shadow-lg"
          >
            <img
              src={p.image || undefined}
              alt={p.name}
              className="h-full w-full object-contain p-1.5"
            />
          </Link>

          <p className="text-xs font-medium text-white/60">
            {index + 1} / {reels.length}
          </p>

          <p className="mt-1 text-lg font-bold leading-snug">
            {p.name}
          </p>

          {p.variantLabel && (
            <p className="mt-0.5 text-xs text-white/70">
              {p.variantLabel}
            </p>
          )}

          <p className="mt-2 text-xl font-bold text-amber-400">
            {taka(p.price)}

            {p.oldPrice > 0 && (
              <del className="ml-2 text-sm font-normal text-white/50">
                {taka(p.oldPrice)}
              </del>
            )}
          </p>

          <Link
            href={productLink(p)}
            onClick={onClose}
            className="pointer-events-auto mt-4 block rounded-xl bg-[#cb843b] py-3 text-center text-sm font-bold text-white shadow-md transition hover:bg-[#b8732f]"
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
  const title = "Clip to Cart";

  const [reels, setReels] = useState([]);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { addTocart } = useStore();

  // ========================================
  // FETCH PUBLIC REELS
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
            ? data.filter(
                (r) => r?.video && r?.product
              )
            : [];

          setReels(validReels);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Reels load failed"
          );

          console.error("Reels API error:", err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadReels();

    return () => {
      cancelled = true;
    };
  }, []);

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <section className="bg-[#F8EDE3] py-10">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-6 text-2xl font-bold text-amber-900 sm:text-3xl">
            {title}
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
      <section className="bg-[#F8EDE3] py-10">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-3 text-2xl font-bold text-amber-900 sm:text-3xl">
            {title}
          </h2>

          <p className="text-sm text-red-600">
            {error}
          </p>
        </div>
      </section>
    );
  }

  if (!reels.length) return null;

  return (
    <section className="bg-[#F8EDE3] py-10">
      <div className="mx-auto max-w-360 px-4">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight text-amber-900 sm:text-3xl">
            {title}
          </h2>

          <Link
            href="/reels"
            className="rounded-full border border-amber-200 bg-white px-4 py-1.5 text-sm font-medium text-amber-800 transition hover:bg-amber-50"
          >
            See All
          </Link>
        </div>

        {/* Swiper Carousel */}
        <Swiper
          modules={[Pagination, FreeMode]}
          spaceBetween={16}
          slidesPerView={1.35}
          freeMode={{
            enabled: true,
            sticky: true,
          }}
          pagination={{
            clickable: true,
            el: ".clip-to-cart-pagination",
            bulletClass: "clip-bullet",
            bulletActiveClass: "clip-bullet-active",
          }}
          breakpoints={{
            480: {
              slidesPerView: 2.2,
              spaceBetween: 16,
            },
            640: {
              slidesPerView: 2.6,
              spaceBetween: 16,
            },
            768: {
              slidesPerView: 3.2,
              spaceBetween: 18,
            },
            1024: {
              slidesPerView: 4.2,
              spaceBetween: 18,
            },
            1280: {
              slidesPerView: 5,
              spaceBetween: 20,
            },
          }}
          className="!overflow-visible"
        >
          {reels.map((r, i) => {
            const p = r.product;

            return (
              <SwiperSlide key={r._id}>
                <article className="group overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md">
                  {/* Thumbnail */}
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`Play ${p.name}`}
                    className="relative block aspect-[4/5] w-full overflow-hidden"
                  >
                    <img
                      src={r.thumbnail || p.image}
                      alt={p.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />

                    <span className="absolute inset-0 m-auto grid h-14 w-14 place-items-center rounded-full bg-black/45 text-xl text-white shadow-lg backdrop-blur-[2px] transition group-hover:bg-black/55">
                      ▶
                    </span>
                  </button>

                  {/* Floating Product Image */}
                  <div className="relative z-10 -mt-9 flex justify-center">
                    <div className="h-[68px] w-[68px] overflow-hidden rounded-full border-[3px] border-white bg-white shadow-md">
                      <img
                        src={p.image || undefined}
                        alt={p.name}
                        loading="lazy"
                        className="h-full w-full object-contain p-1.5"
                      />
                    </div>
                  </div>

                  {/* Product Info */}
                  <div className="space-y-2.5 px-3.5 pb-4 pt-2.5">
                    <Link
                      href={productLink(p)}
                      className="line-clamp-2 min-h-[2.5rem] text-[13px] font-semibold leading-snug text-amber-800 transition hover:text-amber-600"
                    >
                      {p.name}
                    </Link>

                    {p.variantLabel && (
                      <p className="truncate text-[11px] text-gray-500">
                        {p.variantLabel}
                      </p>
                    )}

                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[15px] font-bold text-gray-900">
                          {taka(p.price)}
                        </p>

                        {p.oldPrice > 0 ? (
                          <del className="text-xs text-gray-400">
                            {taka(p.oldPrice)}
                          </del>
                        ) : (
                          <span className="block h-4" />
                        )}
                      </div>

                      <button
                        type="button"
                        aria-label="Add to cart"
                        disabled={!p.inStock}
                        onClick={() => addTocart(p)}
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gray-900 text-white transition hover:bg-gray-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        🛒
                      </button>
                    </div>
                  </div>
                </article>
              </SwiperSlide>
            );
          })}
        </Swiper>

        {/* Custom Pagination */}
        <div className="clip-to-cart-pagination mt-6 flex justify-center gap-1.5" />
      </div>

      {/* Fullscreen Reel Player */}
      {active !== null && (
        <ReelPlayer
          reels={reels}
          index={active}
          setIndex={setActive}
          onClose={() => setActive(null)}
        />
      )}

      {/* Custom Pagination Styles */}
      <style jsx global>{`
        .clip-bullet {
          width: 8px;
          height: 8px;
          background: #d1d5db;
          border-radius: 9999px;
          opacity: 1;
          transition: all 0.3s ease;
          cursor: pointer;
        }

        .clip-bullet-active {
          width: 24px;
          background: #f59e0b;
        }
      `}</style>
    </section>
  );
}
