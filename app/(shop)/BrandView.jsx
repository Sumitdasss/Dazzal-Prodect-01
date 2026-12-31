
/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  usePathname,
  useRouter,
} from "next/navigation";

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
  "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_ORIGIN = API_BASE.replace(/\/api$/i, "");

const CATEGORY_BASE = "/categories";
const BRAND_BASE = "/brands";

const PAGE_SIZE = 12;
const API_PAGE_LIMIT = 48;
const API_MAX_PAGES = 20;
const BRAND_COLOR = "#6b3b0a";

const CHILD_KEYS = [
  "children",
  "subCategories",
  "childCategories",
  "subChildCategories",
  "subChildren",
];

const LEVEL_FIELDS = [
  "category",
  "subCategory",
  "childCategory",
  "subChildCategory",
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
  category: "",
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

function prettify(value) {
  return String(value || "")
    .split("-")
    .filter(Boolean)
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}

function idOf(value) {
  if (!value) return "";

  if (typeof value === "object") {
    return value._id || value.id || "";
  }

  return value;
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

  return `${API_ORIGIN}${
    url.startsWith("/") ? "" : "/"
  }${url}`;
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

function getTotalPages(json) {
  const candidates = [
    json?.totalPages,
    json?.data?.totalPages,
    json?.data?.pagination?.totalPages,
    json?.pagination?.totalPages,
    json?.result?.totalPages,
  ];

  for (const value of candidates) {
    const number = Number(value);

    if (Number.isFinite(number) && number > 0) {
      return number;
    }
  }

  return 1;
}

// =====================================================
// SAFE ARRAY HELPERS
// =====================================================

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
    const children = asArray(node[key]);

    if (children.length) {
      return children;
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
        slugify(parent.slug || parent.name) ===
          parentTarget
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
  for (const field of [...LEVEL_FIELDS].reverse()) {
    const value = product?.[field];
    const id = String(idOf(value) || "");

    if (!id) continue;

    if (index.has(id)) {
      return index.get(id);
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

// একটি category + তার সব child/sub-child এর id সংগ্রহ করে

function collectCategoryIds(node, set = new Set()) {
  if (!node || typeof node !== "object") return set;

  if (node._id) set.add(String(node._id));

  for (const key of CHILD_KEYS) {
    asArray(node[key]).forEach((child) =>
      collectCategoryIds(child, set)
    );
  }

  return set;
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

function findBrandBySlug(node, slug) {
  if (!node || !slug) return null;

  const target = slugify(slug);

  return (
    getConfiguredBrands(node).find(
      (brand) =>
        getBrandSlug(brand) === target ||
        slugify(getBrandName(brand)) === target
    ) || null
  );
}

function findBrandInTree(nodes, slug) {
  if (!Array.isArray(nodes) || !slug) {
    return null;
  }

  for (const node of nodes) {
    const brand = findBrandBySlug(node, slug);

    if (brand) return brand;

    for (const key of CHILD_KEYS) {
      const nested = asArray(node[key]);

      if (nested.length) {
        const found = findBrandInTree(
          nested,
          slug
        );

        if (found) return found;
      }
    }
  }

  return null;
}

function resolveBrandImage(brand) {
  if (!brand) return "";

  return getImageSrc(
    brand.brandImage ||
    brand.image ||
    brand.logo ||
    brand.brandLogo
  );
}

// =====================================================
// BANNER HELPERS
// =====================================================

function resolveBanners(node, isBrand = false) {
  if (!node) return [];

  const raw = isBrand
    ? asArray(node.banners)
    : asArray(node.bannerImages);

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

        sortOrder:
          Number(item?.sortOrder) || 0,
      };
    })
    .filter((item) => item.src)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

// =====================================================
// PRODUCT HELPERS
// =====================================================

function totalStock(product) {
  const variants = asArray(product?.variants);

  if (variants.length) {
    return variants.reduce(
      (sum, variant) =>
        sum + (Number(variant?.stock) || 0),
      0
    );
  }

  return Number(product?.stock) || 0;
}

function sellPrice(product) {
  const discountPrice =
    Number(product?.discountPrice) || 0;

  const price = Number(product?.price) || 0;

  return discountPrice > 0 &&
    discountPrice < price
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

function memoryLabels(product) {
  const output = new Set();

  asArray(product?.variants).forEach((variant) => {
    const ram = normalizeText(variant?.ram)
      .replace(/gb/i, "")
      .trim();

    const storage = normalizeText(
      variant?.storage
    );

    if (ram && storage) {
      output.add(`${ram}/${storage}`);
    } else if (storage) {
      output.add(storage);
    } else if (ram) {
      output.add(`${ram}GB`);
    }
  });

  const ramValues = Array.isArray(product?.ram)
    ? product.ram
    : product?.ram
      ? [product.ram]
      : [];

  ramValues.forEach((ram) => {
    const value = normalizeText(ram);

    if (value) {
      output.add(value);
    }
  });

  return [...output];
}

function colorNames(product) {
  const output = new Set();

  asArray(product?.colors).forEach((color) => {
    const name = normalizeText(color);

    if (name) output.add(name);
  });

  asArray(product?.variants).forEach((variant) => {
    const name = normalizeText(variant?.color);

    if (name) output.add(name);
  });

  return [...output];
}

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
          item.value !== "" &&
          item.value !== null &&
          item.value !== undefined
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
          item.value !== "" &&
          item.value !== null &&
          item.value !== undefined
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
      value.value ?? value.name ?? value.title ?? ""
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

async function fetchCategoryTree(signal) {
  const response = await fetch(
    `${API_BASE}/category/tree`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(
      `Category load failed (${response.status})`
    );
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

async function requestProductPage(
  { categorySlug, brandSlug },
  page,
  signal
) {
  const url = new URL(
    `${API_BASE}/products/all`
  );

  if (brandSlug) {
    url.searchParams.set("brand", brandSlug);
  } else if (categorySlug) {
    url.searchParams.set("category", categorySlug);
  }

  url.searchParams.set("page", String(page));

  url.searchParams.set(
    "limit",
    String(API_PAGE_LIMIT)
  );

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(
      `Product load failed (${response.status})`
    );
  }

  return response.json();
}

async function fetchProducts(
  { categorySlug, brandSlug } = {},
  signal
) {
  const params = {
    categorySlug,
    brandSlug,
  };

  const first = await requestProductPage(
    params,
    1,
    signal
  );

  const list = [
    ...normalizeProductList(first),
  ];

  const totalPages = Math.min(
    getTotalPages(first),
    API_MAX_PAGES
  );

  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from(
        { length: totalPages - 1 },
        (_, index) =>
          requestProductPage(
            params,
            index + 2,
            signal
          )
      )
    );

    rest.forEach((json) => {
      list.push(...normalizeProductList(json));
    });
  }

  // Duplicate product বাদ

  const unique = new Map();

  list.forEach((product) => {
    const id = product?._id || product?.id;

    if (id) {
      unique.set(String(id), product);
    }
  });

  return [...unique.values()];
}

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
    <div className="mb-4">
      <button
        type="button"
        onClick={() =>
          setOpen((value) => !value)
        }
        className="flex w-full items-center justify-between rounded-lg bg-[#f6f1ec] px-3 py-2.5 text-left text-[13px] font-semibold text-gray-800"
      >
        {title}
        <Chevron open={open} />
      </button>

      {open && (
        <div className="px-1 pt-3">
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
    <p className="px-2 text-xs text-gray-400">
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
      className={`grid gap-x-3 gap-y-2.5 ${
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
            className="flex cursor-pointer items-start gap-2 text-xs text-gray-600"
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
          zIndex:
            lo > (min + safeMax) / 2 ? 5 : 3,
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
    <div className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5">
      <div className="text-[9px] text-gray-400">
        {label}
      </div>

      <div className="flex items-center text-xs font-semibold text-gray-800">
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
  "rounded-full bg-[#4a2a08] px-2.5 py-1 text-[9px] font-semibold text-white";

function ProductCard({ product }) {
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

  // বর্তমান Category অথবা Brand পেজের pathname সংরক্ষণ

  const validFromPath =
    /^\/(brands|categories)(\/[A-Za-z0-9_-]+)*\/?$/.test(
      pathname
    )
      ? pathname
      : "";

  const productHref = validFromPath
    ? `${baseHref}?from=${encodeURIComponent(
        validFromPath
      )}`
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

    // একাধিক variant থাকলে product page-এ পাঠাবে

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

      {/* WISHLIST */}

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

function PlaceholderCard() {
  return (
    <div className="flex h-full min-h-[330px] flex-col rounded-2xl bg-white p-3 shadow-sm">
      <div className="h-4 w-10 rounded-full bg-gray-100" />

      <div className="my-3 flex-1 animate-pulse rounded-xl bg-gray-100" />

      <div className="h-3 w-3/4 rounded bg-gray-100" />

      <div className="mt-2 h-4 w-1/3 rounded bg-gray-100" />

      <div className="mt-4 h-9 rounded-lg bg-gray-100" />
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

  const addTocart = useStore(
    (state) => state.addTocart
  );

  if (!products.length) return null;

  const scroll = (direction) => {
    ref.current?.scrollBy({
      left: direction * 300,
      behavior: "smooth",
    });
  };

  const [first, ...rest] = title.split(" ");

  return (
    <section
      className="mb-6 rounded-2xl p-4 md:p-5"
      style={{
        background: dark ? BRAND_COLOR : "#f4efe9",
      }}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2
          className={`text-2xl font-bold ${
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

        <div className="flex gap-2">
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
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-lg text-gray-700 hover:bg-white"
            >
              {arrow}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={ref}
        className="flex snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {products.map((product) => (
          <div
            key={product._id}
            className="w-[220px] shrink-0 snap-start sm:w-[calc(50%-8px)] xl:w-[calc(25%-12px)]"
          >
            <ProductCard
              product={product}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function CategoryView({
  categorySlug: slug,
  parentCategorySlug = "",
  brandSlug = "",
  globalBrandPage = false,
}) {
  // =====================================================
  // STATES
  // =====================================================

  const [tree, setTree] = useState([]);
  const [treeLoading, setTreeLoading] = useState(true);
  const [treeError, setTreeError] = useState("");

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productError, setProductError] = useState("");

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [sort, setSort] = useState("default");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [mobileFilter, setMobileFilter] = useState(false);

  // =====================================================
  // LOAD CATEGORY TREE
  // =====================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadTree() {
      try {
        setTreeLoading(true);

        const list = await fetchCategoryTree(
          controller.signal
        );

        setTree(list);
        setTreeError("");
      } catch (error) {
        if (error.name === "AbortError") return;

        console.error("Category API error:", error);

        setTreeError(
          error.message || "Category load failed"
        );

        showReviewToast(
          "Category load failed",
          5000,
          "error"
        );
      } finally {
        if (!controller.signal.aborted) {
          setTreeLoading(false);
        }
      }
    }

    loadTree();

    return () => controller.abort();
  }, []);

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

  const node = current?.node || null;
  const level = current?.level ?? 0;
  const path = current?.path ?? [];

  const children = useMemo(
    () => (node ? getChildren(node) : []),
    [node]
  );

  const categoryIndex = useMemo(
    () => buildCategoryIndex(tree),
    [tree]
  );

  // =====================================================
  // BRAND DATA
  // =====================================================

  const brandNode = useMemo(() => {
    if (!brandSlug) return null;

    if (globalBrandPage) {
      return findBrandInTree(tree, brandSlug);
    }

    return node
      ? findBrandBySlug(node, brandSlug)
      : null;
  }, [
    tree,
    node,
    brandSlug,
    globalBrandPage,
  ]);

  const brandName = brandSlug
    ? getBrandName(brandNode) ||
      prettify(brandSlug)
    : "";

  const brandImage = useMemo(
    () => resolveBrandImage(brandNode),
    [brandNode]
  );

  // =====================================================
  // BANNERS
  // =====================================================

  const banners = useMemo(() => {
    if (brandSlug) {
      return resolveBanners(brandNode, true);
    }

    return resolveBanners(node, false);
  }, [brandSlug, brandNode, node]);

  // =====================================================
  // LOAD PRODUCTS
  // =====================================================

  useEffect(() => {
    // Category page অথবা brand page ছাড়া request হবে না

    if (!brandSlug && !node?.slug) {
      setProducts([]);
      setProductsLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadProducts() {
      try {
        setProductsLoading(true);
        setProductError("");

        const list = await fetchProducts(
          {
            categorySlug: globalBrandPage
              ? ""
              : node?.slug || "",

            brandSlug: brandSlug || "",
          },
          controller.signal
        );

        if (!controller.signal.aborted) {
          setProducts(
            list.filter(
              (product) =>
                product?.isActive !== false
            )
          );
        }
      } catch (error) {
        if (error.name === "AbortError") return;

        console.error(
          "Products API error:",
          error
        );

        setProducts([]);
        setProductError(
          error.message || "Product load failed"
        );

        showReviewToast(
          "Product load failed",
          5000,
          "error"
        );
      } finally {
        if (!controller.signal.aborted) {
          setProductsLoading(false);
        }
      }
    }

    loadProducts();

    return () => controller.abort();
  }, [
    node?._id,
    node?.slug,
    brandSlug,
    globalBrandPage,
  ]);

  // =====================================================
  // RESET FILTERS WHEN ROUTE CHANGES
  // =====================================================

  useEffect(() => {
    setFilters(INITIAL_FILTERS);
    setSort("default");
    setVisible(PAGE_SIZE);
    setMobileFilter(false);
  }, [
    slug,
    parentCategorySlug,
    brandSlug,
    globalBrandPage,
  ]);

  // =====================================================
  // BASE PRODUCTS
  // =====================================================

  const allBase = useMemo(
    () =>
      products.filter(
        (product) =>
          product?.isActive !== false &&
          (
            !brandSlug ||
            getBrandSlug(product.brand) ===
              slugify(brandSlug)
          )
      ),
    [products, brandSlug]
  );

  // =====================================================
  // ROUTE CATEGORY
  // =====================================================

  const routeCategoryId =
    brandSlug && !globalBrandPage && node?._id
      ? String(node._id)
      : "";

  const routeSubtreeIds = useMemo(
    () =>
      routeCategoryId
        ? collectCategoryIds(node)
        : new Set(),
    [routeCategoryId, node]
  );

  // Product কোন pill-এর অধীনে পড়বে

  const pillIdOf = useCallback(
    (product) => {
      if (
        routeCategoryId &&
        LEVEL_FIELDS.some((field) =>
          routeSubtreeIds.has(
            String(idOf(product?.[field]) || "")
          )
        )
      ) {
        return routeCategoryId;
      }

      const leaf = getLeafCategory(
        product,
        categoryIndex
      );

      return leaf?._id
        ? String(leaf._id)
        : "";
    },
    [
      routeCategoryId,
      routeSubtreeIds,
      categoryIndex,
    ]
  );

  // =====================================================
  // BRAND CATEGORY LIST
  // =====================================================

  const brandCategories = useMemo(() => {
    if (!brandSlug) return [];

    const map = new Map();

    if (routeCategoryId) {
      map.set(routeCategoryId, {
        id: routeCategoryId,
        name: node.name,
        count: 0,
      });
    }

    allBase.forEach((product) => {
      const id = pillIdOf(product);

      if (!id) return;

      let entry = map.get(id);

      if (!entry) {
        const category =
          categoryIndex.get(id) ||
          getLeafCategory(product, categoryIndex);

        entry = {
          id,
          name: category?.name || "",
          count: 0,
        };

        map.set(id, entry);
      }

      entry.count += 1;
    });

    return [...map.values()]
      .filter((entry) => entry.name)
      .sort((a, b) => {
        if (a.id === routeCategoryId) return -1;
        if (b.id === routeCategoryId) return 1;

        return a.name.localeCompare(b.name);
      });
  }, [
    allBase,
    brandSlug,
    routeCategoryId,
    node,
    pillIdOf,
    categoryIndex,
  ]);

  // User কিছু select না করলে default = route category

  const activeCategory =
    filters.category || routeCategoryId;

  // =====================================================
  // CATEGORY FILTER
  // =====================================================

  const base = useMemo(() => {
    if (!brandSlug || !activeCategory) {
      return allBase;
    }

    return allBase.filter(
      (product) =>
        pillIdOf(product) === activeCategory
    );
  }, [
    allBase,
    brandSlug,
    activeCategory,
    pillIdOf,
  ]);

  // =====================================================
  // FILTER OPTIONS
  // =====================================================

  const options = useMemo(() => {
    const brands = [
      ...new Set(
        base
          .map((product) =>
            getBrandName(product.brand)
          )
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));

    // COLORS

    const colorMap = new Map();

    base.forEach((product) => {
      asArray(product.colors).forEach((color) => {
        const name = normalizeText(color);

        if (name) {
          colorMap.set(
            name,
            typeof color === "object"
              ? color.code || ""
              : ""
          );
        }
      });

      asArray(product.variants).forEach(
        (variant) => {
          const name = normalizeText(
            variant?.color
          );

          if (
            name &&
            !colorMap.has(name)
          ) {
            colorMap.set(
              name,
              variant?.color?.code || ""
            );
          }
        }
      );
    });

    const colors = [...colorMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, code]) => ({
        value: name,
        label: name,
        swatch: code || null,
      }));

    // RAM & STORAGE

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

    // SIZES

    const sizes = [
      ...new Set(
        base.flatMap((product) =>
          valuesToArray(product.sizes)
        )
      ),
    ].sort();

    // PRICE

    const prices = base
      .map(sellPrice)
      .filter(
        (price) =>
          Number.isFinite(price) && price > 0
      );

    const minPrice = prices.length
      ? Math.floor(Math.min(...prices))
      : 0;

    const maxPrice = prices.length
      ? Math.ceil(Math.max(...prices))
      : 0;

    // DYNAMIC SPECIFICATIONS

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
            (value) => {
              specificationMap
                .get(key)
                .add(value);
            }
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
      brands,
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
  // FILTER + SORT
  // =====================================================

  const filtered = useMemo(() => {
    const [priceMin, priceMax] = priceRange;

    const list = base.filter((product) => {
      // BRAND

      if (
        brandSlug &&
        getBrandSlug(product.brand) !==
          slugify(brandSlug)
      ) {
        return false;
      }

      const sell = sellPrice(product);

      // PRICE

      if (
        options.maxPrice > 0 &&
        (
          sell < priceMin ||
          sell > priceMax
        )
      ) {
        return false;
      }

      // STOCK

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

      // COLOR

      if (
        filters.colors.length &&
        !colorNames(product).some(
          (color) =>
            filters.colors.includes(color)
        )
      ) {
        return false;
      }

      // RAM & STORAGE

      if (
        filters.memory.length &&
        !memoryLabels(product).some(
          (memory) =>
            filters.memory.includes(memory)
        )
      ) {
        return false;
      }

      // SIZE

      if (
        filters.sizes.length &&
        !valuesToArray(product.sizes).some(
          (size) =>
            filters.sizes.includes(size)
        )
      ) {
        return false;
      }

      // RATING

      if (
        filters.rating &&
        (Number(product.rating) || 0) <
          filters.rating
      ) {
        return false;
      }

      // PRODUCT TYPE

      if (filters.tags.length) {
        const matched = filters.tags.some(
          (tag) =>
            (tag === "new" && product.isNew) ||
            (
              tag === "featured" &&
              product.isFeatured
            ) ||
            (
              tag === "best" &&
              product.isBestSeller
            )
        );

        if (!matched) return false;
      }

      // DYNAMIC SPECIFICATION FILTERS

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
    brandSlug,
    priceRange,
  ]);

  // =====================================================
  // PRODUCT SLIDERS
  // =====================================================

  const topSelling = useMemo(
    () =>
      filtered
        .filter(
          (product) => product.isBestSeller
        )
        .slice(0, 12),
    [filtered]
  );

  const trending = useMemo(
    () =>
      filtered
        .filter(
          (product) => product.isFeatured
        )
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
      const currentValues =
        previous.specifications[specName] || [];

      const nextValues =
        currentValues.includes(value)
          ? currentValues.filter(
              (item) => item !== value
            )
          : [...currentValues, value];

      return {
        ...previous,

        specifications: {
          ...previous.specifications,
          [specName]: nextValues,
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
    setFilters((previous) => ({
      ...INITIAL_FILTERS,
      category: previous.category,
    }));

    setVisible(PAGE_SIZE);
  };

  const selectCategory = (categoryId) => {
    setVisible(PAGE_SIZE);

    setFilters({
      ...INITIAL_FILTERS,
      category: categoryId,
    });
  };

  // =====================================================
  // BRAND LIST
  // =====================================================

  const brandList = useMemo(() => {
    const brandMap = new Map();

    getConfiguredBrands(node).forEach(
      (brand) => {
        const name = getBrandName(brand);

        if (!name) return;

        const brandSlugValue =
          getBrandSlug(brand) || slugify(name);

        brandMap.set(brandSlugValue, {
          name,
          slug: brandSlugValue,
        });
      }
    );

    options.brands.forEach((name) => {
      const brandSlugValue = slugify(name);

      if (!brandMap.has(brandSlugValue)) {
        brandMap.set(brandSlugValue, {
          name,
          slug: brandSlugValue,
        });
      }
    });

    return [...brandMap.values()].sort(
      (a, b) =>
        a.name.localeCompare(b.name)
    );
  }, [node, options.brands]);

  // =====================================================
  // ACTIVE FILTERS
  // =====================================================

  const hasActive =
    filters.price !== null ||
    filters.stock.length > 0 ||
    filters.colors.length > 0 ||
    filters.memory.length > 0 ||
    filters.sizes.length > 0 ||
    filters.rating > 0 ||
    filters.tags.length > 0 ||
    Object.values(
      filters.specifications
    ).some(
      (values) => values.length > 0
    );

  const noPriceData = options.maxPrice === 0;

  const selectedBrandCategory =
    brandCategories.find(
      (category) =>
        category.id === activeCategory
    );

  const listTitle = brandSlug
    ? selectedBrandCategory
      ? brandCategoryLabel(
          brandName,
          selectedBrandCategory.name
        )
      : `All ${brandName} Products`
    : `All ${node?.name || ""}`;

  // =====================================================
  // LOADING / ERROR
  // =====================================================

  if (treeLoading) {
    return (
      <main className="mx-auto max-w-[1300px] px-5 py-20 text-center text-gray-500">
        Loading categories...
      </main>
    );
  }

  if (treeError) {
    return (
      <main className="mx-auto max-w-[1300px] px-5 py-20 text-center">
        <p className="text-red-500">
          {treeError}
        </p>

        <Link
          href={CATEGORY_BASE}
          className="mt-4 inline-block underline"
        >
          Back to Categories
        </Link>
      </main>
    );
  }

  // Global brand route-এ node আবশ্যক নয়

  if (!node && !globalBrandPage) {
    return (
      <main className="mx-auto max-w-[1300px] px-5 py-20 text-center">
        <p className="text-red-500">
          Category not found
        </p>

        <Link
          href={CATEGORY_BASE}
          className="mt-4 inline-block underline"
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
    <aside className="rounded-2xl bg-white p-3">
      {!brandSlug && children.length > 0 && (
        <FilterSection title="Sub Categories">
          <ul className="space-y-2 px-1">
            {children.map((child) => (
              <li key={child._id}>
                <Link
                  href={`${CATEGORY_BASE}/${child.slug}`}
                  className="text-xs text-gray-600 hover:text-[#6b3b0a]"
                >
                  {child.name}
                </Link>
              </li>
            ))}
          </ul>
        </FilterSection>
      )}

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

        <div className="mt-3 flex items-center gap-2">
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

      <FilterSection title="Color">
        <CheckList
          items={options.colors}
          selected={filters.colors}
          onToggle={toggle("colors")}
        />
      </FilterSection>

      <FilterSection title="RAM & Storage">
        <CheckList
          items={options.memory}
          selected={filters.memory}
          onToggle={toggle("memory")}
        />
      </FilterSection>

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

      <FilterSection
        title="Rating"
        defaultOpen={false}
      >
        <div className="space-y-2.5">
          {[4, 3, 2].map((rating) => (
            <label
              key={rating}
              className="flex cursor-pointer items-center gap-2 text-xs text-gray-600"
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
              className="text-[11px] text-gray-400 underline"
            >
              Clear rating
            </button>
          )}
        </div>
      </FilterSection>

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
          ]}
          selected={filters.tags}
          onToggle={toggle("tags")}
        />
      </FilterSection>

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

      {hasActive && (
        <button
          type="button"
          onClick={clearAll}
          className="mt-2 w-full rounded-lg border border-gray-200 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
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
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .dz-banner .swiper-pagination {
              bottom: 12px !important;
            }

            .dz-banner .swiper-pagination-bullet {
              width: 8px;
              height: 8px;
              background: #fff;
              opacity: .6;
              transition: all .2s;
            }

            .dz-banner .swiper-pagination-bullet-active {
              width: 26px;
              border-radius: 999px;
              background: #e2b98b;
              opacity: 1;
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

      <div className="mx-auto max-w-[1440px] px-4 py-5 md:px-5">

        {/* =====================================================
            BREADCRUMB
            BRAND: Home / Brands / Apple
            CATEGORY: Home / Categories / Electronics / Mobile
        ===================================================== */}

        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-2 text-xs text-gray-500"
        >
          {/* HOME */}

          <Link
            href="/"
            className="transition hover:text-[#6b3b0a]"
          >
            Home
          </Link>

          <span>/</span>

          {/* ======================================
              BRAND PAGE BREADCRUMB
              /brands/apple
              /brands/phone/apple
              Both show Home / Brands / Apple
          ====================================== */}

          {brandSlug ? (
            <>
              <Link
                href={BRAND_BASE}
                className="transition hover:text-[#6b3b0a]"
              >
                Brands
              </Link>

              <span>/</span>

              <span
                aria-current="page"
                className="font-semibold text-[#6b3b0a]"
              >
                {brandName || prettify(brandSlug)}
              </span>
            </>
          ) : (

            /* ======================================
               CATEGORY PAGE BREADCRUMB
               /categories/mobile
               /categories/electronics/mobile
            ====================================== */

            <>
              <Link
                href={CATEGORY_BASE}
                className="transition hover:text-[#6b3b0a]"
              >
                Categories
              </Link>

              {path.map((item, index) => {
                const isLast =
                  index === path.length - 1;

                return (
                  <span
                    key={item._id || item.slug}
                    className="flex items-center gap-2"
                  >
                    <span>/</span>

                    {isLast ? (
                      <span
                        aria-current="page"
                        className="font-semibold text-[#6b3b0a]"
                      >
                        {item.name}
                      </span>
                    ) : (
                      <Link
                        href={`${CATEGORY_BASE}/${item.slug}`}
                        className="transition hover:text-[#6b3b0a]"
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
            BRAND CATEGORY PILLS
        ===================================================== */}

        {brandSlug && (
          <div className="mb-5 flex flex-wrap gap-2">
            {[
              ...(routeCategoryId
                ? []
                : [
                    {
                      id: "",
                      label: `All ${brandName}`,
                      count: allBase.length,
                    },
                  ]),

              ...brandCategories.map(
                (category) => ({
                  id: category.id,
                  label: brandCategoryLabel(
                    brandName,
                    category.name
                  ),
                  count: category.count,
                })
              ),
            ].map((pill) => {
              const active =
                activeCategory === pill.id;

              return (
                <button
                  key={pill.id || "all"}
                  type="button"
                  onClick={() =>
                    selectCategory(pill.id)
                  }
                  className={`rounded-full border px-4 py-1.5 text-xs transition ${
                    active
                      ? "border-[#6b3b0a] bg-[#6b3b0a] font-semibold text-white"
                      : "border-gray-200 bg-white text-[#2b3a67] hover:border-[#6b3b0a]"
                  }`}
                >
                  {pill.label}

                  {!productsLoading && (
                    <span
                      className={`ml-1 ${
                        active
                          ? "text-white/70"
                          : "text-gray-400"
                      }`}
                    >
                      ({pill.count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* =====================================================
            CATEGORY BRAND PILLS
        ===================================================== */}

        {!brandSlug && !globalBrandPage && (
          <div className="mb-5 flex flex-wrap gap-2">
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
                  currentBrandSlug
                    ? slugify(currentBrandSlug) ===
                      slugify(brandSlug)
                    : !brandSlug;

                const href = currentBrandSlug
                  ? `${BRAND_BASE}/${node.slug}/${currentBrandSlug}`
                  : `${CATEGORY_BASE}/${node.slug}`;

                return (
                  <Link
                    key={label}
                    href={href}
                    className={`rounded-full border px-4 py-1.5 text-xs transition ${
                      active
                        ? "border-[#6b3b0a] bg-[#6b3b0a] font-semibold text-white"
                        : "border-gray-200 bg-white text-[#2b3a67] hover:border-[#6b3b0a]"
                    }`}
                  >
                    {label}
                  </Link>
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
          className="mb-4 w-full rounded-lg border border-gray-200 bg-white py-2 text-sm font-medium lg:hidden"
        >
          {mobileFilter
            ? "Hide Filters"
            : "Show Filters"}
        </button>

        <div className="grid gap-5 lg:grid-cols-[240px_1fr]">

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
              {listTitle}
            </h1>

            {/* BRAND IMAGE */}

            {brandSlug && brandImage && (
              <div className="mb-5 flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm">
                <img
                  src={brandImage}
                  alt={brandName || "Brand"}
                  className="h-16 w-16 rounded-lg object-contain"
                />

                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {brandName}
                  </h2>

                  <p className="text-xs text-gray-500">
                    Explore {brandName} Products
                  </p>
                </div>
              </div>
            )}

            {/* CATEGORY / BRAND BANNER */}

            {banners.length > 0 && (
              <section className="dz-banner mb-6 w-full overflow-hidden rounded-2xl">
                <Swiper
                  key={`${slug}-${brandSlug}-${banners.length}`}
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
                                className="block h-[160px] w-full object-cover sm:h-[220px] md:h-[200px] lg:h-[240px]"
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
                                className="block h-[160px] w-full object-cover sm:h-[220px] md:h-[200px] lg:h-[240px]"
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
                            className="block h-[160px] w-full object-cover sm:h-[220px] md:h-[200px] lg:h-[240px]"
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

            {/* TOP SELLING */}

            <ProductSlider
              title="Top Selling"
              products={topSelling}
            />

            {/* TRENDING */}

            <ProductSlider
              title="Trending"
              products={trending}
              dark
            />

            {/* ALL PRODUCTS */}

            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-gray-900">
                  {listTitle}{" "}
                  <span className="text-sm font-normal text-gray-400">
                    ({filtered.length})
                  </span>
                </h2>

                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setVisible(PAGE_SIZE);
                  }}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 outline-none"
                >
                  <option value="default">
                    Default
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

              {productsLoading && (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                  {[1, 2, 3, 4].map((item) => (
                    <PlaceholderCard key={item} />
                  ))}
                </div>
              )}

              {/* ERROR */}

              {!productsLoading &&
                productError && (
                  <div className="rounded-2xl bg-white px-4 py-12 text-center">
                    <p className="text-sm text-red-500">
                      {productError}
                    </p>

                    <p className="mt-2 text-xs text-gray-400">
                      API URL এবং backend response চেক করো।
                    </p>
                  </div>
                )}

              {/* EMPTY */}

              {!productsLoading &&
                !productError &&
                filtered.length === 0 && (
                  <div className="rounded-2xl bg-white py-16 text-center text-sm text-gray-400">
                    কোনো প্রোডাক্ট পাওয়া যায়নি
                  </div>
                )}

              {/* PRODUCTS */}

              {!productsLoading &&
                !productError &&
                filtered.length > 0 && (
                  <>
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                      {filtered
                        .slice(0, visible)
                        .map((product) => (
                          <ProductCard
                            key={product._id}
                            product={product}
                          />
                        ))}
                    </div>

                    {visible < filtered.length && (
                      <div className="mt-6 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setVisible(
                              (value) =>
                                value + PAGE_SIZE
                            )
                          }
                          className="rounded-lg bg-[#6b3b0a] px-8 py-2.5 text-sm font-semibold text-white hover:opacity-90"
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
