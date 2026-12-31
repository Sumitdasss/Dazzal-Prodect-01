
/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";

import { showReviewToast } from "../Componant/Layout/showReviewToast";
import useStore from "../../Data/store";

// =====================================================
// CONFIG
// =====================================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

const API_ORIGIN = API_BASE.replace(/\/api\/?$/i, "");

const CATEGORY_BASE = "/categories";
const PAGE_SIZE = 12;
const SEARCH_LIMIT = 200;
const BRAND_COLOR = "#6b3b0a";

const CHILD_KEYS = [
  "children",
  "subCategories",
  "childCategories",
  "subChildCategories",
  "subChildren",
];

const INITIAL_FILTERS = {
  price: null,
  stock: [],
  colors: [],
  memory: [],
  sizes: [],
  rating: 0,
  tags: [],
  specifications: {},
};

// =====================================================
// GENERAL HELPERS
// =====================================================

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatPrice(value) {
  return `৳${Math.round(
    Number(value) || 0
  ).toLocaleString("en-IN")}`;
}

function getImageSrc(image) {
  if (!image) return "";

  const url =
    typeof image === "string"
      ? image
      : image.url ||
        image.secure_url ||
        image.src ||
        image.image ||
        image.imageUrl ||
        "";

  if (!url) return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(url)) {
    return url;
  }

  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
}

function getProductImage(product) {
  const images = product?.images;

  if (Array.isArray(images) && images.length) {
    return (
      getImageSrc(images[0]) ||
      getImageSrc(product?.image) ||
      "/images/placeholder.png"
    );
  }

  if (typeof images === "string") {
    return (
      getImageSrc(images) ||
      getImageSrc(product?.image) ||
      "/images/placeholder.png"
    );
  }

  return (
    getImageSrc(product?.image) ||
    getImageSrc(product?.thumbnail) ||
    "/images/placeholder.png"
  );
}

function getBrandName(brand) {
  if (!brand) return "";

  if (typeof brand === "string") {
    return brand.trim();
  }

  return String(
    brand.name || brand.title || ""
  ).trim();
}

function getBrandSlug(brand) {
  if (!brand) return "";

  if (typeof brand === "string") {
    return slugify(brand);
  }

  return slugify(
    brand.slug || brand.name || brand.title || ""
  );
}

// Schema-এর brandSlug অগ্রাধিকার

function getProductBrandSlug(product) {
  if (!product) return "";

  if (product.brandSlug) {
    return String(product.brandSlug)
      .trim()
      .toLowerCase();
  }

  return getBrandSlug(product.brand);
}

function normalizeProductList(json) {
  if (Array.isArray(json)) return json;

  const candidates = [
    json?.products,
    json?.data?.products,
    json?.data?.data?.products,
    json?.result?.products,
    json?.result,
    json?.data,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  return [];
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeText(value) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "object") {
    return String(
      value.name ||
      value.value ||
      value.title ||
      ""
    ).trim();
  }

  return String(value).trim();
}

// =====================================================
// CATEGORY HELPERS
// =====================================================

function getChildren(node) {
  if (!node) return [];

  for (const key of CHILD_KEYS) {
    if (
      Array.isArray(node[key]) &&
      node[key].length
    ) {
      return node[key];
    }
  }

  return [];
}

function findBySlug(
  nodes,
  slug,
  parentSlug = "",
  path = []
) {
  const target = slugify(slug);
  const parentTarget = slugify(parentSlug);

  if (!target) return null;

  for (const node of nodes || []) {
    if (!node) continue;

    const current = [...path, node];

    const currentSlug = slugify(
      node.slug || node.name
    );

    if (currentSlug === target) {
      if (!parentTarget) {
        return {
          node,
          path: current,
          level: path.length,
        };
      }

      const parent = current[current.length - 2];

      if (
        parent &&
        slugify(parent.slug || parent.name) === parentTarget
      ) {
        return {
          node,
          path: current,
          level: path.length,
        };
      }
    }

    for (const key of CHILD_KEYS) {
      const nested = asArray(node[key]);

      if (nested.length) {
        const found = findBySlug(
          nested,
          slug,
          parentSlug,
          current
        );

        if (found) return found;
      }
    }
  }

  return null;
}

// =====================================================
// CATEGORY INDEX
// =====================================================

function buildCategoryIndex(nodes, map = new Map()) {
  for (const node of nodes || []) {
    if (!node || typeof node !== "object") {
      continue;
    }

    if (node._id) {
      map.set(String(node._id), node);
    }

    for (const key of CHILD_KEYS) {
      const nested = asArray(node[key]);

      if (nested.length) {
        buildCategoryIndex(nested, map);
      }
    }
  }

  return map;
}

function getLeafCategory(product, index) {
  const levelFields = [
    "category",
    "subCategory",
    "childCategory",
    "subChildCategory",
  ];

  for (const field of [...levelFields].reverse()) {
    const value = product?.[field];

    const id =
      typeof value === "object"
        ? value?._id || value?.id || ""
        : value || "";

    if (!id) continue;

    if (index.has(String(id))) {
      return index.get(String(id));
    }

    if (
      typeof value === "object" &&
      value?.name
    ) {
      return value;
    }
  }

  return null;
}

function brandCategoryLabel(brandName, categoryName) {
  const name = String(categoryName || "").trim();

  if (!brandName) return name;

  return name
    .toLowerCase()
    .includes(brandName.toLowerCase())
    ? name
    : `${brandName} ${name}`;
}

// =====================================================
// BRAND HELPERS
// =====================================================

function getConfiguredBrands(node) {
  if (!node) return [];

  return [
    ...asArray(node.brands),
    ...asArray(node.categoryBrands),
  ];
}

// Category এবং তার সব Child-এর Brand সংগ্রহ করবে

function collectCategoryBrands(root) {
  const brandMap = new Map();

  function walk(category) {
    if (!category) return;

    getConfiguredBrands(category).forEach((brand) => {
      const name = getBrandName(brand);

      if (!name) return;

      const brandSlug =
        getBrandSlug(brand) || slugify(name);

      if (!brandMap.has(brandSlug)) {
        brandMap.set(brandSlug, {
          name,
          slug: brandSlug,
        });
      }
    });

    getChildren(category).forEach(walk);
  }

  walk(root);

  return [...brandMap.values()].sort(
    (a, b) => a.name.localeCompare(b.name)
  );
}

// Search result-এর product থেকে Brand List তৈরি

function collectProductBrands(products) {
  const brandMap = new Map();

  products.forEach((product) => {
    const name = getBrandName(product.brand);
    const slug = getProductBrandSlug(product);

    if (
      !name ||
      !slug ||
      /^[a-f0-9]{24}$/i.test(name)
    ) {
      return;
    }

    if (!brandMap.has(slug)) {
      brandMap.set(slug, {
        name,
        slug,
      });
    }
  });

  return [...brandMap.values()].sort(
    (a, b) => a.name.localeCompare(b.name)
  );
}

// =====================================================
// BANNER HELPERS
// =====================================================

