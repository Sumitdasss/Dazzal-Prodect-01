/* eslint-disable react-hooks/refs */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Star, Camera, X } from "lucide-react";

// =====================================================
// CONFIG  (change these if your backend routes differ)
// =====================================================
const API_BASE =
  process.env.NEXT_PUBLIC_API_URL||
  "http://localhost:5000/api";

// GET  -> { reviews, total, average, counts, page, limit, totalPages }   (getProductReviews)
// POST -> multipart/form-data                                            (createReview)
const reviewsUrl = (productId) =>
  `${API_BASE.replace(/\/+$/, "")}/products/${encodeURIComponent(productId)}/reviews`;

// multer field name used by the review upload route: upload.array("images", 5)
const REVIEW_IMAGE_FIELD = "images";

const PAGE_SIZE = 10;
const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_NAME = 80; // schema: name maxlength 80
const MAX_REVIEW = 3000; // schema: review maxlength 3000

const EMPTY_COUNTS = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

// =====================================================
// SMALL HELPERS
// =====================================================
function Stars({ value = 0, size = 16 }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={
            n <= Math.round(value)
              ? "fill-amber-400 text-amber-400"
              : "fill-gray-200 text-gray-200"
          }
        />
      ))}
    </div>
  );
}

const formatDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// =====================================================
// MAIN COMPONENT
// =====================================================
export default function ProductReviews({ product }) {
  const productId = product?._id;

  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    average: 0,
    counts: EMPTY_COUNTS,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState("");

  // form
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [images, setImages] = useState([]); // [{ file, url }]
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState(null); // { type, text }
  const fileInputRef = useRef(null);

  const [lightbox, setLightbox] = useState("");

  // ---------------------------------------------------
  // LOAD REVIEWS
  // ---------------------------------------------------
  const fetchReviews = useCallback(
    async (pageToLoad, { append = false, signal } = {}) => {
      if (!productId) return;

      try {
        if (append) setLoadingMore(true);
        else setLoading(true);
        setLoadError("");

        const response = await fetch(
          `${reviewsUrl(productId)}?page=${pageToLoad}&limit=${PAGE_SIZE}`,
          { signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load reviews");
        }

        const list = Array.isArray(data.reviews)
          ? data.reviews
          : Array.isArray(data.data)
            ? data.data
            : [];

        setReviews((prev) => (append ? [...prev, ...list] : list));
        setSummary({
          total: Number(data.total) || 0,
          average: Number(data.average) || 0,
          counts: { ...EMPTY_COUNTS, ...(data.counts || {}) },
        });
        setPage(Number(data.page) || pageToLoad);
        setTotalPages(Number(data.totalPages) || 1);
      } catch (error) {
        if (error.name === "AbortError") return;
        console.error("Load reviews error:", error);
        setLoadError(error.message || "Failed to load reviews");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [productId]
  );

  useEffect(() => {
    const controller = new AbortController();
    setReviews([]);
    fetchReviews(1, { signal: controller.signal });
    return () => controller.abort();
  }, [fetchReviews]);

  // free preview URLs on unmount
  const imagesRef = useRef(images);
  imagesRef.current = images;
  useEffect(() => {
    return () => {
      imagesRef.current.forEach((image) => URL.revokeObjectURL(image.url));
    };
  }, []);

  // lightbox: close with Escape
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e) => e.key === "Escape" && setLightbox("");
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightbox]);

  // ---------------------------------------------------
  // IMAGES
  // ---------------------------------------------------
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const valid = files.filter(
      (file) => file.type.startsWith("image/") && file.size <= MAX_IMAGE_SIZE
    );

    if (valid.length !== files.length) {
      setFormMessage({
        type: "error",
        text: "Only image files up to 5MB are allowed.",
      });
    } else {
      setFormMessage(null);
    }

    const room = MAX_IMAGES - images.length;
    if (valid.length > room) {
      setFormMessage({
        type: "error",
        text: `You can upload up to ${MAX_IMAGES} images.`,
      });
    }

    const added = valid
      .slice(0, Math.max(room, 0))
      .map((file) => ({ file, url: URL.createObjectURL(file) }));

    if (added.length) setImages((prev) => [...prev, ...added]);
  };

  const removeImage = (index) => {
    setImages((prev) => {
      const next = [...prev];
      const [removed] = next.splice(index, 1);
      if (removed) URL.revokeObjectURL(removed.url);
      return next;
    });
  };

  // ---------------------------------------------------
  // SUBMIT
  // ---------------------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !productId) return;

    const cleanName = name.trim();
    const cleanReview = reviewText.trim();

    if (!cleanName) {
      setFormMessage({ type: "error", text: "Please enter your name." });
      return;
    }
    if (!rating) {
      setFormMessage({ type: "error", text: "Please select a rating." });
      return;
    }
    if (!cleanReview) {
      setFormMessage({ type: "error", text: "Please write your review." });
      return;
    }

    try {
      setSubmitting(true);
      setFormMessage(null);

      const body = new FormData();
      body.append("name", cleanName);
      body.append("rating", String(rating));
      body.append("review", cleanReview);
      body.append("productSlug", product?.slug || "");
      body.append("productName", product?.name || "");
      images.forEach(({ file }) => body.append(REVIEW_IMAGE_FIELD, file));

      const response = await fetch(reviewsUrl(productId), {
        method: "POST",
        body,
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.message || "Failed to submit review");
      }

      images.forEach((image) => URL.revokeObjectURL(image.url));
      setImages([]);
      setName("");
      setRating(0);
      setReviewText("");
      setFormMessage({
        type: "success",
        text: "Thank you! Your review has been submitted.",
      });

      fetchReviews(1);
    } catch (error) {
      console.error("Submit review error:", error);
      setFormMessage({
        type: "error",
        text: error.message || "Something went wrong. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!productId) return null;

  const shownRating = hoverRating || rating;
  const total = summary.total;

  // =====================================================
  // UI
  // =====================================================
  return (
    <section id="reviews" className="mt-16 sm:mt-20">
      <div className="mb-6">
        <h2 className="text-[22px] sm:text-[24px] font-semibold text-gray-900 tracking-tight">
          Customer Reviews
        </h2>
        <p className="mt-1 text-[14px] text-gray-500">
          What buyers say about {product?.name || "this product"}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr] lg:gap-8 items-start">
        {/* ========== LEFT: SUMMARY + FORM ========== */}
        <div className="space-y-6">
          {/* Summary */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="text-[44px] font-bold leading-none text-gray-900">
                {total > 0 ? summary.average.toFixed(1) : "0.0"}
              </div>
              <div>
                <Stars value={summary.average} size={18} />
                <p className="mt-1 text-[13px] text-gray-500">
                  {total} {total === 1 ? "review" : "reviews"}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = Number(summary.counts[star]) || 0;
                const percent = total > 0 ? (count / total) * 100 : 0;

                return (
                  <div key={star} className="flex items-center gap-3 text-[13px]">
                    <span className="w-8 shrink-0 text-gray-600">{star} ★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="w-7 shrink-0 text-right text-gray-500">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <h3 className="text-[16px] font-semibold text-gray-900">
              Write a review
            </h3>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-gray-600">
                Your rating
              </label>
              <div
                className="flex items-center gap-1"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHoverRating(n)}
                    onClick={() => setRating(n)}
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    className="p-0.5"
                  >
                    <Star
                      size={28}
                      className={
                        n <= shownRating
                          ? "fill-amber-400 text-amber-400"
                          : "fill-gray-200 text-gray-200"
                      }
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-gray-600">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={MAX_NAME}
                placeholder="Your name"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-[14px] outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-gray-600">
                Review
              </label>
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                maxLength={MAX_REVIEW}
                rows={5}
                placeholder="Share your experience with this product..."
                className="w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-[14px] outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
              />
              <p className="mt-1 text-right text-[12px] text-gray-400">
                {reviewText.length}/{MAX_REVIEW}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-gray-600">
                Photos (optional)
              </label>
              <div className="flex flex-wrap gap-3">
                {images.map((image, index) => (
                  <div
                    key={image.url}
                    className="relative h-20 w-20 overflow-hidden rounded-xl border border-gray-200 bg-gray-50"
                  >
                    <img
                      src={image.url}
                      alt={`Review photo ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label="Remove photo"
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}

                {images.length < MAX_IMAGES && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gray-300 text-gray-400 transition hover:border-orange-400 hover:text-orange-500"
                  >
                    <Camera size={20} />
                    <span className="text-[11px]">Add</span>
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
                className="hidden"
              />
              <p className="mt-1.5 text-[12px] text-gray-400">
                Up to {MAX_IMAGES} images, 5MB each.
              </p>
            </div>

            {formMessage && (
              <div
                role="status"
                className={`rounded-xl px-4 py-3 text-[13px] ${
                  formMessage.type === "success"
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border border-rose-200 bg-rose-50 text-rose-600"
                }`}
              >
                {formMessage.text}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-[48px] w-full rounded-2xl bg-orange-500 text-[14.5px] font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:bg-orange-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </form>
        </div>

        {/* ========== RIGHT: REVIEW LIST ========== */}
        <div className="space-y-4">
          {loading ? (
            <div className="space-y-4">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5"
                >
                  <div className="h-4 w-1/4 rounded bg-gray-100" />
                  <div className="mt-3 h-3 w-1/3 rounded bg-gray-100" />
                  <div className="mt-4 h-3 w-full rounded bg-gray-100" />
                  <div className="mt-2 h-3 w-4/5 rounded bg-gray-100" />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-[14px] text-rose-600">
              {loadError}{" "}
              <button
                type="button"
                onClick={() => fetchReviews(1)}
                className="font-semibold underline"
              >
                Try again
              </button>
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
              <p className="text-[15px] font-medium text-gray-800">
                No reviews yet
              </p>
              <p className="mt-1 text-[13.5px] text-gray-500">
                Be the first to review this product.
              </p>
            </div>
          ) : (
            <>
              {reviews.map((item) => {
                const author = item.name || item.userName || "Anonymous";
                const text = item.review || item.comment || "";

                return (
                  <article
                    key={item._id}
                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-[15px] font-semibold uppercase text-orange-700">
                          {author.charAt(0)}
                        </div>
                        <div>
                          <p className="text-[14px] font-semibold text-gray-900">
                            {author}
                          </p>
                          <p className="text-[12px] text-gray-400">
                            {formatDate(item.createdAt)}
                          </p>
                        </div>
                      </div>
                      <Stars value={item.rating} size={15} />
                    </div>

                    {/* React escapes this text, so no HTML is rendered */}
                    <p className="mt-4 whitespace-pre-line break-words text-[14px] leading-7 text-gray-700">
                      {text}
                    </p>

                    {Array.isArray(item.images) && item.images.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-3">
                        {item.images.map((image, index) => (
                          <button
                            key={image._id || `${image.url}-${index}`}
                            type="button"
                            onClick={() => setLightbox(image.url)}
                            className="h-20 w-20 overflow-hidden rounded-xl border border-gray-200 bg-gray-50"
                          >
                            <img
                              src={image.url}
                              alt={`Review photo ${index + 1} by ${author}`}
                              loading="lazy"
                              className="h-full w-full object-cover transition hover:scale-105"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}

              {page < totalPages && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => fetchReviews(page + 1, { append: true })}
                    disabled={loadingMore}
                    className="rounded-full border border-gray-300 bg-white px-6 py-2.5 text-[13.5px] font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
                  >
                    {loadingMore ? "Loading..." : "Load more reviews"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setLightbox("")}
        >
          <button
            type="button"
            onClick={() => setLightbox("")}
            aria-label="Close"
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-gray-800"
          >
            <X size={20} />
          </button>
          <img
            src={lightbox}
            alt="Review photo"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </section>
  );
}