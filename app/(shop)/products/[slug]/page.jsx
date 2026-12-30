/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Inter } from "next/font/google";
import DOMPurify from "isomorphic-dompurify";
import { showReviewToast } from "../../../Componant/Layout/showReviewToast.jsx";
import {
  ChevronRight,
  Minus,
  Plus,
  ArrowLeftRight,
  MessageCircle,
  Percent,
  ShoppingBag,
  Truck,
  Check,
  ShieldCheck,
  Store,
} from "lucide-react";

import useCompareStore from "../../../../Data/Compair.js";
import RecentlyViewed from "../../../Componant/Layout/RecentlyViwe.jsx";
import useStore from "../../../../Data/store.js";
import ProductReviews from "../../../Componant/Layout/ProductReview.jsx";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

// =====================================================
// HELPERS
// =====================================================

const getVariantColorName = (variant) =>
  typeof variant?.color === "string"
    ? variant.color
    : variant?.color?.name || variant?.color?.value || "";

const getVariantLabel = (variant) =>
  (variant?.variantName || variant?.region || "").trim();

// Normalize image URL to detect duplicate images
const normalizeImageUrl = (url) => {
  if (typeof url !== "string") return "";

  return url
    .trim()
    .split("?")[0]
    .split("#")[0]
    .replace(/\/+$/, "");
};

// Remove duplicate images while preserving order
const uniqueImages = (images = []) => {
  const seen = new Set();

  return images.filter((image) => {
    if (typeof image !== "string" || !image.trim()) return false;

    const normalized = normalizeImageUrl(image);

    if (!normalized || seen.has(normalized)) return false;

    seen.add(normalized);
    return true;
  });
};

// imageColors থেকে কোন color-এর কোন gallery images
const getImagesForColor = (product, colorName) => {
  if (!product || !colorName) return [];

  const mappings = Array.isArray(product.imageColors)
    ? product.imageColors
    : [];

  const matched = mappings
    .filter(
      (m) =>
        String(m?.colorName || "")
          .trim()
          .toLowerCase() === String(colorName).trim().toLowerCase()
    )
    .map((m) => m?.image)
    .filter(Boolean);

  return uniqueImages(matched);
};

// কোন gallery image কোন color-এর
const getColorNameForImage = (product, imageUrl) => {
  if (!product || !imageUrl) return "";

  const mappings = Array.isArray(product.imageColors)
    ? product.imageColors
    : [];

  const found = mappings.find(
    (m) => normalizeImageUrl(m?.image) === normalizeImageUrl(imageUrl)
  );

  return found?.colorName || "";
};

// Find first gallery index for selected color
const findImageIndexForColor = (product, colorName, galleryImages = []) => {
  if (!product || !colorName || !Array.isArray(galleryImages)) {
    return -1;
  }

  const mappedImages = getImagesForColor(product, colorName);

  if (!mappedImages.length) return -1;

  return galleryImages.findIndex((galleryImage) =>
    mappedImages.some(
      (mappedImage) =>
        normalizeImageUrl(mappedImage) ===
        normalizeImageUrl(galleryImage)
    )
  );
};

const matchesSelection = (variant, sel) =>
  (!sel.color || getVariantColorName(variant) === sel.color) &&
  (!sel.ram || (variant?.ram || "") === sel.ram) &&
  (!sel.storage || (variant?.storage || "") === sel.storage) &&
  (!sel.variantName || getVariantLabel(variant) === sel.variantName);

// =====================================================
// SPECIFICATION NORMALIZER
// =====================================================

function normalizeSpecGroups(product) {
  if (!product) return [];

  if (Array.isArray(product.specificationGroups)) {
    const groups = product.specificationGroups
      .map((group, gIndex) => ({
        id: group?._id || `group-${gIndex}`,
        category: String(group?.category || "").trim(),
        items: (Array.isArray(group?.items) ? group.items : [])
          .map((item, iIndex) => {
            const key = String(item?.key || "").trim();
            const originalValue = String(item?.value || "").trim();
            const brandInfo = getBrandInfo(product);

            return {
              id: item?._id || `item-${gIndex}-${iIndex}`,
              key,
              value:
                key.toLowerCase() === "brand"
                  ? brandInfo.name ||
                    (isObjectIdString(originalValue) ? "" : originalValue)
                  : originalValue,
            };
          })
          .filter((item) => item.key && item.value),
      }))
      .filter((group) => group.category && group.items.length);

    if (groups.length) return groups;
  }

  const general = [
    {
      id: "brand",
      key: "Brand",
      value: getBrandInfo(product).name,
    },
    {
      id: "model",
      key: "Model",
      value: product.name || "",
    },
  ].filter((item) => item.value);

  const flat = (Array.isArray(product.specifications)
    ? product.specifications
    : []
  )
    .map((spec, index) => ({
      id: spec?._id || `spec-${index}`,
      key: String(spec?.key || "").trim(),
      value: String(spec?.value || "").trim(),
    }))
    .filter(
      (item) =>
        item.key &&
        item.value &&
        !["brand", "model"].includes(item.key.toLowerCase())
    );

  const groups = [
    {
      id: "general",
      category: "General",
      items: general,
    },
  ];

  if (flat.length) {
    groups.push({
      id: "specs",
      category: "Specifications",
      items: flat,
    });
  }

  return groups;
}

// =====================================================
// DESCRIPTION NORMALIZER
// =====================================================

