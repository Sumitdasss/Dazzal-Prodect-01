/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";

// Product details page route. Change this if your route folder has a different name.
const PRODUCT_PATH = "/Product";

const STORAGE_KEY = "recentlyViewed";
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

const formatPrice = (value) => `৳${Number(value || 0).toLocaleString()}`;

// Reads the list saved by the product details page
function readRecentlyViewed() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const now = Date.now();

    return (Array.isArray(saved) ? saved : []).filter((item) => {
      const viewedAt = Number(item?.viewedAt || 0);
      return item?._id && viewedAt > 0 && now - viewedAt < THIRTY_DAYS;
    });
  } catch {
    return [];
  }
}

export default function RecentlyViewed() {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);

  const load = useCallback(() => {
    setItems(readRecentlyViewed());
    setReady(true);
  }, []);

  useEffect(() => {
    load();

    // same tab: the details page dispatches this event after saving
    window.addEventListener("recentlyViewedUpdated", load);
    // other tabs
    window.addEventListener("storage", load);

    return () => {
      window.removeEventListener("recentlyViewedUpdated", load);
      window.removeEventListener("storage", load);
    };
  }, [load]);

  const clearAll = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setItems([]);
  };

  if (!ready) {
    return (
      <div className="space-y-3 p-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex animate-pulse items-center gap-3">
            <div className="h-16 w-16 rounded-xl bg-gray-100" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-3/4 rounded bg-gray-100" />
              <div className="h-3 w-1/3 rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <p className="p-5 text-center text-[13.5px] text-gray-500">
        No recently viewed products yet.
      </p>
    );
  }

  return (
    <div>
      <ul className="divide-y divide-gray-100">
        {items.map((item) => {
          const image = Array.isArray(item.images) ? item.images[0] : "";
          const hasDiscount =
            item.discountPrice != null &&
            Number(item.discountPrice) > 0 &&
            Number(item.discountPrice) < Number(item.price);
          const price = hasDiscount ? item.discountPrice : item.price;

          return (
            <li key={item._id}>
              <Link
                href={`${PRODUCT_PATH}/${item.slug || item._id}`}
                className="flex items-center gap-3 p-3.5 transition-colors hover:bg-gray-50"
              >
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-white">
                  {image ? (
                    <img
                      src={image}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-contain p-1.5"
                    />
                  ) : (
                    <span className="text-[10px] text-gray-400">No image</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-gray-900">
                    {item.name}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-[13.5px] font-semibold text-orange-600">
                      {Number(price) > 0 ? formatPrice(price) : "TBA"}
                    </span>
                    {hasDiscount && (
                      <span className="text-xs text-gray-400 line-through">
                        {formatPrice(item.price)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-gray-100 p-3 text-center">
        <button
          type="button"
          onClick={clearAll}
          className="text-[12.5px] font-medium text-gray-500 transition-colors hover:text-red-600"
        >
          Clear list
        </button>
      </div>
    </div>
  );
}