function resolveBanners(node) {
  if (!node) return [];

  const raw = Array.isArray(node.bannerImages)
    ? node.bannerImages
    : [];

  return raw
    .map((item, index) => {
      const image =
        typeof item === "string"
          ? item
          : item?.url ||
            item?.image ||
            item?.imageUrl ||
            item?.bannerImage ||
            item?.desktopImage ||
            item?.mobileImage ||
            "";

      return {
        src: getImageSrc(image),

        link:
          typeof item === "object"
            ? item?.link || item?.href || ""
            : "",

        alt:
          item?.alt ||
          `${node.name || "Banner"} ${index + 1}`,

        sortOrder: Number(item?.sortOrder) || 0,
      };
    })
    .filter((item) => item.src)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

// =====================================================
// PRODUCT HELPERS
// =====================================================

function totalStock(product) {
  if (
    Array.isArray(product?.variants) &&
    product.variants.length
  ) {
    return product.variants.reduce(
      (sum, variant) =>
        sum + (Number(variant.stock) || 0),
      0
    );
  }

  return Number(product?.stock) || 0;
}

function sellPrice(product) {
  const discountPrice =
    Number(product?.discountPrice);

  const price = Number(product?.price) || 0;

  return discountPrice > 0 && discountPrice < price
    ? discountPrice
    : price;
}

function discountPercent(product) {
  const price = Number(product?.price) || 0;
  const sell = sellPrice(product);

  if (price > 0 && sell < price) {
    return Math.round((1 - sell / price) * 100);
  }

  return Number(product?.discountPercentage) || 0;
}

// =====================================================
// COLOR HELPERS
// =====================================================

function colorNames(product) {
  const output = new Set();

  (product?.colors || []).forEach((color) => {
    if (
      typeof color === "string" &&
      color.trim()
    ) {
      output.add(color.trim());
    } else if (
      color?.name &&
      String(color.name).trim()
    ) {
      output.add(String(color.name).trim());
    }
  });

  (product?.variants || []).forEach((variant) => {
    if (
      variant?.color?.name &&
      String(variant.color.name).trim()
    ) {
      output.add(
        String(variant.color.name).trim()
      );
    } else if (
      typeof variant?.color === "string" &&
      variant.color.trim()
    ) {
      output.add(variant.color.trim());
    }
  });

  return [...output];
}

function getColorOptions(products) {
  const colorMap = new Map();

  products.forEach((product) => {
    (product.colors || []).forEach((color) => {
      const name =
        typeof color === "string"
          ? color.trim()
          : color?.name?.trim();

      if (!name) return;

      if (!colorMap.has(name)) {
        colorMap.set(
          name,
          typeof color === "object"
            ? color.code || ""
            : ""
        );
      }
    });

    (product.variants || []).forEach((variant) => {
      const name =
        variant?.color?.name?.trim() ||
        (
          typeof variant?.color === "string"
            ? variant.color.trim()
            : ""
        );

      if (!name || colorMap.has(name)) return;

      colorMap.set(
        name,
        variant?.color?.code || ""
      );
    });
  });

  return [...colorMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, code]) => ({
      value: name,
      label: name,
      swatch: code || null,
    }));
}

// =====================================================
// RAM + STORAGE HELPERS
// =====================================================

function memoryLabels(product) {
  const output = new Set();

  (product?.variants || []).forEach((variant) => {
    const ram = String(variant?.ram || "")
      .replace(/gb/i, "")
      .trim();

    const storage = String(
      variant?.storage || ""
    ).trim();

    if (ram && storage) {
      output.add(`${ram}/${storage}`);
    } else if (storage) {
      output.add(storage);
    } else if (ram) {
      output.add(`${ram}GB`);
    }
  });

  (product?.ram || []).forEach((ram) => {
    const cleaned = String(ram || "").trim();

    if (cleaned) {
      output.add(cleaned);
    }
  });

  return [...output];
}

function productMatchesMemory(product, selectedMemories) {
  if (!selectedMemories.length) return true;

  const productMemories = memoryLabels(product);

  return selectedMemories.some((selected) =>
    productMemories.some((memory) => {
      if (memory === selected) return true;

      const normalize = (value) =>
        String(value)
          .toLowerCase()
          .replace(/\s+/g, "")
          .replace(/gb/g, "");

      return normalize(memory) === normalize(selected);
    })
  );
}

// =====================================================
// SPECIFICATIONS
// =====================================================

function getProductSpecifications(product) {
  const raw = product?.specifications;

  if (Array.isArray(raw)) {
    return raw
      .map((item) => ({
        name: String(
          item?.name ||
          item?.key ||
          item?.title ||
          item?.label ||
          ""
        ).trim(),

        value:
          item?.value ??
          item?.values ??
          item?.description ??
          "",
      }))
      .filter(
        (item) =>
          item.name &&
          item.value !== ""
      );
  }

  if (raw && typeof raw === "object") {
    return Object.entries(raw)
      .map(([name, value]) => ({
        name: String(name).trim(),
        value,
      }))
      .filter(
        (item) =>
          item.name &&
          item.value !== ""
      );
  }

  return [];
}

function valuesToArray(value) {
  if (Array.isArray(value)) {
    return value.flatMap(valuesToArray);
  }

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return [];
  }

  if (typeof value === "object") {
    return valuesToArray(
      value.value ??
      value.name ??
      value.title ??
      ""
    );
  }

  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

// =====================================================
// API
// =====================================================

async function fetchCategoryTree() {
  const response = await fetch(
    `${API_BASE}/category/tree`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error("Category load failed");
  }

  const json = await response.json();

  const list =
    json?.categories ||
    json?.data?.categories ||
    json?.data?.data?.categories ||
    json?.data ||
    [];

  return Array.isArray(list) ? list : [];
}

// =====================================================
// FETCH CATEGORY PRODUCTS
// =====================================================

async function fetchProducts(categorySlug) {
  const url = new URL(`${API_BASE}/products/all`);

  if (categorySlug) {
    url.searchParams.set("category", categorySlug);
  }

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Product load failed");
  }

  const json = await response.json();

  return normalizeProductList(json);
}

// =====================================================
// FETCH SEARCH RESULTS
// =====================================================

async function fetchSearchResults(query, signal) {
  const url = new URL(
    `${API_BASE}/products/search/smart`
  );

  url.searchParams.set("search", query);
  url.searchParams.set("limit", String(SEARCH_LIMIT));

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error("Search failed");
  }

  const json = await response.json();

  return {
    products: normalizeProductList(json),

    didYouMean: json?.didYouMean || "",

    matchedCategories: Array.isArray(
      json?.matchedCategories
    )
      ? json.matchedCategories
      : [],
  };
}

const searchHref = (query) =>
  `/search?search=${encodeURIComponent(query)}`;

// =====================================================
// SMALL UI COMPONENTS
// =====================================================

function Chevron({ open }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={`transition-transform ${
        open ? "rotate-180" : ""
      }`}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function FilterSection({
  title,
  children,
  defaultOpen = true,
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="mb-3 sm:mb-4">
      <button
        type="button"
        onClick={() =>
          setOpen((value) => !value)
        }
        className="flex w-full items-center justify-between rounded-lg bg-[#f6f1ec] px-2.5 py-2 text-left text-[12px] font-semibold text-gray-800 sm:px-3 sm:py-2.5 sm:text-[13px]"
      >
        {title}
        <Chevron open={open} />
      </button>

      {open && (
        <div className="px-1 pt-2.5 sm:pt-3">
          {children}
        </div>
      )}
    </div>
  );
}

function EmptyHint({
  children = "Product add করলে এখানে option আসবে",
}) {
  return (
    <p className="px-2 text-[11px] text-gray-400 sm:text-xs">
      {children}
    </p>
  );
}

function CheckList({
  items,
  selected,
  onToggle,
  columns = 2,
}) {
  if (!items.length) return <EmptyHint />;

  return (
    <div
      className={`grid gap-x-2 gap-y-2 sm:gap-x-3 sm:gap-y-2.5 ${
        columns === 2
          ? "grid-cols-2"
          : "grid-cols-1"
      }`}
    >
      {items.map((item) => {
        const { value, label, swatch } =
          typeof item === "string"
            ? { value: item, label: item }
            : item;

        const checked = selected.includes(value);

        return (
          <label
            key={value}
            className="flex cursor-pointer items-start gap-1.5 text-[11px] text-gray-600 sm:gap-2 sm:text-xs"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => onToggle(value)}
              className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#6b3b0a]"
            />

            <span className="flex items-center gap-1.5 leading-tight">
              {swatch && (
                <span
                  className="inline-block h-3 w-3 rounded-full border border-gray-300"
                  style={{ background: swatch }}
                />
              )}

              {label}
            </span>
          </label>
        );
      })}
    </div>
  );
}

