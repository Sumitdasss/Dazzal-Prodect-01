
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const API_ORIGIN = API_BASE.replace(/\/api\/?$/, "");

function getImageSrc(image) {
  if (!image) return "/images/placeholder.png";

  const imageUrl =
    typeof image === "string"
      ? image
      : image.url || image.secure_url || image.src;

  if (!imageUrl) return "/images/placeholder.png";

  if (imageUrl.startsWith("http")) return imageUrl;

  return `${API_ORIGIN}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(`${API_BASE}/category/tree`);

        if (!response.ok) {
          throw new Error("Category load failed");
        }

        const result = await response.json();

        const mainCategories =
          result.categories || result.data || [];

        setCategories(
          Array.isArray(mainCategories) ? mainCategories : []
        );
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return (
    <main className="mx-auto max-w-[1300px] px-5 py-8">

      {/* Breadcrumb Path */}
      <div className="mb-5 flex items-center gap-2 text-sm">
        <Link
          href="/"
          className="text-gray-500 transition hover:text-black"
        >
          Home
        </Link>

        <span className="text-gray-400">›</span>

        <span className="font-medium text-black">
          Categories
        </span>
      </div>

      <h1 className="mb-8 text-3xl font-bold">
        Categories
      </h1>

      {loading && (
        <div className="py-20 text-center">
          Loading categories...
        </div>
      )}

      {error && (
        <div className="py-20 text-center text-red-500">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8">
          {categories.map((category) => (
            <Link
              key={category._id}
              href={`/categories/${category.slug}`}
              className="group flex flex-col items-center"
            >
              <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-[30px] bg-[#f5f5f5] p-5">
                <img
                  src={getImageSrc(category.image)}
                  alt={category.name}
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <p className="mt-3 text-center text-sm font-medium">
                {category.name}
              </p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