function normalizeDescriptionSections(product) {
  const raw =
    product?.descriptionSections ||
    product?.sections ||
    product?.description ||
    [];

  if (typeof raw === "string") {
    return raw.trim() ? [{ description: raw }] : [];
  }

  return Array.isArray(raw) ? raw : [];
}

// =====================================================
// BREADCRUMB
// =====================================================

const FROM_PATH = /^\/(brands|categories)((?:\/[A-Za-z0-9_-]+)*)\/?$/;

const humanize = (value) =>
  String(value)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const toSlug = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// =====================================================
// BRAND NORMALIZER
// =====================================================

// MongoDB ObjectId হলে সেটিকে কখনো Brand name হিসেবে দেখাব না।
const isObjectIdString = (value) =>
  typeof value === "string" && /^[a-f0-9]{24}$/i.test(value.trim());

function getBrandInfo(product) {
  const rawBrand = product?.brand;

  const populatedBrand =
    rawBrand && typeof rawBrand === "object" && !Array.isArray(rawBrand)
      ? rawBrand
      : null;

  const rawBrandName =
    populatedBrand?.name ||
    (typeof rawBrand === "string" && !isObjectIdString(rawBrand)
      ? rawBrand
      : "");

  const slug = String(
    populatedBrand?.slug || product?.brandSlug || toSlug(rawBrandName)
  )
    .trim()
    .toLowerCase();

  // Populate না থাকলে brandSlug থেকে readable fallback।
  // সঠিক Brand name পেতে Backend-এ .populate("brand", "name slug") লাগবে।
  const name = String(rawBrandName || (slug ? humanize(slug) : "")).trim();

  return { name, slug };
}

