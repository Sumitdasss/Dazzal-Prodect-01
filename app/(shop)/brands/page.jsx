
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const ALPHABETS = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

export default function BrandsPage() {
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState("");
  const [activeLetter, setActiveLetter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =========================================
  // FETCH ALL BRANDS
  // GET /api/category/allBrands
  // =========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchBrands = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_BASE}/category/allBrands`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const json = await response.json();

        if (!response.ok || !json.success) {
          throw new Error(
            json.message || "Failed to load brands."
          );
        }

        const allBrands = Array.isArray(json.brands)
          ? json.brands
          : [];

        // Active brands + alphabetical sorting
        const activeBrands = allBrands
          .filter((brand) => brand.isActive !== false)
          .sort((a, b) => {
            const orderDifference =
              (a.sortOrder || 0) - (b.sortOrder || 0);

            if (orderDifference !== 0) {
              return orderDifference;
            }

            return (a.name || "").localeCompare(
              b.name || "",
              undefined,
              { sensitivity: "base" }
            );
          });

        setBrands(activeBrands);
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Brand fetch error:", err);
        setError(err.message || "Something went wrong.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchBrands();

    return () => controller.abort();
  }, []);

  // =========================================
  // SEARCH + A-Z FILTER
  // =========================================

  const filteredBrands = useMemo(() => {
    return brands.filter((brand) => {
      const brandName = (brand.name || "").trim();

      const matchesSearch = brandName
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesLetter =
        activeLetter === "All" ||
        brandName.toUpperCase().startsWith(activeLetter);

      return matchesSearch && matchesLetter;
    });
  }, [brands, search, activeLetter]);

  // =========================================
  // RESET FILTER
  // =========================================

  const resetFilters = () => {
    setSearch("");
    setActiveLetter("All");
  };

  // =========================================
  // LOADING
  // =========================================

  if (loading) {
    return (
      <main className="min-h-screen bg-[#fdfaf4]">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-8 h-5 w-32 animate-pulse rounded bg-gray-200" />

          <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-[430px_1fr]">
            <div className="h-12 animate-pulse rounded-xl bg-gray-200" />
            <div className="h-20 animate-pulse rounded-xl bg-gray-200" />
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {Array.from({ length: 18 }).map((_, index) => (
              <div
                key={index}
                className="h-[130px] animate-pulse rounded-xl border border-gray-200 bg-white"
              />
            ))}
          </div>
        </div>
      </main>
    );
  }

  // =========================================
  // ERROR
  // =========================================

  if (error) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-[#fdfaf4] px-4">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-800">
            Unable to load brands
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {error}
          </p>

          <button
            onClick={() => window.location.reload()}
            className="mt-5 rounded-lg bg-black px-6 py-2.5 text-sm text-white hover:bg-gray-800"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  // =========================================
  // MAIN UI
  // =========================================

  return (
    <main className="min-h-screen bg-[#fdfaf4]">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">

        {/* BREADCRUMB */}

        <nav
          aria-label="Breadcrumb"
          className="mb-7 flex items-center gap-2 text-sm"
        >
          <Link
            href="/"
            className="text-gray-400 transition hover:text-black"
          >
            Home
          </Link>

          <span className="text-gray-400">›</span>

          <span className="font-medium text-gray-900">
            Brands
          </span>
        </nav>

        {/* SEARCH + A-Z FILTER */}

        <div className="mb-6 grid grid-cols-1 items-start gap-4 lg:grid-cols-[430px_1fr]">

          {/* SEARCH */}

          <div className="relative">
            <svg
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 4 4" />
            </svg>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand..."
              aria-label="Search brand"
              className="h-12 w-full rounded-xl border border-gray-300 bg-white pl-11 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-black focus:ring-1 focus:ring-black"
            />
          </div>

          {/* ALPHABET */}

          <div className="flex flex-wrap gap-2">
            {ALPHABETS.map((letter) => {
              const isActive = activeLetter === letter;

              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => setActiveLetter(letter)}
                  aria-pressed={isActive}
                  className={`
                    flex h-9 min-w-9 items-center justify-center
                    rounded-xl border px-3 text-sm font-medium
                    transition-all duration-200
                    ${
                      isActive
                        ? "border-black bg-black text-white"
                        : "border-gray-300 bg-white text-gray-800 hover:border-black hover:bg-gray-50"
                    }
                  `}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </div>

        {/* RESULT COUNT */}

        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing{" "}
            <span className="font-semibold text-gray-900">
              {filteredBrands.length}
            </span>{" "}
            {filteredBrands.length === 1 ? "brand" : "brands"}
          </p>

          {(search || activeLetter !== "All") && (
            <button
              onClick={resetFilters}
              className="text-sm font-medium text-gray-700 underline underline-offset-4 hover:text-black"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* BRAND GRID */}

        {filteredBrands.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">

            {filteredBrands.map((brand) => {
              const logo = brand.brandImage?.url || "";

              return (
                <Link
                  key={brand._id || brand.slug}
                  href={`/brands/${brand.slug}`}
                  title={`Explore ${brand.name}`}
                  className="group flex min-h-[130px] flex-col items-center justify-between rounded-xl border border-[#e5e5e5] bg-white px-3 py-4 transition-all duration-300 hover:-translate-y-1 hover:border-gray-400 hover:shadow-md sm:px-4"
                >
                  {/* BRAND LOGO */}

                  <div className="flex h-[65px] w-full items-center justify-center">
                    {logo ? (
                      <img
                        src={logo}
                        alt={`${brand.name} logo`}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          e.currentTarget.nextElementSibling?.classList.remove(
                            "hidden"
                          );
                        }}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : null}

                    <span
                      className={`${logo ? "hidden" : ""} text-xl font-bold text-gray-800`}
                    >
                      {brand.name}
                    </span>
                  </div>

                  {/* BRAND NAME */}

                  <h3 className="mt-2 line-clamp-1 text-center text-sm font-medium text-gray-900 transition group-hover:text-black">
                    {brand.name}
                  </h3>
                </Link>
              );
            })}
          </div>
        ) : (
          /* EMPTY STATE */

          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white px-5 text-center">
            <svg
              className="mb-4 h-12 w-12 text-gray-300"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 4 4" />
            </svg>

            <h3 className="text-lg font-semibold text-gray-800">
              No brands found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Try another brand name or alphabet.
            </p>

            <button
              onClick={resetFilters}
              className="mt-5 rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
            >
              Show All Brands
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