// =====================================================
// PRICE SLIDER
// =====================================================

function RangeSlider({
  min,
  max,
  value,
  onChange,
  disabled,
}) {
  const [lo, hi] = value;

  const safeMax = Math.max(max, min + 1);
  const span = Math.max(safeMax - min, 1);

  const left = ((lo - min) / span) * 100;
  const right = ((hi - min) / span) * 100;

  return (
    <div
      className={`dz-range relative h-6 ${
        disabled ? "opacity-50" : ""
      }`}
    >
      <div className="absolute left-0 right-0 top-1/2 h-1 -translate-y-1/2 rounded bg-gray-200" />

      <div
        className="absolute top-1/2 h-1 -translate-y-1/2 rounded"
        style={{
          left: `${left}%`,
          width: `${Math.max(right - left, 0)}%`,
          background: BRAND_COLOR,
        }}
      />

      <input
        type="range"
        min={min}
        max={safeMax}
        value={lo}
        disabled={disabled}
        aria-label="Minimum price"
        style={{
          zIndex: lo > (min + safeMax) / 2 ? 5 : 3,
        }}
        onChange={(event) =>
          onChange([
            Math.min(
              Number(event.target.value),
              hi
            ),
            hi,
          ])
        }
      />

      <input
        type="range"
        min={min}
        max={safeMax}
        value={hi}
        disabled={disabled}
        aria-label="Maximum price"
        style={{ zIndex: 4 }}
        onChange={(event) =>
          onChange([
            lo,
            Math.max(
              Number(event.target.value),
              lo
            ),
          ])
        }
      />
    </div>
  );
}

function PriceInput({
  label,
  value,
  onCommit,
  disabled,
}) {
  const [draft, setDraft] = useState(
    String(value)
  );

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    if (draft.trim() === "") {
      setDraft(String(value));
      return;
    }

    const number = Number(draft);

    if (Number.isFinite(number)) {
      onCommit(number);
    } else {
      setDraft(String(value));
    }
  };

  return (
    <div className="flex-1 rounded-lg border border-gray-200 bg-white px-2 py-1 sm:px-3 sm:py-1.5">
      <div className="text-[8px] text-gray-400 sm:text-[9px]">
        {label}
      </div>

      <div className="flex items-center text-[11px] font-semibold text-gray-800 sm:text-xs">
        <span className="mr-0.5">৳</span>

        <input
          type="number"
          min="0"
          value={draft}
          disabled={disabled}
          onChange={(event) =>
            setDraft(event.target.value)
          }
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
          className="w-full bg-transparent outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
      </div>
    </div>
  );
}

// =====================================================
// PRODUCT CARD
// =====================================================

const BADGE_STYLES =
  "rounded-full bg-[#4a2a08] px-1.5 py-0.5 text-[8px] font-semibold text-white sm:px-2.5 sm:py-1 sm:text-[9px]";