function buildBreadcrumbs(product, from) {
  const home = { label: "Home", href: "/" };
  const current = { label: product.name };

  const path = String(from || "").split(/[?#]/)[0];
  const match = FROM_PATH.exec(path);

  if (!match) return [home, current];

  const type = match[1];
  const segments = match[2].split("/").filter(Boolean);

  const nodes = [
    product.category,
    product.subCategory,
    product.childCategory,
    product.subChildCategory,
    ...(Array.isArray(product.additionalCategories)
      ? product.additionalCategories
      : []),
  ].filter(
    (node) => node && typeof node === "object" && node.slug && node.name
  );

  const { name: brandName, slug: brandSlug } = getBrandInfo(product);

  const labelFor = (segment) => {
    const lower = segment.toLowerCase();

    const node = nodes.find(
      (item) => String(item.slug).toLowerCase() === lower
    );

    if (node) return node.name;

    if (brandName && lower === brandSlug) return brandName;

    return humanize(segment);
  };

  return [
    home,
    {
      label: type === "brands" ? "Brands" : "Categories",
      href: `/${type}`,
    },
    ...segments.map((segment, index) => ({
      label: labelFor(segment),
      href: `/${type}/${segments.slice(0, index + 1).join("/")}`,
    })),
    current,
  ];
}

// =====================================================
// BREADCRUMB COMPONENT
// =====================================================

function Breadcrumb({ items }) {
  return (
    <div className="mx-auto max-w-[1280px] px-4 pt-5 sm:px-6">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-[12px] text-gray-500 sm:text-[13px]">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;

            return (
              <li
                key={`${item.label}-${index}`}
                className="flex min-w-0 items-center gap-1.5"
              >
                {index > 0 && (
                  <ChevronRight
                    size={14}
                    className="shrink-0 text-gray-400"
                  />
                )}

                {isLast ? (
                  <span
                    aria-current="page"
                    className="max-w-[220px] truncate font-medium text-gray-900 sm:max-w-[420px]"
                  >
                    {item.label}
                  </span>
                ) : (
                  <Link
                    href={item.href || "/"}
                    className="transition-colors hover:text-orange-600"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}

// =====================================================
// MAIN PRODUCT DETAILS PAGE
// =====================================================

export default function ProductDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const slug = params?.slug;
  const from = searchParams?.get("from") || "";
  // ভিডিও (Clip to Cart) থেকে আসা ভ্যারিয়েন্ট: ?variant=<id>
  const variantParam = searchParams?.get("variant") || "";

  const { addTocart } = useStore();
  const { addToCompare } = useCompareStore();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedColorImage, setSelectedColorImage] = useState("");

  const [selectedRam, setSelectedRam] = useState("");
  const [selectedStorage, setSelectedStorage] = useState("");
  const [selectedVariantName, setSelectedVariantName] = useState("");

  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);

  const [activeTab, setActiveTab] = useState("specification");

  // =====================================================
  // FETCH PRODUCT
  // =====================================================

  useEffect(() => {
    if (!slug) return;

    let cancelled = false;

    async function fetchProduct() {
      try {
        setLoading(true);

        const currentSlug = Array.isArray(slug) ? slug[0] : slug;

        const response = await fetch(
          `${API_BASE}/products/productslugs/${encodeURIComponent(
            currentSlug
          )}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch product");
        }

        const data = await response.json();

        let foundProduct = null;

        if (Array.isArray(data)) {
          foundProduct =
            data.find(
              (item) =>
                item?.slug === currentSlug || item?._id === currentSlug
            ) || null;
        } else if (Array.isArray(data?.products)) {
          foundProduct =
            data.products.find(
              (item) =>
                item?.slug === currentSlug || item?._id === currentSlug
            ) || null;
        } else if (Array.isArray(data?.data)) {
          foundProduct =
            data.data.find(
              (item) =>
                item?.slug === currentSlug || item?._id === currentSlug
            ) || null;
        } else if (data?.product) {
          foundProduct = data.product;
        } else if (data?.data?.product) {
          foundProduct = data.data.product;
        } else if (data?._id || data?.slug) {
          foundProduct = data;
        } else if (data?.data?._id || data?.data?.slug) {
          foundProduct = data.data;
        }

        if (cancelled) return;

        setProduct(foundProduct);

        setSelectedImage(0);
        setSelectedColorImage("");
        setSelectedColor("");
        setSelectedRam("");
        setSelectedStorage("");
        setSelectedVariantName("");
        setSelectedVariant(null);
        setQuantity(1);
        setActiveTab("specification");

        // URL-এর ভ্যারিয়েন্ট থাকলে সেটাই, না পেলে প্রথমটা
        const firstVariant =
          foundProduct?.variants?.find(
            (v) => String(v?._id) === variantParam
          ) ||
          foundProduct?.variants?.[0] ||
          null;

        const productColors = Array.isArray(foundProduct?.colors)
          ? foundProduct.colors
          : [];

        const variantColorName = firstVariant
          ? getVariantColorName(firstVariant)
          : "";

        // Default color: variant-এর color, না থাকলে প্রথম color
        let defaultColorName = "";

        if (variantColorName) {
          defaultColorName = variantColorName;
        } else if (productColors.length > 0) {
          const c0 = productColors[0];

          defaultColorName =
            typeof c0 === "string" ? c0 : c0?.name || c0?.value || "";
        }

        setSelectedColor(defaultColorName);
        setSelectedColorImage("");
        setSelectedImage(0);

        if (firstVariant) {
          setSelectedRam(firstVariant?.ram || "");
          setSelectedStorage(firstVariant?.storage || "");
          setSelectedVariantName(getVariantLabel(firstVariant));
        } else if (foundProduct?.sizes?.length) {
          const firstSize = foundProduct.sizes[0];

          setSelectedStorage(
            typeof firstSize === "object"
              ? firstSize?.name ||
                  firstSize?.value ||
                  firstSize?.storage ||
                  ""
              : firstSize
          );
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Product details error:", error);
          setProduct(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchProduct();

    return () => {
      cancelled = true;
    };
  }, [slug, variantParam]);

  // =====================================================
  // PRODUCT IMAGES - UNIQUE GALLERY
  // =====================================================

  const images = useMemo(() => {
    if (!product) return [];

    return uniqueImages([
      ...(Array.isArray(product.images) ? product.images : []),
      ...(product.image ? [product.image] : []),
    ]);
  }, [product]);

  // =====================================================
  // COLORS - imageColors থেকে mapped images
  // =====================================================

  const colors = useMemo(() => {
    if (!Array.isArray(product?.colors)) return [];

    const seenColors = new Set();

    return product.colors
      .map((color) => {
        if (typeof color === "string") {
          const imagesForColor = getImagesForColor(product, color);

          return {
            name: color,
            code: "#d1d5db",
            image: imagesForColor[0] || "",
            images: imagesForColor,
          };
        }

        const name = color?.name || color?.value || "";
        const imagesForColor = getImagesForColor(product, name);

        return {
          name,
          code: color?.code || color?.color || "#d1d5db",
          image: imagesForColor[0] || "",
          images: imagesForColor,
        };
      })
      .filter((color) => {
        if (!color.name) return false;

        const key = color.name.trim().toLowerCase();

        if (seenColors.has(key)) return false;

        seenColors.add(key);
        return true;
      });
  }, [product]);

  // =====================================================
  // VARIANTS
  // =====================================================

  const variants = useMemo(
    () => (Array.isArray(product?.variants) ? product.variants : []),
    [product]
  );

  const ramOptions = useMemo(
    () => [...new Set(variants.map((v) => v?.ram).filter(Boolean))],
    [variants]
  );

  const variantStorageOptions = useMemo(
    () => [...new Set(variants.map((v) => v?.storage).filter(Boolean))],
    [variants]
  );

  const variantNameOptions = useMemo(
    () => [...new Set(variants.map(getVariantLabel).filter(Boolean))],
    [variants]
  );

  const oldStorageOptions = useMemo(() => {
    if (!Array.isArray(product?.sizes)) return [];

    return product.sizes
      .map((size) =>
        typeof size === "string"
          ? size
          : size?.name || size?.value || size?.storage || ""
      )
      .filter(Boolean);
  }, [product]);

  const storageOptions =
    variants.length > 0 ? variantStorageOptions : oldStorageOptions;

  // =====================================================
  // VARIANT MATCHING
  // =====================================================

  const findVariant = (color, ram, storage, variantName) =>
    variants.find(
      (variant) =>
        getVariantColorName(variant) === color &&
        (variant?.ram || "") === ram &&
        (variant?.storage || "") === storage &&
        (variantNameOptions.length === 0 ||
          getVariantLabel(variant) === variantName)
    ) || null;

  useEffect(() => {
    if (!variants.length) {
      setSelectedVariant(null);
      return;
    }

    setSelectedVariant(
      findVariant(
        selectedColor,
        selectedRam,
        selectedStorage,
        selectedVariantName
      )
    );
  }, [
    variants,
    selectedColor,
    selectedRam,
    selectedStorage,
    selectedVariantName,
  ]);

  // =====================================================
  // COLOR AND IMAGE SYNCHRONIZATION
  // =====================================================

  useEffect(() => {
    if (!product || !selectedColor || !images.length) return;

    const mappedIndex = findImageIndexForColor(
      product,
      selectedColor,
      images
    );

    if (mappedIndex === -1) return;

    const currentUrl = images[selectedImage];

    const mappedUrls = getImagesForColor(product, selectedColor);

    const alreadyOnMapped = mappedUrls.some(
      (url) =>
        normalizeImageUrl(url) === normalizeImageUrl(currentUrl)
    );

    if (!alreadyOnMapped) {
      setSelectedImage(mappedIndex);
    }
  }, [product, selectedColor, images]);

  useEffect(() => {
    setQuantity(1);
  }, [selectedVariant]);

  // =====================================================
  // STOCK AND PRICE
  // =====================================================

  const currentStock = selectedVariant
    ? Number(selectedVariant.stock ?? 0)
    : Number(product?.stock ?? 0);

  const displayPrice =
    selectedVariant?.price !== undefined &&
    selectedVariant?.price !== null
      ? Number(selectedVariant.price)
      : Number(product?.discountPrice ?? product?.price ?? 0);

  const originalPrice =
    !selectedVariant &&
    product?.discountPrice != null &&
    product?.price != null &&
    Number(product.price) > Number(product.discountPrice)
      ? Number(product.price)
      : null;

  const hasVariants = variants.length > 0;
  const variantFound = !hasVariants || Boolean(selectedVariant);
  const isOutOfStock = currentStock <= 0;

  // =====================================================
  // VARIANT AVAILABILITY
  // =====================================================

  const isRamAvailable = (ram) =>
    !variants.length ||
    variants.some(
      (variant) =>
        matchesSelection(variant, {
          color: selectedColor,
          storage: selectedStorage,
          variantName: selectedVariantName,
        }) && variant?.ram === ram
    );

  const isStorageAvailable = (storage) =>
    !variants.length ||
    variants.some(
      (variant) =>
        matchesSelection(variant, {
          color: selectedColor,
          ram: selectedRam,
          variantName: selectedVariantName,
        }) && variant?.storage === storage
    );

  const isColorAvailable = (colorName) =>
    !variants.length ||
    variants.some(
      (variant) =>
        matchesSelection(variant, {
          ram: selectedRam,
          storage: selectedStorage,
          variantName: selectedVariantName,
        }) && getVariantColorName(variant) === colorName
    );

  const isVariantNameAvailable = (name) =>
    !variants.length ||
    variants.some(
      (variant) =>
        matchesSelection(variant, {
          color: selectedColor,
          ram: selectedRam,
          storage: selectedStorage,
        }) && getVariantLabel(variant) === name
    );

  // =====================================================
  // SELECT COLOR + SYNC GALLERY
  // =====================================================

  const handleColorSelect = (color) => {
    const name = color?.name || "";

    setSelectedColor(name);
    setSelectedColorImage("");

    const idx = findImageIndexForColor(product, name, images);

    if (idx !== -1) {
      setSelectedImage(idx);
    }
  };

  const increaseQuantity = () => {
    if (currentStock > quantity) {
      setQuantity((prev) => prev + 1);
    }
  };

  const decreaseQuantity = () => {
    if (quantity > 1) {
      setQuantity((prev) => prev - 1);
    }
  };

  // =====================================================
  // CREATE CART PRODUCT
  // =====================================================

  const createCartProduct = () => ({
    ...product,

    quantity,

    selectedColor,
    selectedRam,
    selectedStorage,
    selectedVariantName,

    selectedVariant: selectedVariant || null,

    price: displayPrice,
    discountPrice: displayPrice,

    sku: selectedVariant?.sku || product?.sku || "",
  });

  // =====================================================
  // VALIDATE PURCHASE
  // =====================================================

  const validatePurchase = () => {
    if (typeof addTocart !== "function") {
      showReviewToast("Cart function পাওয়া যাচ্ছে না। Store ফাইল পরীক্ষা করুন.", 5000, "error");
      return false;
    }

    if (!product?._id) {
      showReviewToast("Product পাওয়া যাচ্ছে না.", 5000, "error");
      return false;
    }

    if (hasVariants && !selectedVariant) {
      showReviewToast("Please select a valid Color, RAM, Storage and Variant combination.", 5000, "warning");
      return false;
    }

    if (currentStock <= 0) {
      showReviewToast("This product is out of stock.", 5000, "error");
      return false;
    }

    if (quantity < 1 || quantity > currentStock) {
      showReviewToast("Selected quantity exceeds available stock.", 5000, "warning");
      return false;
    }

    return true;
  };

  // =====================================================
  // ADD TO CART
  // =====================================================

  const handleAddToCart = () => {
    if (!validatePurchase()) return;

    addTocart(createCartProduct());

    showReviewToast("Product successfully added to cart!", 5000, "success");
  };

  // =====================================================
  // BUY NOW
  // =====================================================

  const handleBuyNow = () => {
    if (!validatePurchase()) return;

    addTocart(createCartProduct());

    router.push("/Cart/checkout");
  };

  // =====================================================
  // WHATSAPP
  // =====================================================

  const whatsappMessage = encodeURIComponent(
    `Hello, I want to know about ${product?.name || "this product"}`
  );

  const whatsappUrl = `https://wa.me/?text=${whatsappMessage}`;

  // =====================================================
  // RECENTLY VIEWED
  // =====================================================

  useEffect(() => {
    if (!product?._id || typeof window === "undefined") return;

    try {
      const now = Date.now();
      const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

      const saved = JSON.parse(
        localStorage.getItem("recentlyViewed") || "[]"
      );

      const savedProducts = Array.isArray(saved) ? saved : [];

      const validProducts = savedProducts
        .map((item) =>
          item?.viewedAt ? item : { ...item, viewedAt: now }
        )
        .filter((item) => {
          const viewedAt = Number(item?.viewedAt || 0);
          return viewedAt > 0 && now - viewedAt < THIRTY_DAYS;
        });

      const newProduct = {
        _id: product._id,
        name: product.name,
        slug: product.slug || product._id,
        brand: getBrandInfo(product).name,
        brandSlug: getBrandInfo(product).slug,
        price: Number(product.price || 0),
        discountPrice:
          product.discountPrice != null
            ? Number(product.discountPrice)
            : null,
        images:
          Array.isArray(product.images) && product.images.length
            ? product.images
            : product.image
              ? [product.image]
              : [],
        viewedAt: now,
      };

      const filtered = validProducts.filter(
        (item) => item?._id !== product._id
      );

      const updated = [newProduct, ...filtered].slice(0, 10);

      localStorage.setItem("recentlyViewed", JSON.stringify(updated));

      window.dispatchEvent(new Event("recentlyViewedUpdated"));
    } catch (error) {
      console.error("Recently viewed save error:", error);
    }
  }, [product]);

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div
        className={`${inter.className} flex min-h-screen items-center justify-center bg-[#fffdf9]`}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-[3px] border-orange-500 border-t-transparent" />
          <p className="text-sm tracking-wide text-gray-500">
            Loading product...
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // NOT FOUND
  // =====================================================

  if (!product) {
    return (
      <div
        className={`${inter.className} flex min-h-screen flex-col items-center justify-center bg-[#fffdf9] px-4`}
      >
        <h1 className="text-2xl font-semibold text-gray-900">
          Product Not Found
        </h1>

        <p className="mt-2 text-center text-[15px] text-gray-500">
          The product you are looking for does not exist or has been removed.
        </p>

        <Link
          href="/"
          className="mt-8 rounded-full bg-orange-500 px-8 py-3 text-sm font-medium text-white transition hover:bg-orange-600"
        >
          Go Home
        </Link>
      </div>
    );
  }

  // =====================================================
  // MAIN DATA
  // =====================================================

  const mainImage =
    selectedColorImage || images[selectedImage] || images[0] || "";

  const specGroups = normalizeSpecGroups(product);
  const descriptionSections = normalizeDescriptionSections(product);

  const breadcrumbs = buildBreadcrumbs(product, from);

  const { name: brandName, slug: brandSlug } = getBrandInfo(product);

  const purchaseDisabled =
    currentStock <= 0 || (hasVariants && !selectedVariant);

  // =====================================================
  // MAIN UI
  // =====================================================

  return (
    <main
      className={`${inter.className} min-h-screen bg-[#fffdf9] pb-36 text-gray-900`}
    >
      <Breadcrumb items={breadcrumbs} />

      <section className="mx-auto max-w-[1280px] px-4 pb-10 pt-6 sm:px-6">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[480px_1fr] lg:gap-8 xl:grid-cols-[520px_1fr] xl:gap-10">

          {/* IMAGE GALLERY */}

          <div className="min-w-0 space-y-4">
            <div className="group relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-gray-100 bg-white">
              {mainImage ? (
                <img
                  src={mainImage}
                  alt={
                    selectedColor
                      ? `${product.name} - ${selectedColor}`
                      : product.name
                  }
                  className="h-full w-full object-contain p-5 transition-transform duration-500 group-hover:scale-[1.02] sm:p-8"
                />
              ) : (
                <div className="text-sm text-gray-400">
                  No Image Available
                </div>
              )}

              {isOutOfStock && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-[2px]">
                  <span className="rounded-full border border-rose-200 bg-rose-50 px-5 py-2 text-sm font-medium text-rose-600">
                    Out of Stock
                  </span>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="scrollbar-hide flex gap-2.5 overflow-x-auto pb-1 sm:gap-3">
                {images.map((image, index) => {
                  const isActive =
                    !selectedColorImage && selectedImage === index;

                  return (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => {
                        setSelectedImage(index);
                        setSelectedColorImage("");

                        const mappedColor = getColorNameForImage(
                          product,
                          image
                        );

                        if (mappedColor) {
                          setSelectedColor(mappedColor);
                        }
                      }}
                      className={`relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-xl border-2 bg-white transition sm:h-[80px] sm:w-[80px] ${
                        isActive
                          ? "border-orange-500 ring-2 ring-orange-200"
                          : "border-gray-200 hover:border-gray-400"
                      }`}
                    >
                      <img
                        src={image}
                        alt={`${product.name} ${index + 1}`}
                        className="h-full w-full object-contain p-2"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* PRODUCT INFORMATION */}

          <div className="flex min-w-0 flex-col">

            {/* TITLE + BRAND + COMPARE */}

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-[24px] font-semibold leading-tight tracking-tight text-gray-900 sm:text-[28px] lg:text-[30px]">
                  {product.name}
                </h1>

                {brandName && (
                  <p className="mt-1.5 text-sm text-gray-500">
                    By:{" "}
                    {brandSlug ? (
                      <Link
                        href={`/brands/${brandSlug}`}
                        className="font-semibold text-[#a77916] transition hover:text-orange-700 hover:underline"
                      >
                        {brandName}
                      </Link>
                    ) : (
                      <span className="font-semibold text-[#a77916]">
                        {brandName}
                      </span>
                    )}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  addToCompare(product);
                  router.push("/Compair");
                }}
                aria-label="Compare product"
                className="flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 transition hover:border-orange-300 hover:text-orange-600"
              >
                <ArrowLeftRight size={15} />
                <span className="hidden sm:inline">Compare</span>
              </button>
            </div>

            {/* PRICE CARD */}

            <div className="mt-5 rounded-2xl border border-[#e8e2d8] bg-[#fffefa] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="text-[25px] font-bold text-[#ad7b0b] sm:text-[28px]">
                    {displayPrice > 0
                      ? `৳${displayPrice.toLocaleString()}`
                      : "TBA"}
                  </span>

                  {originalPrice && (
                    <span className="text-base text-gray-400 line-through">
                      ৳{originalPrice.toLocaleString()}
                    </span>
                  )}
                </div>

                <div
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    !variantFound || isOutOfStock
                      ? "bg-rose-50 text-rose-600"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {!variantFound
                    ? "Variant Not Available"
                    : isOutOfStock
                      ? "Out of Stock"
                      : `In Stock (${currentStock})`}
                </div>
              </div>

              <p className="mt-2 text-xs text-gray-500">
                Product Code:{" "}
                <span className="font-semibold text-gray-700">
                  {selectedVariant?.sku || product.sku || "N/A"}
                </span>
              </p>

              {Array.isArray(product.keyFeatures) &&
                product.keyFeatures.filter(
                  (feature) =>
                    typeof feature === "string" && feature.trim()
                ).length > 0 && (
                  <div className="mt-5 border-t border-gray-100 pt-4">
                    <h3 className="mb-3 text-sm font-semibold text-gray-900">
                      Key Features
                    </h3>

                    <ul className="space-y-2">
                      {product.keyFeatures
                        .filter(
                          (feature) =>
                            typeof feature === "string" && feature.trim()
                        )
                        .map((feature, index) => (
                          <li
                            key={`${feature}-${index}`}
                            className="flex items-start gap-2 text-[13px] leading-5 text-gray-600"
                          >
                            <Check
                              size={15}
                              className="mt-0.5 shrink-0 text-emerald-600"
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
            </div>

            {/* COLOR SELECTION */}

            {colors.length > 0 && (
              <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                <h3 className="mb-3 text-[13px] font-medium text-gray-600">
                  Color:
                  {selectedColor && (
                    <span className="ml-1 font-semibold text-gray-900">
                      {selectedColor}
                    </span>
                  )}
                </h3>

                <div className="flex flex-wrap gap-2.5">
                  {colors.map((color, index) => {
                    const available = isColorAvailable(color.name);
                    const isSelected = selectedColor === color.name;

                    return (
                      <button
                        key={`${color.name}-${index}`}
                        type="button"
                        disabled={!available}
                        onClick={() => handleColorSelect(color)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[13px] transition ${
                          isSelected
                            ? "border-orange-500 bg-orange-50 text-orange-700 ring-1 ring-orange-200"
                            : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                        } ${
                          !available
                            ? "cursor-not-allowed opacity-40"
                            : ""
                        }`}
                      >
                        <span
                          className="h-5 w-5 rounded-full border border-gray-300"
                          style={{ backgroundColor: color.code }}
                        />
                        {color.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* RAM AND STORAGE */}

            {(ramOptions.length > 0 || storageOptions.length > 0) && (
              <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                {storageOptions.length > 0 && (
                  <div>
                    <h3 className="mb-3 text-[13px] font-medium text-gray-600">
                      Storage
                    </h3>

                    <div className="flex flex-wrap gap-2">
                      {storageOptions.map((storage, index) => {
                        const available = isStorageAvailable(storage);
                        const isSelected = selectedStorage === storage;

                        return (
                          <button
                            key={`${storage}-${index}`}
                            type="button"
                            disabled={!available}
                            onClick={() => setSelectedStorage(storage)}
                            className={`rounded-xl border px-4 py-2 text-[13px] font-medium transition ${
                              isSelected
                                ? "border-orange-500 bg-[#f5dfc1] text-gray-900"
                                : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                            } ${
                              !available
                                ? "cursor-not-allowed opacity-40"
                                : ""
                            }`}
                          >
                            {storage}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {ramOptions.length > 0 && (
                  <div
                    className={
                      storageOptions.length
                        ? "mt-5 border-t border-gray-100 pt-5"
                        : ""
                    }
                  >
                    <h3 className="mb-3 text-[13px] font-medium text-gray-600">
                      RAM
                    </h3>

                    <div className="flex flex-wrap gap-2">
                      {ramOptions.map((ram, index) => {
                        const available = isRamAvailable(ram);
                        const isSelected = selectedRam === ram;

                        return (
                          <button
                            key={`${ram}-${index}`}
                            type="button"
                            disabled={!available}
                            onClick={() => setSelectedRam(ram)}
                            className={`rounded-xl border px-4 py-2 text-[13px] font-medium transition ${
                              isSelected
                                ? "border-orange-500 bg-[#f5dfc1] text-gray-900"
                                : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                            } ${
                              !available
                                ? "cursor-not-allowed opacity-40"
                                : ""
                            }`}
                          >
                            {ram}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* REGION / VARIANT */}

                {variantNameOptions.length > 0 && (
                  <div className="mt-5 border-t border-gray-100 pt-5">
                    <h3 className="mb-3 text-[13px] font-medium text-gray-600">
                      Region / Variant:
                      {selectedVariantName && (
                        <span className="ml-1 font-semibold text-gray-900">
                          {selectedVariantName}
                        </span>
                      )}
                    </h3>

                    <div className="flex flex-wrap gap-2">
                      {variantNameOptions.map((name, index) => {
                        const available = isVariantNameAvailable(name);
                        const isSelected = selectedVariantName === name;

                        return (
                          <button
                            key={`${name}-${index}`}
                            type="button"
                            disabled={!available}
                            onClick={() => setSelectedVariantName(name)}
                            className={`rounded-xl border px-4 py-2 text-[13px] font-medium transition ${
                              isSelected
                                ? "border-orange-500 bg-[#f5dfc1] text-gray-900"
                                : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                            } ${
                              !available
                                ? "cursor-not-allowed opacity-40"
                                : ""
                            }`}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* INVALID VARIANT */}

            {hasVariants && !selectedVariant && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-600">
                This Color, RAM, Storage and Variant combination is not
                available.
              </div>
            )}

            {/* EMI + WHATSAPP */}

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-orange-100 bg-[#fff8f0] text-[13px] text-gray-800 transition hover:bg-orange-50"
              >
                <Percent size={16} className="text-orange-500" />
                EMI Available (above ৳5,000)
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-[13px] font-medium text-gray-800 transition hover:bg-emerald-100"
              >
                <MessageCircle size={17} className="text-emerald-600" />
                Chat on WhatsApp
              </a>
            </div>

            {/* DELIVERY INFORMATION */}

            <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <Truck size={20} className="shrink-0 text-gray-500" />

                <div>
                  <p className="text-[13px] font-semibold text-gray-900">
                    Delivery Information
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Delivery Time: 3–5 Days
                  </p>
                </div>
              </div>
            </div>

            {/* TRUST BADGES */}

            <div className="mt-5 flex flex-wrap items-center gap-5 text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={16} className="text-emerald-600" />
                100% Authentic
              </div>

              <div className="flex items-center gap-1.5">
                <Truck size={16} className="text-blue-600" />
                Fast Delivery
              </div>
            </div>
          </div>
        </div>

        {/* SPECIFICATION / DESCRIPTION / RECENTLY VIEWED */}

        <section className="mt-14 sm:mt-20">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_320px] lg:gap-10">

            {/* LEFT CONTENT */}

            <div className="min-w-0">
              <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3">
                {[
                  {
                    id: "specification",
                    label: "Specification",
                  },
                  {
                    id: "description",
                    label: "Description",
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-xl px-5 py-2.5 text-[13px] font-semibold transition ${
                      activeTab === tab.id
                        ? "bg-[#f5dfc1] text-gray-900"
                        : "bg-white text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* SPECIFICATION */}

              {activeTab === "specification" && (
                <div className="space-y-4">
                  {specGroups.length ? (
                    specGroups.map((group) => (
                      <SpecificationGroup
                        key={group.id}
                        group={group}
                      />
                    ))
                  ) : (
                    <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
                      No specification available.
                    </div>
                  )}
                </div>
              )}

              {/* DESCRIPTION */}

              {activeTab === "description" &&
                (descriptionSections.length > 0 ? (
                  <ProductDescriptionSections
                    sections={descriptionSections}
                  />
                ) : (
                  <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
                    No description available for this product.
                  </div>
                ))}
            </div>

            {/* RECENTLY VIEWED */}

            <aside className="lg:sticky lg:top-24">
              <div className="mb-4">
                <h2 className="text-xl font-semibold text-gray-900 sm:text-2xl">
                  Recently Viewed
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Products you viewed recently
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                <RecentlyViewed />
              </div>
            </aside>
          </div>
        </section>

        {/* PRODUCT REVIEWS */}

        <div className="mt-12">
          <ProductReviews product={product} />
        </div>
      </section>

      {/* FIXED BOTTOM PURCHASE BAR */}

      <div className="fixed bottom-0 left-0 right-0 z-[100] border-t border-gray-200 bg-white/95 shadow-[0_-5px_25px_rgba(0,0,0,0.08)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1280px] items-center gap-2 px-3 py-3 sm:gap-3 sm:px-6 lg:py-3.5">

          {/* STORE PICKUP */}

          <div className="hidden min-w-0 flex-1 items-center gap-3 border-r border-gray-200 pr-4 lg:flex">
            <Store size={20} className="shrink-0 text-gray-800" />

            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-gray-900">
                Store Pickup
              </p>

              <p className="mt-0.5 text-[11px] text-gray-500">
                View store availability
              </p>
            </div>
          </div>

          {/* HOME DELIVERY */}

          <div className="hidden min-w-0 flex-1 items-center gap-3 border-r border-gray-200 px-4 lg:flex">
            <Truck size={21} className="shrink-0 text-gray-800" />

            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-gray-900">
                Home Delivery
              </p>

              <p className="mt-0.5 text-[11px] text-orange-600">
                Express Delivery in 4 hrs – Dhaka
              </p>

              <p className="text-[11px] text-gray-500">
                Standard Delivery: Get in 1–3 days
              </p>
            </div>
          </div>

          {/* PRICE */}

          <div className="min-w-0 flex-1 pl-1 lg:pl-5">
            <p className="whitespace-nowrap text-base font-bold text-gray-900 sm:text-xl">
              {displayPrice > 0
                ? `${displayPrice.toLocaleString()} BDT`
                : "TBA"}
            </p>

            {originalPrice && (
              <p className="text-[10px] text-gray-400 line-through sm:text-xs">
                {originalPrice.toLocaleString()} BDT
              </p>
            )}

            <p className="hidden text-[10px] text-gray-500 sm:block">
              {selectedVariant?.sku || product.sku || "Product"}
            </p>
          </div>

          {/* QUANTITY */}

          <div className="flex shrink-0 items-center gap-0.5 rounded-xl border border-gray-200 bg-white p-1 sm:gap-1">
            <button
              type="button"
              onClick={decreaseQuantity}
              disabled={currentStock <= 0 || quantity <= 1}
              aria-label="Decrease quantity"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
            >
              <Minus size={16} />
            </button>

            <span className="min-w-[20px] text-center text-sm font-semibold text-gray-900 sm:min-w-[25px]">
              {quantity}
            </span>

            <button
              type="button"
              onClick={increaseQuantity}
              disabled={currentStock <= 0 || quantity >= currentStock}
              aria-label="Increase quantity"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
            >
              <Plus size={16} />
            </button>
          </div>

          {/* ADD TO CART - DESKTOP */}

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={purchaseDisabled}
            className={`hidden h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-[13px] font-semibold transition sm:flex ${
              purchaseDisabled
                ? "cursor-not-allowed bg-gray-200 text-gray-500"
                : "border border-orange-300 bg-[#f5dfc1] text-gray-900 hover:bg-[#edcfaa]"
            }`}
          >
            <ShoppingBag size={16} />
            Add to Cart
          </button>

          {/* BUY NOW */}

          <button
            type="button"
            onClick={handleBuyNow}
            disabled={purchaseDisabled}
            className={`h-10 shrink-0 rounded-full px-3 text-[11px] font-semibold transition sm:h-11 sm:px-6 sm:text-[13px] ${
              purchaseDisabled
                ? "cursor-not-allowed bg-gray-300 text-gray-500"
                : "bg-[#171717] text-white hover:bg-black"
            }`}
          >
            {isOutOfStock
              ? "Out of Stock"
              : hasVariants && !selectedVariant
                ? "Select Variant"
                : product?.isPreOrder
                  ? "Pre-order"
                  : "Buy Now"}
          </button>
        </div>

        {/* MOBILE ADD TO CART */}

        <div className="border-t border-gray-100 px-3 py-2 sm:hidden">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={purchaseDisabled}
            className={`h-10 w-full rounded-full text-sm font-semibold transition ${
              purchaseDisabled
                ? "cursor-not-allowed bg-gray-200 text-gray-500"
                : "border border-orange-400 bg-[#f5dfc1] text-gray-900 active:scale-[0.98]"
            }`}
          >
            {isOutOfStock
              ? "Out of Stock"
              : hasVariants && !selectedVariant
                ? "Select Variant"
                : "Add to Cart"}
          </button>
        </div>
      </div>
    </main>
  );
}

// =====================================================
// PRODUCT DESCRIPTION SECTIONS
// =====================================================

function ProductDescriptionSections({ sections }) {
  if (!Array.isArray(sections) || sections.length === 0) {
    return null;
  }

  const validSections = sections.filter(
    (section) =>
      section &&
      (section.title?.trim() ||
        section.description?.trim() ||
        section.image?.trim())
  );

  if (!validSections.length) return null;

  return (
    <section>
      <div className="space-y-6">
        {validSections.map((section, index) => {
          const safeDescription = DOMPurify.sanitize(
            section.description || "",
            {
              ADD_ATTR: ["target"],
            }
          );

          return (
            <article
              key={section._id || `${section.title}-${index}`}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
            >
              {section.title && (
                <h3 className="border-b border-gray-100 px-5 py-4 text-lg font-semibold text-gray-900 sm:px-7">
                  {section.title}
                </h3>
              )}

              <div
                className={`grid grid-cols-1 ${
                  section.image ? "md:grid-cols-2" : "grid-cols-1"
                } gap-5 p-5 sm:p-7`}
              >
                {section.image && (
                  <div className="flex items-center justify-center">
                    <img
                      src={section.image}
                      alt={section.title || "Product description"}
                      loading="lazy"
                      className="h-auto max-h-[420px] w-full rounded-xl object-contain"
                    />
                  </div>
                )}

                {section.description && (
                  <div
                    className="product-description-content min-w-0 text-sm leading-7 text-gray-700"
                    dangerouslySetInnerHTML={{
                      __html: safeDescription,
                    }}
                  />
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

// =====================================================
// SPECIFICATION GROUP
// =====================================================

function SpecificationGroup({ group }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="border-b border-gray-200 bg-gray-50 px-5 py-3.5 text-sm font-semibold text-gray-900">
        {group.category}
      </div>

      <div className="space-y-1.5 bg-gray-50/50 p-2.5">
        {group.items.map((item) => (
          <SpecificationRow
            key={item.id}
            label={item.key}
            value={item.value}
          />
        ))}
      </div>
    </div>
  );
}

// =====================================================
// SPECIFICATION ROW
// =====================================================

function SpecificationRow({ label, value }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-4 rounded-xl bg-white px-4 py-3.5 sm:grid-cols-[190px_1fr]">
      <div className="break-words text-[13px] font-medium text-gray-500">
        {label}
      </div>

      <div className="break-words text-[13px] font-medium text-gray-900">
        {value}
      </div>
    </div>
  );
}