function ProductCard({
  product,
  fromPath = "",
}) {
  const pathname = usePathname();
  const router = useRouter();

  const addTocart = useStore(
    (state) => state.addTocart
  );

  const stock = totalStock(product);
  const sell = sellPrice(product);
  const percent = discountPercent(product);

  const hasDiscount =
    sell < (Number(product.price) || 0);

  const image = getProductImage(product);

  const slug = product.slug || product._id;

  const baseHref =
    `/products/${encodeURIComponent(slug)}`;

  // বর্তমান Category অথবা Search pathname সংরক্ষণ

  const validFromPath =
    fromPath ||
    (
      /^\/(brands|categories)(\/[A-Za-z0-9_-]+)*\/?$/.test(
        pathname
      )
        ? pathname
        : ""
    );

  const productHref = validFromPath
    ? `${baseHref}?from=${encodeURIComponent(validFromPath)}`
    : baseHref;

  const badge = product.isNew
    ? "New Arrival"
    : product.isBestSeller
      ? "Top Selling"
      : product.isFeatured
        ? "Hot Product"
        : product.isBrand
          ? "Brand"
          : "";

  // ========================================
  // ADD TO CART
  // ========================================

  const addProductToCart = () => {
    const variants = asArray(product.variants);

    // একাধিক Variant থাকলে Product Page-এ পাঠাবে

    if (variants.length > 1) {
      showReviewToast(
        "Please select a variant first.",
        4000,
        "info"
      );

      router.push(productHref);
      return false;
    }

    const variant = variants[0] || null;

    const price = Number(
      variant?.price ?? sell
    );

    if (stock <= 0) {
      showReviewToast(
        "This product is out of stock.",
        4000,
        "error"
      );

      return false;
    }

    if (!(price > 0)) {
      showReviewToast(
        "Price is not available yet.",
        4000,
        "warning"
      );

      return false;
    }

    if (typeof addTocart !== "function") {
      showReviewToast(
        "Cart is not available.",
        4000,
        "error"
      );

      return false;
    }

    addTocart({
      ...product,

      quantity: 1,

      selectedColor: normalizeText(
        variant?.color ?? product.colors?.[0]
      ),

      selectedRam: variant?.ram || "",

      selectedStorage:
        variant?.storage ||
        normalizeText(product.sizes?.[0]),

      selectedVariantName: (
        variant?.variantName ||
        variant?.region ||
        ""
      ).trim(),

      selectedVariant: variant,

      price,
      discountPrice: price,

      sku: variant?.sku || product.sku || "",
    });

    return true;
  };

  const handleAddToCart = () => {
    if (addProductToCart()) {
      showReviewToast(
        "Product successfully added to cart!",
        4000,
        "success"
      );
    }
  };

  const handleBuyNow = () => {
    if (addProductToCart()) {
      router.push("/CheakOut");
    }
  };

  return (
    <div className="relative flex h-full flex-col rounded-xl bg-white p-2 shadow-sm sm:rounded-2xl sm:p-3">

      {/* PRODUCT BADGES */}

      <div className="mb-1.5 flex items-start justify-between sm:mb-2">
        {percent > 0 ? (
          <span className="rounded-full bg-[#f87171] px-1.5 py-0.5 text-[8px] font-bold text-white sm:px-2 sm:text-[9px]">
            {percent}%
          </span>
        ) : (
          <span />
        )}

        {badge && (
          <span className={BADGE_STYLES}>
            {badge === "Hot Product" ? "🔥 " : ""}
            {badge}
          </span>
        )}
      </div>

      {/* PRODUCT IMAGE */}

      <Link
        href={productHref}
        className="flex h-28 items-center justify-center sm:h-36 md:h-40"
      >
        <img
          src={image}
          alt={product.name || "Product"}
          className="h-full w-full object-contain"
          loading="lazy"
        />
      </Link>

      {/* STOCK / WISHLIST */}

      <div className="mt-1.5 flex items-center justify-between sm:mt-2">
        {stock > 0 && stock <= 5 ? (
          <span className="rounded-full bg-green-700 px-1.5 py-0.5 text-[8px] font-semibold text-white sm:px-2 sm:text-[9px]">
            Few Left Only!
          </span>
        ) : (
          <span />
        )}

        <button
          type="button"
          aria-label="Wishlist"
          onClick={() =>
            showReviewToast(
              "Wishlist feature coming soon",
              4000,
              "info"
            )
          }
          className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:text-red-500 sm:h-7 sm:w-7"
        >
          ♡
        </button>
      </div>

      {/* PRODUCT NAME */}

      <Link
        href={productHref}
        className="mt-1.5 line-clamp-2 text-[11px] font-medium leading-snug text-gray-800 sm:mt-2 sm:text-[13px]"
      >
        {product.name}{" "}

        <span
          className={
            stock > 0
              ? "text-green-600"
              : "text-red-500"
          }
        >
          {stock > 0 ? "In Stock" : "Out of Stock"}
        </span>
      </Link>

      {/* PRICE */}

      <div className="mt-1.5 flex items-baseline gap-1.5 sm:mt-2 sm:gap-2">
        <span className="text-[13px] font-bold text-gray-900 sm:text-[15px]">
          {formatPrice(sell)}
        </span>

        {hasDiscount && (
          <span className="text-[10px] text-gray-400 line-through sm:text-[11px]">
            {formatPrice(product.price)}
          </span>
        )}
      </div>

      {/* ACTION BUTTONS */}

      <div className="mt-auto grid grid-cols-2 gap-1.5 pt-2 sm:gap-2 sm:pt-3">
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={stock <= 0}
          className="rounded-lg border border-[#c9a27a] bg-white py-1.5 text-center text-[10px] font-semibold text-[#6b3b0a] transition hover:bg-[#f6f1ec] disabled:cursor-not-allowed disabled:opacity-40 sm:py-2 sm:text-xs"
        >
          Add to Cart
        </button>

        <button
          type="button"
          onClick={handleBuyNow}
          disabled={stock <= 0}
          className="rounded-lg bg-[#6b3b0a] py-1.5 text-center text-[10px] font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:py-2 sm:text-xs"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
}

// =====================================================
// PLACEHOLDER CARD
// =====================================================

function PlaceholderCard() {
  return (
    <div className="flex h-full min-h-[260px] flex-col rounded-xl bg-white p-2 shadow-sm sm:min-h-[300px] sm:rounded-2xl sm:p-3 md:min-h-[330px]">
      <div className="h-3 w-8 rounded-full bg-gray-100 sm:h-4 sm:w-10" />

      <div className="my-2 flex-1 animate-pulse rounded-lg bg-gray-100 sm:my-3 sm:rounded-xl" />

      <div className="h-2.5 w-3/4 rounded bg-gray-100 sm:h-3" />

      <div className="mt-1.5 h-3.5 w-1/3 rounded bg-gray-100 sm:mt-2 sm:h-4" />

      <div className="mt-3 h-8 rounded-lg bg-gray-100 sm:mt-4 sm:h-9" />
    </div>
  );
}

// =====================================================
// PRODUCT SLIDER
// =====================================================

function ProductSlider({
  title,
  products,
  dark = false,
}) {
  const ref = useRef(null);

  if (!products.length) return null;

  const scroll = (direction) => {
    ref.current?.scrollBy({
      left: direction * 280,
      behavior: "smooth",
    });
  };

  const [first, ...rest] = title.split(" ");

  return (
    <section
      className="mb-4 rounded-xl p-3 sm:mb-5 sm:rounded-2xl sm:p-4 md:mb-6 md:p-5"
      style={{
        background: dark ? BRAND_COLOR : "#f4efe9",
      }}
    >
      <div className="mb-3 flex items-center justify-between sm:mb-4">
        <h2
          className={`text-lg font-bold sm:text-xl md:text-2xl ${
            dark ? "text-white" : "text-gray-900"
          }`}
        >
          {first}{" "}

          <span
            style={{
              color: dark ? "#e2b98b" : "#b98750",
            }}
          >
            {rest.join(" ")}
          </span>
        </h2>

        <div className="flex gap-1.5 sm:gap-2">
          {["‹", "›"].map((arrow, index) => (
            <button
              key={arrow}
              type="button"
              aria-label={
                index === 0
                  ? "Previous products"
                  : "Next products"
              }
              onClick={() =>
                scroll(index === 0 ? -1 : 1)
              }
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-base text-gray-700 hover:bg-white sm:h-8 sm:w-8 sm:text-lg"
            >
              {arrow}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={ref}
        className="flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden"
      >
        {products.map((product) => (
          <div
            key={product._id}
            className="w-[160px] shrink-0 snap-start xs:w-[180px] sm:w-[200px] md:w-[220px] lg:w-[calc(25%-12px)] xl:w-[calc(25%-12px)]"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}

// =====================================================
// MAIN CATEGORY / SEARCH PAGE
// =====================================================

export default function CategoryView({
  categorySlug: slug,
  parentCategorySlug = "",
  brandSlug = "",
  searchQuery,
}) {
  // =====================================================
  // SEARCH MODE
  // =====================================================

  const isSearch = typeof searchQuery === "string";
  const query = isSearch ? searchQuery.trim() : "";

  // =====================================================
  // STATES
  // =====================================================

  const [searchInfo, setSearchInfo] = useState({
    query: null,
    didYouMean: "",
    matchedCategories: [],
  });

  const [tree, setTree] = useState([]);
  const [treeLoading, setTreeLoading] = useState(true);
  const [treeError, setTreeError] = useState("");

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productError, setProductError] = useState("");

  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [selectedBrandSlug, setSelectedBrandSlug] = useState(
    () => slugify(brandSlug)
  );

  const [sort, setSort] = useState("default");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [mobileFilter, setMobileFilter] = useState(false);

  // =====================================================
  // LOAD CATEGORY TREE
  // =====================================================

  useEffect(() => {
    // Search Page-এ Category Tree প্রয়োজন নেই

    if (isSearch) {
      return;
    }

    let cancelled = false;

    async function loadTree() {
      try {
        setTreeLoading(true);

        const list = await fetchCategoryTree();

        if (!cancelled) {
          setTree(list);
          setTreeError("");
        }
      } catch (error) {
        if (!cancelled) {
          setTreeError(
            error.message || "Category load failed"
          );

          showReviewToast(
            "Category load failed",
            5000,
            "error"
          );
        }
      } finally {
        if (!cancelled) {
          setTreeLoading(false);
        }
      }
    }

    loadTree();

    return () => {
      cancelled = true;
    };
  }, [isSearch]);

  // =====================================================
  // CURRENT CATEGORY
  // =====================================================

  const current = useMemo(
    () =>
      findBySlug(
        tree,
        slug,
        parentCategorySlug
      ),
    [tree, slug, parentCategorySlug]
  );

  const node = current?.node;

  const path = current?.path ?? [];

  const level = current?.level ?? -1;

  const children = useMemo(
    () => (node ? getChildren(node) : []),
    [node]
  );

  // =====================================================
  // CATEGORY BRAND VISIBILITY
  //
  // IMPORTANT:
  // level 0 = Main Category
  // level 1 = Sub Category
  // level 2 = Child Category
  // level 3 = Sub Child Category
  //
  // Main Category ছাড়া অন্য Category-তে
  // Brand Pills দেখানো হবে না।
  // =====================================================

  const showCategoryBrandPills =
    !isSearch &&
    Boolean(current) &&
    level === 0;

  // =====================================================
  // MAIN CATEGORY NODE
  // =====================================================

  const mainCategoryNode = path[0] || node;

  // =====================================================
  // BRAND LIST
  // =====================================================

  const brandList = useMemo(() => {
    // Search Page: Search Result থেকে Brands

    if (isSearch) {
      return collectProductBrands(products);
    }

    // Main Category ছাড়া Brand Pills নেই

    if (!showCategoryBrandPills) {
      return [];
    }

    // Main Category এবং তার সব Child-এর Brands

    return collectCategoryBrands(mainCategoryNode);
  }, [
    isSearch,
    products,
    showCategoryBrandPills,
    mainCategoryNode,
  ]);

  // =====================================================
  // SELECTED BRAND
  // =====================================================

  const selectedBrand = useMemo(
    () =>
      brandList.find(
        (brand) =>
          brand.slug === selectedBrandSlug
      ) || null,
    [brandList, selectedBrandSlug]
  );

  const brandName = selectedBrand?.name || "";

  // =====================================================
  // BANNERS
  // =====================================================

  const banners = useMemo(
    () => resolveBanners(node),
    [node]
  );

  // =====================================================
  // LOAD SEARCH RESULTS
  // =====================================================

  useEffect(() => {
    if (!isSearch) return;

    const controller = new AbortController();

    async function loadResults() {
      setProductError("");
      setProducts([]);

      if (!query) {
        setSearchInfo({
          query,
          didYouMean: "",
          matchedCategories: [],
        });

        setProductsLoading(false);
        return;
      }

      setProductsLoading(true);

      try {
        const result = await fetchSearchResults(
          query,
          controller.signal
        );

        if (controller.signal.aborted) return;

        setProducts(
          result.products.filter(
            (product) => product?.isActive !== false
          )
        );

        setSearchInfo({
          query,
          didYouMean: result.didYouMean,
          matchedCategories: result.matchedCategories,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error("Search API error:", error);

        setProductError(
          error.message || "Search failed"
        );

        showReviewToast(
          "Search failed",
          5000,
          "error"
        );

        setSearchInfo({
          query,
          didYouMean: "",
          matchedCategories: [],
        });
      } finally {
        if (!controller.signal.aborted) {
          setProductsLoading(false);
        }
      }
    }

    loadResults();

    return () => controller.abort();
  }, [isSearch, query]);

  // =====================================================
  // LOAD CATEGORY PRODUCTS
  // =====================================================

  useEffect(() => {
    if (isSearch) return;

    if (!node?.slug) {
      setProducts([]);
      setProductsLoading(false);
      return;
    }

    let cancelled = false;

    async function loadProducts() {
      setProductsLoading(true);
      setProductError("");

      try {
        const list = await fetchProducts(node.slug);

        if (!cancelled) {
          setProducts(
            list.filter(
              (product) => product?.isActive !== false
            )
          );
        }
      } catch (error) {
        console.error("Products API error:", error);

        if (!cancelled) {
          setProducts([]);
          setProductError(
            error.message || "Product load failed"
          );

          showReviewToast(
            "Product load failed",
            5000,
            "error"
          );
        }
      } finally {
        if (!cancelled) {
          setProductsLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [
    isSearch,
    node?._id,
    node?.slug,
    parentCategorySlug,
  ]);

  // =====================================================
  // RESET FILTERS WHEN ROUTE CHANGES
  // =====================================================

  useEffect(() => {
    setFilters(INITIAL_FILTERS);

    setSelectedBrandSlug(
      slugify(brandSlug)
    );

    setSort("default");
    setVisible(PAGE_SIZE);
    setMobileFilter(false);
  }, [
    slug,
    parentCategorySlug,
    brandSlug,
    query,
  ]);

  // =====================================================
  // BASE PRODUCTS
  // =====================================================

  const base = useMemo(
    () =>
      products.filter(
        (product) =>
          product?.isActive !== false
      ),
    [products]
  );

  // =====================================================
  // FILTER OPTIONS
  // =====================================================

  const options = useMemo(() => {
    // Colors

    const colors = getColorOptions(base);

    // RAM + Storage

    const memory = [
      ...new Set(
        base.flatMap(memoryLabels)
      ),
    ].sort((a, b) =>
      a.localeCompare(
        b,
        undefined,
        { numeric: true }
      )
    );

    // Sizes

    const sizes = [
      ...new Set(
        base.flatMap((product) =>
          valuesToArray(product.sizes)
        )
      ),
    ].sort();

    // Prices

    const prices = base
      .map(sellPrice)
      .filter((price) => price > 0);

    const minPrice = prices.length
      ? Math.floor(Math.min(...prices))
      : 0;

    const maxPrice = prices.length
      ? Math.ceil(Math.max(...prices))
      : 0;

    // Specifications

    const specificationMap = new Map();

    base.forEach((product) => {
      getProductSpecifications(product).forEach(
        (spec) => {
          const key = spec.name.trim();

          if (!key) return;

          if (!specificationMap.has(key)) {
            specificationMap.set(
              key,
              new Set()
            );
          }

          valuesToArray(spec.value).forEach(
            (value) =>
              specificationMap
                .get(key)
                .add(value)
          );
        }
      );
    });

    const specifications = [
      ...specificationMap.entries(),
    ]
      .map(([name, values]) => ({
        name,
        values: [...values].sort(
          (a, b) =>
            a.localeCompare(
              b,
              undefined,
              { numeric: true }
            )
        ),
      }))
      .filter(
        (item) => item.values.length > 0
      );

    return {
      colors,
      memory,
      sizes,
      minPrice,
      maxPrice,
      specifications,
    };
  }, [base]);

  // =====================================================
  // PRICE RANGE
  // =====================================================

  const priceRange = filters.price || [
    options.minPrice,
    options.maxPrice,
  ];

  // =====================================================
  // FILTERED + SORTED PRODUCTS
  // =====================================================

  const filtered = useMemo(() => {
    const [priceMin, priceMax] = priceRange;

    const list = base.filter((product) => {
      // BRAND FILTER

      if (
        selectedBrandSlug &&
        getProductBrandSlug(product) !== selectedBrandSlug
      ) {
        return false;
      }

      const sell = sellPrice(product);

      // PRICE FILTER

      if (
        options.maxPrice > 0 &&
        (
          sell < priceMin ||
          sell > priceMax
        )
      ) {
        return false;
      }

      // STOCK FILTER

      if (filters.stock.length) {
        const inStock = totalStock(product) > 0;

        const matched =
          (
            filters.stock.includes("in") &&
            inStock
          ) ||
          (
            filters.stock.includes("out") &&
            !inStock
          );

        if (!matched) return false;
      }

      // COLOR FILTER

      if (
        filters.colors.length &&
        !colorNames(product).some(
          (color) =>
            filters.colors.includes(color)
        )
      ) {
        return false;
      }

      // RAM + STORAGE FILTER

      if (
        filters.memory.length &&
        !productMatchesMemory(
          product,
          filters.memory
        )
      ) {
        return false;
      }

      // SIZE FILTER

      if (
        filters.sizes.length &&
        !valuesToArray(product.sizes).some(
          (size) =>
            filters.sizes.includes(size)
        )
      ) {
        return false;
      }

      // RATING FILTER

      if (
        filters.rating &&
        (Number(product.rating) || 0) < filters.rating
      ) {
        return false;
      }

      // PRODUCT TYPE FILTER

      if (filters.tags.length) {
        const matched = filters.tags.some(
          (tag) =>
            (
              tag === "new" &&
              product.isNew
            ) ||
            (
              tag === "featured" &&
              product.isFeatured
            ) ||
            (
              tag === "best" &&
              product.isBestSeller
            ) ||
            (
              tag === "brand" &&
              product.isBrand
            )
        );

        if (!matched) return false;
      }

      // SPECIFICATIONS FILTER

      const productSpecs =
        getProductSpecifications(product);

      for (const [
        specName,
        selectedValues,
      ] of Object.entries(
        filters.specifications
      )) {
        if (!selectedValues?.length) continue;

        const spec = productSpecs.find(
          (item) =>
            item.name.toLowerCase() ===
            specName.toLowerCase()
        );

        if (!spec) return false;

        const productValues =
          valuesToArray(spec.value);

        if (
          !productValues.some(
            (value) =>
              selectedValues.includes(value)
          )
        ) {
          return false;
        }
      }

      return true;
    });

    const sorted = [...list];

    // SORT

    if (sort === "price-asc") {
      sorted.sort(
        (a, b) =>
          sellPrice(a) - sellPrice(b)
      );
    }

    if (sort === "price-desc") {
      sorted.sort(
        (a, b) =>
          sellPrice(b) - sellPrice(a)
      );
    }

    if (sort === "newest") {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt || 0) -
          new Date(a.createdAt || 0)
      );
    }

    if (sort === "rating") {
      sorted.sort(
        (a, b) =>
          (Number(b.rating) || 0) -
          (Number(a.rating) || 0)
      );
    }

    return sorted;
  }, [
    base,
    filters,
    sort,
    options.maxPrice,
    selectedBrandSlug,
    priceRange,
  ]);

  // =====================================================
  // PRODUCT SLIDERS
  // =====================================================

  const topSelling = useMemo(
    () =>
      filtered
        .filter((product) => product.isBestSeller)
        .slice(0, 12),
    [filtered]
  );

  const trending = useMemo(
    () =>
      filtered
        .filter((product) => product.isFeatured)
        .slice(0, 12),
    [filtered]
  );

  // =====================================================
  // FILTER ACTIONS
  // =====================================================

  const toggle = (key) => (value) => {
    setVisible(PAGE_SIZE);

    setFilters((previous) => ({
      ...previous,

      [key]: previous[key].includes(value)
        ? previous[key].filter(
            (item) => item !== value
          )
        : [...previous[key], value],
    }));
  };

  const toggleSpecification = (
    specName,
    value
  ) => {
    setVisible(PAGE_SIZE);

    setFilters((previous) => {
      const current =
        previous.specifications[specName] || [];

      const next = current.includes(value)
        ? current.filter(
            (item) => item !== value
          )
        : [...current, value];

      return {
        ...previous,

        specifications: {
          ...previous.specifications,
          [specName]: next,
        },
      };
    });
  };

  const setFilter = (key, value) => {
    setVisible(PAGE_SIZE);

    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const clearAll = () => {
    setFilters(INITIAL_FILTERS);

    // Clear selected Brand also
    setSelectedBrandSlug("");

    setVisible(PAGE_SIZE);
  };

  // =====================================================
  // BRAND FILTER ACTION
  // =====================================================

  const selectBrand = (brandSlugValue) => {
    setSelectedBrandSlug(
      slugify(brandSlugValue)
    );

    setVisible(PAGE_SIZE);
  };

  // =====================================================
  // ACTIVE FILTERS
  // =====================================================

  const hasActive =
    Boolean(selectedBrandSlug) ||
    filters.price !== null ||
    filters.stock.length > 0 ||
    filters.colors.length > 0 ||
    filters.memory.length > 0 ||
    filters.sizes.length > 0 ||
    filters.rating > 0 ||
    filters.tags.length > 0 ||
    Object.values(
      filters.specifications
    ).some((values) => values.length > 0);

  const noPriceData = options.maxPrice === 0;

  // =====================================================
  // LIST TITLE
  // =====================================================

  const listTitle = isSearch
    ? "Search Results"
    : selectedBrand?.name
      ? `${selectedBrand.name} ${node?.name || ""}`
      : `All ${node?.name || ""}`;

  // =====================================================
  // LOADING / ERROR
  // =====================================================

  const loading =
    productsLoading ||
    (
      isSearch &&
      searchInfo.query !== query
    );

  if (!isSearch && treeLoading) {
    return (
      <main className="mx-auto max-w-[1300px] px-4 py-12 text-center text-sm text-gray-500 sm:px-5 sm:py-16 sm:text-base md:py-20">
        Loading categories...
      </main>
    );
  }

  if (!isSearch && treeError) {
    return (
      <main className="mx-auto max-w-[1300px] px-4 py-12 text-center sm:px-5 sm:py-16 md:py-20">
        <p className="text-sm text-red-500 sm:text-base">
          {treeError}
        </p>

        <Link
          href={CATEGORY_BASE}
          className="mt-3 inline-block text-sm underline sm:mt-4"
        >
          Back to Categories
        </Link>
      </main>
    );
  }

  if (!isSearch && !node) {
    return (
      <main className="mx-auto max-w-[1300px] px-4 py-12 text-center sm:px-5 sm:py-16 md:py-20">
        <p className="text-sm text-red-500 sm:text-base">
          Category not found
        </p>

        <Link
          href={CATEGORY_BASE}
          className="mt-3 inline-block text-sm underline sm:mt-4"
        >
          Back to Categories
        </Link>
      </main>
    );
  }

  // =====================================================
  // SIDEBAR
  // =====================================================

  const sidebar = (
    <aside className="rounded-xl bg-white p-2.5 sm:rounded-2xl sm:p-3">

      {/* SUB CATEGORIES */}

      {!isSearch && children.length > 0 && (
        <FilterSection title="Sub Categories">
          <ul className="space-y-1.5 px-1 sm:space-y-2">
            {children.map((child) => (
              <li key={child._id}>
                <Link
                  href={`${CATEGORY_BASE}/${node.slug}/${child.slug}`}
                  className="text-[11px] text-gray-600 hover:text-[#6b3b0a] sm:text-xs"
                >
                  {child.name}
                </Link>
              </li>
            ))}
          </ul>
        </FilterSection>
      )}

      {/* SEARCH MATCHED CATEGORIES */}

      {isSearch &&
        searchInfo.matchedCategories.length > 0 && (
          <FilterSection title="Related Categories">
            <ul className="space-y-1.5 px-1 sm:space-y-2">
              {searchInfo.matchedCategories.map(
                (category) => (
                  <li
                    key={`${category.level}-${category.slug}`}
                  >
                    <Link
                      href={`${CATEGORY_BASE}/${category.slug}`}
                      className="text-[11px] text-gray-600 hover:text-[#6b3b0a] sm:text-xs"
                    >
                      {category.name}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </FilterSection>
        )}

      {/* BUDGET */}

      <FilterSection title="Budgets">
        <RangeSlider
          min={options.minPrice}
          max={options.maxPrice}
          value={priceRange}
          disabled={noPriceData}
          onChange={(value) =>
            setFilter("price", value)
          }
        />

        <div className="mt-2.5 flex items-center gap-1.5 sm:mt-3 sm:gap-2">
          <PriceInput
            label="Minimum"
            value={priceRange[0]}
            disabled={noPriceData}
            onCommit={(number) =>
              setFilter("price", [
                Math.max(
                  options.minPrice,
                  Math.min(number, priceRange[1])
                ),
                priceRange[1],
              ])
            }
          />

          <span className="text-gray-400">-</span>

          <PriceInput
            label="Maximum"
            value={priceRange[1]}
            disabled={noPriceData}
            onCommit={(number) =>
              setFilter("price", [
                priceRange[0],
                Math.min(
                  options.maxPrice,
                  Math.max(number, priceRange[0])
                ),
              ])
            }
          />
        </div>
      </FilterSection>

      {/* STOCK */}

      <FilterSection title="Stock Status">
        <CheckList
          columns={1}
          items={[
            {
              value: "in",
              label: "In Stock",
            },
            {
              value: "out",
              label: "Out of Stock",
            },
          ]}
          selected={filters.stock}
          onToggle={toggle("stock")}
        />
      </FilterSection>

      {/* COLOR */}

      <FilterSection title="Color">
        <CheckList
          items={options.colors}
          selected={filters.colors}
          onToggle={toggle("colors")}
        />
      </FilterSection>

      {/* RAM / STORAGE */}

      <FilterSection title="RAM & Storage">
        <CheckList
          items={options.memory}
          selected={filters.memory}
          onToggle={toggle("memory")}
        />
      </FilterSection>

      {/* SIZE */}

      <FilterSection
        title="Size"
        defaultOpen={false}
      >
        <CheckList
          items={options.sizes}
          selected={filters.sizes}
          onToggle={toggle("sizes")}
        />
      </FilterSection>

      {/* RATING */}

      <FilterSection
        title="Rating"
        defaultOpen={false}
      >
        <div className="space-y-2 sm:space-y-2.5">
          {[4, 3, 2].map((rating) => (
            <label
              key={rating}
              className="flex cursor-pointer items-center gap-1.5 text-[11px] text-gray-600 sm:gap-2 sm:text-xs"
            >
              <input
                type="radio"
                name="rating"
                checked={filters.rating === rating}
                onChange={() =>
                  setFilter("rating", rating)
                }
                className="accent-[#6b3b0a]"
              />

              {"★".repeat(rating)}

              <span className="text-gray-300">
                {"★".repeat(5 - rating)}
              </span>

              & up
            </label>
          ))}

          {filters.rating > 0 && (
            <button
              type="button"
              onClick={() =>
                setFilter("rating", 0)
              }
              className="text-[10px] text-gray-400 underline sm:text-[11px]"
            >
              Clear rating
            </button>
          )}
        </div>
      </FilterSection>

      {/* PRODUCT TYPE */}

      <FilterSection
        title="Product Type"
        defaultOpen={false}
      >
        <CheckList
          columns={1}
          items={[
            {
              value: "new",
              label: "New Arrival",
            },
            {
              value: "featured",
              label: "Hot Product",
            },
            {
              value: "best",
              label: "Top Selling",
            },
            {
              value: "brand",
              label: "Brand",
            },
          ]}
          selected={filters.tags}
          onToggle={toggle("tags")}
        />
      </FilterSection>

      {/* DYNAMIC SPECIFICATIONS */}

      {options.specifications.map((spec) => (
        <FilterSection
          key={spec.name}
          title={spec.name}
          defaultOpen={false}
        >
          <CheckList
            items={spec.values}
            selected={
              filters.specifications[spec.name] || []
            }
            onToggle={(value) =>
              toggleSpecification(
                spec.name,
                value
              )
            }
          />
        </FilterSection>
      ))}

      {/* CLEAR FILTERS */}

      {hasActive && (
        <button
          type="button"
          onClick={clearAll}
          className="mt-2 w-full rounded-lg border border-gray-200 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-50 sm:py-2 sm:text-xs"
        >
          Clear all filters
        </button>
      )}
    </aside>
  );

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <main className="min-h-screen bg-[#fffaf5]">

      {/* CUSTOM STYLES */}

      <style
        dangerouslySetInnerHTML={{
          __html: `
            .dz-banner .swiper-pagination {
              bottom: 10px !important;
            }

            @media (min-width: 640px) {
              .dz-banner .swiper-pagination {
                bottom: 12px !important;
              }
            }

            .dz-banner .swiper-pagination-bullet {
              width: 7px;
              height: 7px;
              background: #fff;
              opacity: .6;
              transition: all .2s;
            }

            @media (min-width: 640px) {
              .dz-banner .swiper-pagination-bullet {
                width: 8px;
                height: 8px;
              }
            }

            .dz-banner .swiper-pagination-bullet-active {
              width: 20px;
              border-radius: 999px;
              background: #e2b98b;
              opacity: 1;
            }

            @media (min-width: 640px) {
              .dz-banner .swiper-pagination-bullet-active {
                width: 26px;
              }
            }

            .dz-range input[type=range] {
              position: absolute;
              inset: 0;
              width: 100%;
              height: 100%;
              margin: 0;
              background: none;
              pointer-events: none;
              -webkit-appearance: none;
              appearance: none;
            }

            .dz-range input[type=range]::-webkit-slider-runnable-track {
              background: transparent;
              height: 100%;
            }

            .dz-range input[type=range]::-moz-range-track {
              background: transparent;
            }

            .dz-range input[type=range]::-webkit-slider-thumb {
              -webkit-appearance: none;
              pointer-events: auto;
              width: 16px;
              height: 16px;
              border-radius: 50%;
              background: ${BRAND_COLOR};
              border: 2px solid #fff;
              box-shadow: 0 0 0 1px ${BRAND_COLOR};
              cursor: pointer;
              margin-top: 4px;
            }

            .dz-range input[type=range]::-moz-range-thumb {
              pointer-events: auto;
              width: 12px;
              height: 12px;
              border-radius: 50%;
              background: ${BRAND_COLOR};
              border: 2px solid #fff;
              box-shadow: 0 0 0 1px ${BRAND_COLOR};
              cursor: pointer;
            }
          `,
        }}
      />

      <div className="mx-auto max-w-[1440px] px-3 py-3 sm:px-4 sm:py-4 md:px-5 md:py-5">

        {/* =====================================================
            BREADCRUMB
            Home / Categories / Phone / iPhone
        ===================================================== */}

        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500 sm:mb-4 sm:gap-2 sm:text-xs"
        >
          <Link
            href="/"
            className="hover:text-black"
          >
            Home
          </Link>

          <span>›</span>

          {isSearch ? (
            <span className="font-medium text-black">
              Search{query ? `: "${query}"` : ""}
            </span>
          ) : (
            <>
              <Link
                href={CATEGORY_BASE}
                className="hover:text-black"
              >
                Categories
              </Link>

              {path.map((item, index) => {
                const isLast =
                  index === path.length - 1;

                const href =
                  `${CATEGORY_BASE}/${path
                    .slice(0, index + 1)
                    .map((part) => part.slug)
                    .join("/")}`;

                return (
                  <span
                    key={item._id || item.slug}
                    className="flex items-center gap-1.5 sm:gap-2"
                  >
                    <span>›</span>

                    {isLast ? (
                      <span className="font-medium text-black">
                        {item.name}
                      </span>
                    ) : (
                      <Link
                        href={href}
                        className="hover:text-black"
                      >
                        {item.name}
                      </Link>
                    )}
                  </span>
                );
              })}
            </>
          )}
        </nav>

        {/* =====================================================
            BRAND PILLS
            IMPORTANT:
            Search Page = Search Result-এর Brand
            Main Category = Category-এর সব Brand
            Child Category = কোনো Brand Pills নয়
        ===================================================== */}

        {(isSearch || showCategoryBrandPills) && (
          <div className="mb-3 flex flex-wrap gap-1.5 sm:mb-4 sm:gap-2 md:mb-5">

            {[
              {
                label: "All",
                slug: "",
              },

              ...brandList.map((brand) => ({
                label: brand.name,
                slug: brand.slug,
              })),
            ].map(
              ({
                label,
                slug: currentBrandSlug,
              }) => {
                const active =
                  selectedBrandSlug === currentBrandSlug;

                return (
                  <button
                    key={currentBrandSlug || "all-brands"}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      selectBrand(currentBrandSlug)
                    }
                    className={`rounded-full border px-2.5 py-1 text-[10px] transition sm:px-3.5 sm:py-1.5 sm:text-[11px] md:px-4 md:text-xs ${
                      active
                        ? "border-[#6b3b0a] bg-[#6b3b0a] font-semibold text-white"
                        : "border-gray-200 bg-white text-[#2b3a67] hover:border-[#6b3b0a]"
                    }`}
                  >
                    {label}
                  </button>
                );
              }
            )}
          </div>
        )}

        {/* =====================================================
            MOBILE FILTER BUTTON
        ===================================================== */}

        <button
          type="button"
          onClick={() =>
            setMobileFilter((value) => !value)
          }
          className="mb-3 w-full rounded-lg border border-gray-200 bg-white py-2 text-xs font-medium sm:mb-4 sm:text-sm lg:hidden"
        >
          {mobileFilter
            ? "Hide Filters"
            : "Show Filters"}
        </button>

        {/* =====================================================
            MAIN GRID
        ===================================================== */}

        <div className="grid gap-3 sm:gap-4 md:gap-5 lg:grid-cols-[220px_1fr] xl:grid-cols-[240px_1fr]">

          {/* SIDEBAR */}

          <div
            className={`${
              mobileFilter ? "block" : "hidden"
            } lg:block`}
          >
            {sidebar}
          </div>

          {/* MAIN CONTENT */}

          <div className="min-w-0">

            <h1 className="sr-only">
              {isSearch
                ? `Search results for ${query}`
                : node?.name}
            </h1>

            {/* SEARCH SUGGESTION */}

            {isSearch &&
              !loading &&
              searchInfo.didYouMean && (
                <p className="mb-3 text-xs text-gray-500 sm:text-sm">
                  Did you mean{" "}

                  <Link
                    href={searchHref(
                      searchInfo.didYouMean
                    )}
                    className="font-semibold text-[#6b3b0a] underline"
                  >
                    {searchInfo.didYouMean}
                  </Link>

                  ?
                </p>
              )}

            {/* =====================================================
                CATEGORY / BRAND BANNER
            ===================================================== */}

            {banners.length > 0 && (
              <section className="dz-banner mb-4 w-full overflow-hidden rounded-xl sm:mb-5 sm:rounded-2xl md:mb-6">
                <Swiper
                  key={`${slug}-${banners.length}`}
                  modules={[
                    Autoplay,
                    Pagination,
                  ]}
                  slidesPerView={1}
                  spaceBetween={0}
                  loop={banners.length > 1}
                  autoplay={
                    banners.length > 1
                      ? {
                          delay: 4000,
                          disableOnInteraction: false,
                          pauseOnMouseEnter: true,
                        }
                      : false
                  }
                  pagination={{
                    clickable: true,
                  }}
                  className="w-full"
                >
                  {banners.map(
                    (banner, index) => (
                      <SwiperSlide
                        key={`${banner.src}-${index}`}
                      >
                        {banner.link ? (
                          /^https?:\/\//i.test(
                            banner.link
                          ) ? (
                            <a
                              href={banner.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block w-full"
                            >
                              <img
                                src={banner.src}
                                alt={banner.alt}
                                className="block h-[140px] w-full object-cover xs:h-[160px] sm:h-[200px] md:h-[220px] lg:h-[240px]"
                                loading={
                                  index === 0
                                    ? "eager"
                                    : "lazy"
                                }
                              />
                            </a>
                          ) : (
                            <Link
                              href={banner.link}
                              className="block w-full"
                            >
                              <img
                                src={banner.src}
                                alt={banner.alt}
                                className="block h-[140px] w-full object-cover xs:h-[160px] sm:h-[200px] md:h-[220px] lg:h-[240px]"
                                loading={
                                  index === 0
                                    ? "eager"
                                    : "lazy"
                                }
                              />
                            </Link>
                          )
                        ) : (
                          <img
                            src={banner.src}
                            alt={banner.alt}
                            className="block h-[140px] w-full object-cover xs:h-[160px] sm:h-[200px] md:h-[220px] lg:h-[240px]"
                            loading={
                              index === 0
                                ? "eager"
                                : "lazy"
                            }
                          />
                        )}
                      </SwiperSlide>
                    )
                  )}
                </Swiper>
              </section>
            )}

            {/* =====================================================
                TOP SELLING + TRENDING
                Search Page-এ দেখাবে না
            ===================================================== */}

            {!isSearch && (
              <>
                <ProductSlider
                  title="Top Selling"
                  products={topSelling}
                />

                <ProductSlider
                  title="Trending"
                  products={trending}
                  dark
                />
              </>
            )}

            {/* =====================================================
                ALL PRODUCTS
            ===================================================== */}

            <section>

              {/* HEADER + SORT */}

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4 sm:gap-3">
                <h2 className="text-base font-bold text-gray-900 sm:text-lg md:text-xl">
                  {isSearch ? (
                    <>
                      Search Results{" "}
                      {query && `for "${query}"`}
                    </>
                  ) : (
                    listTitle
                  )}

                  {" "}

                  <span className="text-xs font-normal text-gray-400 sm:text-sm">
                    ({filtered.length})
                  </span>
                </h2>

                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setVisible(PAGE_SIZE);
                  }}
                  className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] text-gray-700 outline-none sm:px-3 sm:py-2 sm:text-xs"
                >
                  <option value="default">
                    {isSearch ? "Relevance" : "Default"}
                  </option>

                  <option value="newest">
                    Newest
                  </option>

                  <option value="price-asc">
                    Price: Low to High
                  </option>

                  <option value="price-desc">
                    Price: High to Low
                  </option>

                  <option value="rating">
                    Top Rated
                  </option>
                </select>
              </div>

              {/* LOADING */}

              {loading && (
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
                  {[1, 2, 3, 4].map((item) => (
                    <PlaceholderCard key={item} />
                  ))}
                </div>
              )}

              {/* ERROR */}

              {!loading && productError && (
                <div className="rounded-xl bg-white px-3 py-8 text-center sm:rounded-2xl sm:px-4 sm:py-12">
                  <p className="text-xs text-red-500 sm:text-sm">
                    {productError}
                  </p>

                  <p className="mt-1.5 text-[10px] text-gray-400 sm:mt-2 sm:text-xs">
                    API URL এবং backend response চেক করো।
                  </p>
                </div>
              )}

              {/* EMPTY */}

              {!loading &&
                !productError &&
                filtered.length === 0 && (
                  <div className="rounded-xl bg-white py-10 text-center text-xs text-gray-400 sm:rounded-2xl sm:py-16 sm:text-sm">
                    {isSearch && !query
                      ? "কিছু লিখে সার্চ করুন"
                      : "কোনো প্রোডাক্ট পাওয়া যায়নি"}
                  </div>
                )}

              {/* PRODUCTS */}

              {!loading &&
                !productError &&
                filtered.length > 0 && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
                      {filtered
                        .slice(0, visible)
                        .map((product) => (
                          <ProductCard
                            key={product._id}
                            product={product}
                            fromPath={
                              isSearch
                                ? searchHref(query)
                                : ""
                            }
                          />
                        ))}
                    </div>

                    {/* LOAD MORE */}

                    {visible < filtered.length && (
                      <div className="mt-4 text-center sm:mt-6">
                        <button
                          type="button"
                          onClick={() =>
                            setVisible(
                              (value) =>
                                value + PAGE_SIZE
                            )
                          }
                          className="rounded-lg bg-[#6b3b0a] px-6 py-2 text-xs font-semibold text-white hover:opacity-90 sm:px-8 sm:py-2.5 sm:text-sm"
                        >
                          Load more
                        </button>
                      </div>
                    )}
                  </>
                )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
