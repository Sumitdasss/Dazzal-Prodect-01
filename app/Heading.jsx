/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Urbanist } from "next/font/google";
import { useTheme } from "next-themes";

import {
  LuChevronDown,
  LuChevronRight,
  LuLogOut,
  LuMapPin,
  LuMenu,
  LuMoon,
  LuPhone,
  LuSearch,
  LuShoppingBasket,
  LuSun,
  LuUserRound,
  LuX,
} from "react-icons/lu";

import useStore from "../Data/store";

const urbanist = Urbanist({ subsets: ["latin"] });

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const API_ORIGIN = API_URL.replace(/\/api\/?$/, "").replace(/\/+$/, "");

const TREE_CACHE_DURATION = 5 * 60 * 1000;

// Search: wait this long after the last keystroke before calling the API
const SEARCH_DEBOUNCE_MS = 400;
const SEARCH_LIMIT = 24;

const NAV_LINKS = [
  { label: "Brand", href: "/brands" },
  { label: "Online Exclusive", href: "#online-exclusive" },
  { label: "Offer", href: "#offer", active: true },
  { label: "Pre-Order", href: "#pre-order" },
];

/* =========================================
   CATEGORY HELPERS
========================================= */

const getId = (item) =>
  String(item?._id || item?.id || "");

const getSubCategories = (item) =>
  Array.isArray(item?.subCategories) ? item.subCategories : [];

const getChildCategories = (item) =>
  Array.isArray(item?.childCategories) ? item.childCategories : [];

const getSubChildCategories = (item) =>
  Array.isArray(item?.subChildCategories)
    ? item.subChildCategories
    : [];

const getCategoryImage = (category) => {
  if (typeof category?.image === "string") {
    return category.image;
  }

  return (
    category?.image?.url ||
    category?.categoryImage?.url ||
    category?.thumbnail?.url ||
    ""
  );
};

const normalize = (str) =>
  String(str || "").toLowerCase().replace(/\s+/g, "");

const getCategoryTree = (data) => {
  if (Array.isArray(data?.categories)) return data.categories;
  if (Array.isArray(data?.data?.categories)) return data.data.categories;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data)) return data;
  return [];
};

const shopUrl = ({
  category,
  sub,
  child,
  subchild,
  brand,
} = {}) => {
  const segments = [
    category,
    sub,
    child,
    subchild,
    brand,
  ].filter(Boolean);

  return segments.length
    ? `/categories/${segments.map(encodeURIComponent).join("/")}`
    : "/categories";
};

const brandUrl = (brand, mainCategory) => {
  if (!brand?.slug || !mainCategory?.slug) return "/";

  return `/brands/${mainCategory.slug}/${brand.slug}`;
};

/* =========================================
   CATEGORY CACHE
========================================= */

let treeCache = null;
let treeCacheTime = 0;

// Returns the category tree (cached for 5 minutes)
const fetchCategoryTree = async (signal) => {
  if (
    Array.isArray(treeCache) &&
    Date.now() - treeCacheTime < TREE_CACHE_DURATION
  ) {
    return treeCache;
  }

  const baseURL = API_URL.replace(/\/+$/, "");

  const response = await fetch(`${baseURL}/category/tree`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Category request failed: ${response.status}`);
  }

  const data = await response.json();

  if (!data?.success) {
    throw new Error(data?.message || "Category loading failed");
  }

  const categories = getCategoryTree(data);

  treeCache = categories;
  treeCacheTime = Date.now();

  return categories;
};

/* =========================================
   SEARCH HELPERS
========================================= */

const resolveImage = (image) => {
  const url =
    typeof image === "string"
      ? image
      : image?.url || image?.secure_url || image?.src || "";

  if (!url) return "/images/placeholder.png";
  if (/^https?:\/\//i.test(url)) return url;

  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
};

// Backend product -> shape used by the search dropdown
const normalizeSearchProduct = (product, categoryNames) => {
  const price = Number(product?.price) || 0;
  const discountPrice = Number(product?.discountPrice);
  const sell =
    discountPrice > 0 && discountPrice < price ? discountPrice : price;

  const categoryId = String(
    product?.category?._id || product?.category || ""
  );

  const categoryName =
    product?.categoryName ||
    categoryNames.get(categoryId) ||
    "Other";

  return {
    id: String(product?._id || ""),
    slug: product?.slug || "",
    name: product?.name || "",
    brand: product?.brand || "",
    category: categoryName,
    price: sell,
    oldPrice: sell < price ? price : 0,
    img: resolveImage(
      Array.isArray(product?.images) ? product.images[0] : product?.image
    ),
  };
};

/* =========================================
   MOBILE CATEGORY ITEM
   SUB -> CHILD -> SUBCHILD
========================================= */

function MobileCategoryItem({
  item,
  level = 1,
  path = {},
  onNavigate,
}) {
  const [open, setOpen] = useState(false);

  const children =
    level === 1
      ? getChildCategories(item)
      : level === 2
        ? getSubChildCategories(item)
        : [];

  const href = shopUrl(path);

  const textClass =
    level === 1
      ? "font-semibold text-gray-800"
      : level === 2
        ? "font-medium text-gray-700"
        : "font-normal text-gray-600";

  return (
    <div className="border-b border-gray-100 last:border-0">
      <div className="flex items-center gap-2">
        <Link
          href={href}
          onClick={onNavigate}
          className={`min-w-0 flex-1 py-3 pl-3 text-sm ${textClass}`}
        >
          {item.name}
        </Link>

        {children.length > 0 && (
          <button
            type="button"
            aria-label={`Toggle ${item.name}`}
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-gray-100"
          >
            <LuChevronDown
              size={17}
              className={`transition-transform ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>
        )}
      </div>

      {open && children.length > 0 && (
        <div className="mb-2 ml-3 border-l-2 border-[#d4aa7a] pl-2">
          {children.map((child) => {
            const nextPath = {
              ...path,
              ...(level === 1 && { child: child.slug }),
              ...(level === 2 && { subchild: child.slug }),
            };

            return (
              <MobileCategoryItem
                key={getId(child) || child.slug}
                item={child}
                level={level + 1}
                path={nextPath}
                onNavigate={onNavigate}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================
   DESKTOP NAV DROPDOWN ITEM
========================================= */

function DesktopDropdownItem({
  item,
  level = 1,
  path = {},
  onNavigate,
}) {
  const [open, setOpen] = useState(false);

  const children =
    level === 1
      ? getChildCategories(item)
      : level === 2
        ? getSubChildCategories(item)
        : [];

  return (
    <div className="border-b border-gray-100 last:border-0">
      <div className="flex items-center gap-2">
        <Link
          href={shopUrl(path)}
          onClick={onNavigate}
          className={`min-w-0 flex-1 py-2.5 text-sm transition hover:text-[#b07d3c] ${
            level === 1
              ? "font-semibold text-gray-800"
              : level === 2
                ? "font-medium text-gray-700"
                : "text-gray-500"
          }`}
        >
          {item.name}
        </Link>

        {children.length > 0 && (
          <button
            type="button"
            aria-label={`Toggle ${item.name}`}
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md hover:bg-gray-100"
          >
            <LuChevronDown
              size={15}
              className={`transition-transform ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>
        )}
      </div>

      {open && children.length > 0 && (
        <div className="mb-2 ml-3 border-l border-[#d4aa7a] pl-3">
          {children.map((child) => (
            <DesktopDropdownItem
              key={getId(child) || child.slug}
              item={child}
              level={level + 1}
              path={{
                ...path,
                ...(level === 1 && { child: child.slug }),
                ...(level === 2 && { subchild: child.slug }),
              }}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================
   MAIN HEADER
========================================= */

const Heading = () => {
  const router = useRouter();
  const pathname = usePathname();
  const cart = useStore((state) => state.cart);


  const { resolvedTheme, setTheme } = useTheme();

  const [mounted, setMounted] = useState(false);

  // Server-এ cart খালি থাকে, তাই mount হওয়ার পরে count দেখানো হয় (hydration error এড়াতে)
  const totalItems = mounted ? cart?.length || 0 : 0;
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [tree, setTree] = useState(treeCache || []);
  const [treeLoading, setTreeLoading] = useState(!treeCache);
  const [treeError, setTreeError] = useState(false);

  const [activeId, setActiveId] = useState(null);
  const [openNavId, setOpenNavId] = useState(null);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);

  // NEW: Mobile Main Category dropdown state
  const [openMobileCategory, setOpenMobileCategory] = useState(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");

  const [searchProducts, setSearchProducts] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [searchMeta, setSearchMeta] = useState({
    matchedCategories: [],
    didYouMean: null,
    total: 0,
  });

  /* =========================================
     MOUNT + OUTSIDE CLICK
  ========================================= */

  useEffect(() => {
    setMounted(true);

    const handleClickOutside = (e) => {
      if (!e.target.closest("[data-explore]")) {
        setExploreOpen(false);
      }

      if (!e.target.closest("[data-search]")) {
        setIsFocused(false);
      }

      if (!e.target.closest("[data-account]")) {
        setAccountOpen(false);
      }

      if (!e.target.closest("[data-category-nav]")) {
        setOpenNavId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  /* =========================================
     CLOSE MENUS ON ROUTE CHANGE
  ========================================= */

  useEffect(() => {
    setMobileOpen(false);
    setExploreOpen(false);
    setOpenNavId(null);
    setIsFocused(false);
    setAccountOpen(false);
    setLogoutError("");
  }, [pathname]);

  // Mobile drawer খোলা থাকলে পেছনের page scroll বন্ধ
  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  /* =========================================
     FETCH LOGGED-IN USER
     Session cookie is sent with credentials
  ========================================= */

  useEffect(() => {
    const controller = new AbortController();

    const fetchCurrentUser = async () => {
      setAuthLoading(true);

      try {
        const response = await fetch(
          `${API_URL.replace(/\/+$/, "")}/auth/me`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (response.status === 401 || response.status === 403) {
          setCurrentUser(null);
          return;
        }

        const data = await response.json();

        if (!response.ok || data?.success === false) {
          setCurrentUser(null);
          return;
        }

        // Supports { user }, { data: { user } }, and { data: user }.
        // user: null আসলে সেটাকে logged out ধরা হয়
        let loggedInUser = data?.data;

        if (data?.user !== undefined) {
          loggedInUser = data.user;
        } else if (data?.data?.user !== undefined) {
          loggedInUser = data.data.user;
        }

        setCurrentUser(loggedInUser || null);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Current user fetch error:", error);
          setCurrentUser(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setAuthLoading(false);
        }
      }
    };

    fetchCurrentUser();

    return () => controller.abort();
  }, [pathname]);

  /* =========================================
     LOGOUT  (POST /auth/logout)
  ========================================= */

  const handleLogout = async () => {
    if (logoutLoading) return;

    setLogoutLoading(true);
    setLogoutError("");

    try {
      const response = await fetch(
        `${API_URL.replace(/\/+$/, "")}/auth/logout`,
        {
          method: "POST",
          credentials: "include",
          headers: { Accept: "application/json" },
        }
      );

      // 401 মানে session আগেই শেষ, তাই এটাকেও logout ধরা হয়
      if (!response.ok && response.status !== 401) {
        throw new Error(`Logout failed: ${response.status}`);
      }

      setCurrentUser(null);
      setAccountOpen(false);
      setMobileOpen(false);
      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      setLogoutError("Logout failed. Please try again.");
    } finally {
      setLogoutLoading(false);
    }
  };

  /* =========================================
     FETCH CATEGORY TREE
  ========================================= */

  useEffect(() => {
    const controller = new AbortController();

    const loadTree = async () => {
      try {
        setTreeLoading(!treeCache);
        setTreeError(false);

        const categories = await fetchCategoryTree(controller.signal);

        setTree(categories);
        setActiveId(categories.length ? getId(categories[0]) : null);
      } catch (error) {
        if (error.name === "AbortError") return;

        console.error("Category tree error:", error);
        setTreeError(true);
      } finally {
        if (!controller.signal.aborted) {
          setTreeLoading(false);
        }
      }
    };

    loadTree();

    return () => controller.abort();
  }, []);

  /* =========================================
     SEARCH DEBOUNCE
  ========================================= */

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [search]);

  /* =========================================
     SEARCH API (runs after debounce)
  ========================================= */

  useEffect(() => {
    const query = debouncedSearch.trim();

    if (!query) {
      setSearchProducts([]);
      setSearchMeta({ matchedCategories: [], didYouMean: null, total: 0 });
      setSearchLoading(false);
      setSearchError(false);
      return;
    }

    const controller = new AbortController();

    const runSearch = async () => {
      setSearchLoading(true);
      setSearchError(false);

      try {
        const baseURL = API_URL.replace(/\/+$/, "");
        const url = `${baseURL}/products/search/smart?search=${encodeURIComponent(
          query
        )}&limit=${SEARCH_LIMIT}`;

        // Products and category names are requested at the same time
        const [searchData, categories] = await Promise.all([
          fetch(url, {
            method: "GET",
            headers: { Accept: "application/json" },
            signal: controller.signal,
          }).then((response) => {
            if (!response.ok) {
              throw new Error(`Search request failed: ${response.status}`);
            }
            return response.json();
          }),

          // The category list is only used to label results,
          // so a failure here must not break the search
          fetchCategoryTree(controller.signal).catch((error) => {
            if (error.name === "AbortError") throw error;
            return treeCache || [];
          }),
        ]);

        if (searchData?.success === false) {
          throw new Error(searchData?.message || "Search failed");
        }

        const categoryNames = new Map(
          categories.map((category) => [getId(category), category.name])
        );

        const list = Array.isArray(searchData?.products)
          ? searchData.products
          : [];

        setSearchProducts(
          list.map((product) =>
            normalizeSearchProduct(product, categoryNames)
          )
        );

        setSearchMeta({
          matchedCategories: Array.isArray(searchData?.matchedCategories)
            ? searchData.matchedCategories
            : [],
          didYouMean: searchData?.didYouMean || null,
          total: Number(searchData?.total) || list.length,
        });
      } catch (error) {
        if (error.name === "AbortError") return;

        console.error("Search error:", error);
        setSearchProducts([]);
        setSearchMeta({ matchedCategories: [], didYouMean: null, total: 0 });
        setSearchError(true);
      } finally {
        if (!controller.signal.aborted) {
          setSearchLoading(false);
        }
      }
    };

    runSearch();

    // A new keystroke cancels the request that is still running
    return () => controller.abort();
  }, [debouncedSearch]);

  /* =========================================
     CATEGORY DATA
  ========================================= */

  const navItems = tree;

  const activeCategory =
    tree.find((category) => getId(category) === String(activeId)) ||
    tree[0] ||
    null;

  /* =========================================
     SEARCH RESULTS
  ========================================= */

  const searchResults = searchProducts;

  const resultCategories = [
    ...new Set(
      searchResults.map((product) => product.category).filter(Boolean)
    ),
  ];

  const displayedProducts = resultCategories.includes(selectedCategory)
    ? searchResults.filter(
        (product) => product.category === selectedCategory
      )
    : searchResults;

  // True while the user is still typing or the request is running
  const isSearching =
    searchLoading || search.trim() !== debouncedSearch.trim();

  /* =========================================
     PRODUCT LINK + SEARCH SUBMIT
  ========================================= */

  const getProductHref = (product) => {
    const slug = product.slug || product.id;

    const baseHref = `/products/${encodeURIComponent(slug)}`;

    // search পেজে থাকলে query সহ পাথ পাঠানো হয়
    const validFromPath =
      pathname === "/search"
        ? `${pathname}${window.location.search}`
        : /^\/(brands|categories)(\/[A-Za-z0-9_-]+)*\/?$/.test(pathname)
          ? pathname
          : "";

    return validFromPath
      ? `${baseHref}?from=${encodeURIComponent(validFromPath)}`
      : baseHref;
  };

  const submitSearch = (e) => {
    e.preventDefault();

    const query = search.trim();

    if (!query) return;

    setIsFocused(false);
    // Enter-এর পর input থেকে focus সরানো (mobile keyboard বন্ধ হবে)
    e.currentTarget.querySelector("input")?.blur();
    router.push(`/search?search=${encodeURIComponent(query)}`);
  };

  const isDark = mounted && resolvedTheme === "dark";

  /* =========================================
     THEME BUTTON
  ========================================= */

  const themeButton = (className) => (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle theme"
      className={`grid place-items-center rounded-[10px] bg-[#6b5f50]/80 text-[#facc15] transition-colors hover:bg-[#7d6e5b] ${className}`}
    >
      {isDark ? <LuMoon size={18} /> : <LuSun size={18} />}
    </button>
  );

  /* =========================================
     SEARCH COMPONENT
  ========================================= */

  const renderSearch = () => (
    <div data-search className="relative w-full">
      <form onSubmit={submitSearch}>
        <LuSearch
          size={20}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
        />

        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSelectedCategory("");
          }}
          onFocus={() => setIsFocused(true)}
          placeholder="Search for the item"
          className="h-11 w-full rounded-[10px] bg-white pl-[45px] pr-4 text-base text-gray-800 outline-none placeholder:text-gray-400 xl:h-[54px]"
        />
      </form>

      {isFocused && (
        <div className="absolute right-0 top-full z-50 mt-2 w-full overflow-hidden rounded-2xl border border-gray-100 bg-white text-gray-800 shadow-2xl xl:w-[800px]">
          {!search.trim() ? (
            <>
              <h3 className="border-b border-gray-100 px-4 py-3 text-sm font-bold">
                Recommended For You
              </h3>

              <p className="grid min-h-[160px] place-items-center p-8 text-center text-gray-400">
                Your search history is empty!
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
                <span className="text-sm font-semibold">
                  {resultCategories.includes(selectedCategory)
                    ? selectedCategory
                    : "All Categories"}
                </span>

                <span className="text-xs text-gray-500">
                  {displayedProducts.length} items
                </span>
              </div>

              {(searchMeta.didYouMean ||
                searchMeta.matchedCategories.length > 0) && (
                <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 px-4 py-2 text-xs">
                  {searchMeta.didYouMean && (
                    <button
                      type="button"
                      onClick={() => setSearch(searchMeta.didYouMean)}
                      className="text-gray-500 hover:text-[#b07d3c]"
                    >
                      Did you mean{" "}
                      <span className="font-semibold text-[#b07d3c] underline">
                        {searchMeta.didYouMean}
                      </span>
                      ?
                    </button>
                  )}

                  {searchMeta.matchedCategories.map((category) => (
                    <Link
                      key={`${category.level}-${category.slug}`}
                      href={`/categories/${category.slug}`}
                      onClick={() => {
                        setSearch("");
                        setIsFocused(false);
                      }}
                      className="rounded-full border border-[#d4aa7a] px-2.5 py-1 font-medium text-[#8a5f26] transition hover:bg-[#f3e6d4]"
                    >
                      {category.name} ({category.count})
                    </Link>
                  ))}
                </div>
              )}

              <div className="flex h-[420px] flex-col md:flex-row">
                <div className="flex w-full shrink-0 overflow-x-auto border-b bg-gray-50/50 md:w-[200px] md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
                  {["", ...resultCategories].map((category) => (
                    <button
                      type="button"
                      key={category || "__all"}
                      onClick={() => setSelectedCategory(category)}
                      className={`shrink-0 whitespace-nowrap px-4 py-2.5 text-left text-sm ${
                        (resultCategories.includes(selectedCategory)
                          ? selectedCategory
                          : "") === category
                          ? "bg-[#BA8E55] font-medium text-white"
                          : "text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      {category || "All Products"}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto p-3">
                  {displayedProducts.length ? (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {displayedProducts.slice(0, 12).map((product) => (
                        <Link
                          key={product.id}
                          href={getProductHref(product)}
                          onClick={() => {
                            setSearch("");
                            setIsFocused(false);
                          }}
                          className="flex flex-col rounded-xl border border-gray-100 p-2 transition hover:shadow-md"
                        >
                          <img
                            src={product.img}
                            alt={product.name}
                            className="h-24 w-full object-contain"
                          />

                          <p className="mt-2 line-clamp-2 flex-1 text-xs text-gray-700">
                            {product.name}
                          </p>

                          <p className="mt-1 flex items-baseline gap-1.5 text-sm font-semibold text-[#BA8E55]">
                            ৳ {product.price.toLocaleString("en-IN")}
                            {product.oldPrice > 0 && (
                              <span className="text-[10px] font-normal text-gray-400 line-through">
                                ৳ {product.oldPrice.toLocaleString("en-IN")}
                              </span>
                            )}
                          </p>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p
                      className={`py-10 text-center text-sm ${
                        searchError && !isSearching
                          ? "text-red-500"
                          : "text-gray-400"
                      }`}
                    >
                      {isSearching
                        ? "Searching..."
                        : searchError
                          ? "Search failed. Please try again."
                          : "No products found."}
                    </p>
                  )}

                  {displayedProducts.length > 0 && (
                    <Link
                      href={`/search?search=${encodeURIComponent(search.trim())}`}
                      onClick={() => setIsFocused(false)}
                      className="mt-3 block rounded-lg bg-gray-50 py-2.5 text-center text-sm font-semibold text-[#b07d3c] hover:bg-[#f3e6d4]"
                    >
                      View all results
                      {searchMeta.total > Math.min(displayedProducts.length, 12)
                        ? ` (${searchMeta.total})`
                        : ""}
                    </Link>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );

  /* =========================================
     COMMON ICON BUTTON
  ========================================= */

  const iconBtn =
    "relative grid shrink-0 place-items-center rounded-[10px] bg-white text-gray-800 transition-colors hover:bg-[#f3eadf]";

  /* =========================================
     ACCOUNT BUTTON
  ========================================= */

  const accountButton = (size) => {
    const userName =
      currentUser?.fullName ||
      currentUser?.name ||
      currentUser?.username ||
      "";

    const rawImage = [
      currentUser?.image,
      currentUser?.avatar,
      currentUser?.profileImage,
    ]
      .map((image) =>
        typeof image === "string" ? image : image?.url || image?.secure_url
      )
      .find(Boolean);

    const userImage = rawImage ? resolveImage(rawImage) : "";

    const initial = userName.trim().charAt(0).toUpperCase();

    const avatar = userImage ? (
      <img
        src={userImage}
        alt={userName || "Profile"}
        className="h-9 w-9 rounded-full object-cover"
      />
    ) : currentUser ? (
      <span className="grid h-9 w-9 place-items-center rounded-full bg-[#6b3b0a] text-sm font-bold text-white">
        {initial || "U"}
      </span>
    ) : (
      <LuUserRound size={23} strokeWidth={1.7} />
    );

    // Logged out: সরাসরি login page
    if (!currentUser) {
      return (
        <Link
          href="/auth/login"
          aria-label={authLoading ? "Checking account" : "Login"}
          title={authLoading ? "Loading account..." : "Login / Register"}
          className={`${iconBtn} ${size}`}
        >
          {avatar}
        </Link>
      );
    }

    // Logged in: profile + logout menu
    return (
      <div data-account className="relative shrink-0">
        <button
          type="button"
          onClick={() => setAccountOpen((value) => !value)}
          aria-label={`Account: ${userName || "Profile"}`}
          aria-expanded={accountOpen}
          title={userName || "My Account"}
          className={`${iconBtn} ${size}`}
        >
          {avatar}
        </button>

        {accountOpen && (
          <div className="absolute right-0 top-full z-[70] mt-2 w-56 overflow-hidden rounded-xl border border-gray-100 bg-white text-gray-800 shadow-2xl">
            <div className="border-b border-gray-100 px-4 py-3">
              <p className="truncate text-sm font-bold">
                {userName || "My Account"}
              </p>
              <p className="truncate text-xs text-gray-500">
                {currentUser.email || currentUser.phone}
              </p>
            </div>

            <Link
              href="/Profile"
              onClick={() => setAccountOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-gray-50"
            >
              <LuUserRound size={17} />
              My Profile
            </Link>
            <Link
              href="/auth/addresses"
              onClick={() => setAccountOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-gray-50"
            >
              <LuUserRound size={17} />
             Add My Address
            </Link>
            <Link
              href="/account/become-merchant"
              onClick={() => setAccountOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-gray-50"
            >
              <LuUserRound size={17} />
             Become a Merchant
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={logoutLoading}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              <LuLogOut size={17} />
              {logoutLoading ? "Logging out..." : "Logout"}
            </button>

            {logoutError && (
              <p role="alert" className="px-4 pb-3 text-xs text-red-500">
                {logoutError}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  /* =========================================
     CART BUTTON
  ========================================= */

  const cartButton = (size) => (
    <Link
      href="/Cart"
      aria-label="Cart"
      className={`${iconBtn} ${size}`}
    >
      <LuShoppingBasket size={23} strokeWidth={1.7} />

      {totalItems > 0 && (
        <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
          {totalItems}
        </span>
      )}
    </Link>
  );

  /* =========================================
     DESKTOP NAV ITEM
  ========================================= */

  const renderNavItem = (main, index) => {
    const id = getId(main);
    const isOpen = String(openNavId) === id;
    const subCategories = getSubCategories(main);
    // শেষের দিকের dropdown screen-এর বাইরে যেন না যায়
    const alignRight = index > 2 && index >= navItems.length - 3;

    return (
      <li
        key={id || main.slug}
        className="relative flex h-full shrink-0 items-center"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setOpenNavId(id);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setOpenNavId(null);
        }}
      >
        <div className="flex h-full items-center">
          <Link
            href={`/categories/${main.slug}`}
            className="flex h-full items-center whitespace-nowrap text-[11.5px] font-bold transition-colors hover:text-[#b07d3c] 2xl:text-sm"
          >
            {main.name}
          </Link>

          {subCategories.length > 0 && (
            <button
              type="button"
              aria-label={`Open ${main.name} categories`}
              aria-expanded={isOpen}
              onClick={() => setOpenNavId(isOpen ? null : id)}
              className="grid h-8 w-6 place-items-center rounded-md hover:bg-gray-100"
            >
              <LuChevronDown
                size={14}
                className={`transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          )}
        </div>

        {isOpen && subCategories.length > 0 && (
          <div
            className={`absolute top-full z-[60] w-[310px] max-h-[480px] overflow-y-auto rounded-xl border border-gray-100 bg-white p-4 text-gray-800 shadow-2xl ${
              alignRight ? "right-0" : "left-0"
            }`}
          >
            <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-3">
              <Link
                href={`/categories/${main.slug}`}
                onClick={() => setOpenNavId(null)}
                className="text-sm font-bold text-gray-900 hover:text-[#b07d3c]"
              >
                {main.name}
              </Link>

              <Link
                href={`/categories/${main.slug}`}
                onClick={() => setOpenNavId(null)}
                className="text-xs font-semibold text-[#b07d3c] hover:underline"
              >
                View All
              </Link>
            </div>

            {subCategories.map((sub) => (
              <DesktopDropdownItem
                key={getId(sub) || sub.slug}
                item={sub}
                level={1}
                path={{
                  category: main.slug,
                  sub: sub.slug,
                }}
                onNavigate={() => setOpenNavId(null)}
              />
            ))}
          </div>
        )}
      </li>
    );
  };

  /* =========================================
     EXPLORE BRANDS
  ========================================= */

  const renderExploreContent = () => {
    const brands = Array.isArray(activeCategory?.brands)
      ? activeCategory.brands
      : [];

    return (
      <div>
        {brands.length > 0 ? (
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-5">
            {brands.map((brand) => (
              <Link
                key={getId(brand) || brand.slug}
                href={brandUrl(brand, activeCategory)}
                onClick={() => setExploreOpen(false)}
                title={brand.name}
                className="group flex aspect-square flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#b07d3c] hover:shadow-lg"
              >
                {brand.brandImage?.url ? (
                  <img
                    src={brand.brandImage.url}
                    alt={brand.name}
                    loading="lazy"
                    className="h-3/4 w-full object-contain transition-transform duration-300 group-hover:scale-110"
                  />
                ) : (
                  <span className="grid h-3/4 w-full place-items-center text-3xl font-bold text-gray-300">
                    {brand.name?.charAt(0)?.toUpperCase()}
                  </span>
                )}

                <span className="mt-2 text-center text-sm font-semibold text-gray-700 group-hover:text-[#b07d3c]">
                  {brand.name}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="grid min-h-[180px] place-items-center rounded-xl border border-dashed border-gray-200">
            <p className="text-sm text-gray-400">
              No brands available in this category.
            </p>
          </div>
        )}
      </div>
    );
  };

  /* =========================================
     MAIN RETURN
  ========================================= */

  return (
    <header
      className={`${urbanist.className} relative ${
        mobileOpen ? "z-[100]" : "z-40"
      } w-full rounded-b-[20px] bg-[linear-gradient(to_bottom,#5d5953_0%,#3a3735_30%,#1b1a1a_58%,#0a0a0a_78%)] text-white`}
    >
      {/* DESKTOP HEADER */}

      <div className="hidden px-4 pb-[10px] xl:block">
        <div className="mx-auto flex h-[34px] max-w-[1420px] items-center justify-between rounded-b-[10px] bg-white px-12 text-xs font-medium text-gray-800">
          <div className="flex items-center gap-6">
            <Link href="#blogs">
              New <span className="text-[#b07d3c]">Blogs</span>
            </Link>

            <Link href="#emi-policy">
              EMI <span className="text-[#b07d3c]">Policy</span>
            </Link>
          </div>

          <div className="flex items-center gap-6">
            <a
              href="tel:09638001122"
              className="flex items-center gap-2 hover:text-[#b07d3c]"
            >
              <LuPhone size={16} />
              09638001122
            </a>

            <Link
              href="#store-location"
              className="flex items-center gap-2 hover:text-[#b07d3c]"
            >
              <LuMapPin size={17} />
              Store locations
            </Link>
          </div>
        </div>

        <div className="mx-auto flex h-[87px] max-w-[1328px] items-center">
          <Link href="/" className="shrink-0">
            <img
              src="/25.png"
              alt="dazzle"
              className="w-[131px]"
            />
          </Link>

          <nav className="ml-7 flex items-center gap-1 text-[13px] font-medium 2xl:ml-[28px] 2xl:gap-3 2xl:text-sm">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`flex h-[31px] items-center whitespace-nowrap rounded-lg border px-2.5 transition-colors 2xl:px-[12px] ${
                  link.active
                    ? "border-[#c9a46e] bg-gradient-to-b from-[#7a653d] to-[#5c4a2b]"
                    : "border-transparent text-gray-100 hover:text-[#d4aa7a]"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="ml-4 min-w-0 flex-1 2xl:ml-6">
            {renderSearch()}
          </div>

          <div className="ml-6 flex items-center gap-3">
            {accountButton("h-[54px] w-[54px]")}
            {cartButton("h-[54px] w-[54px]")}
          </div>

          {themeButton("ml-6 h-[54px] w-[54px] shrink-0 2xl:ml-[58px]")}
        </div>

        <div className="h-px w-full bg-white/[0.06]" />

        {/* CATEGORY NAVIGATION */}

        <div className="mx-auto flex max-w-[1328px] items-center pt-[10px]">
          <div data-explore className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setExploreOpen((value) => !value);
                setOpenNavId(null);
              }}
              aria-expanded={exploreOpen}
              className="flex h-[46px] w-[120px] items-center justify-center gap-1.5 rounded-lg bg-[#d4aa7a] text-[11px] font-bold tracking-wide text-[#161616] hover:bg-[#c99c69] 2xl:w-[138px] 2xl:gap-2.5 2xl:text-xs"
            >
              EXPLORE ALL

              <LuChevronDown
                size={15}
                className={`transition-transform ${
                  exploreOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {exploreOpen && (
              <div className="absolute left-0 top-full z-50 mt-2 flex h-[520px] w-[900px] overflow-hidden rounded-xl border border-gray-100 bg-white text-gray-800 shadow-2xl">
                <div className="w-[225px] shrink-0 overflow-y-auto border-r bg-gray-50">
                  {treeLoading ? (
                    <p className="p-5 text-sm text-gray-400">
                      Loading categories...
                    </p>
                  ) : treeError ? (
                    <p className="p-5 text-sm text-red-500">
                      Categories could not be loaded.
                    </p>
                  ) : tree.length === 0 ? (
                    <p className="p-5 text-sm text-gray-400">
                      No categories available.
                    </p>
                  ) : (
                    tree.map((category) => (
                      <button
                        key={getId(category)}
                        type="button"
                        onMouseEnter={() => setActiveId(getId(category))}
                        onClick={() => setActiveId(getId(category))}
                        className={`flex w-full items-center gap-3 px-4 py-3 text-left ${
                          activeCategory &&
                          getId(activeCategory) === getId(category)
                            ? "bg-[#f3e6d4] font-semibold text-[#8a5f26]"
                            : "hover:bg-gray-100"
                        }`}
                      >
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-white p-1">
                          {getCategoryImage(category) ? (
                            <img
                              src={getCategoryImage(category)}
                              alt={category.name}
                              loading="lazy"
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <span className="text-xs font-bold text-gray-400">
                              {category.name?.charAt(0)}
                            </span>
                          )}
                        </div>

                        <span className="flex-1 text-sm font-semibold">
                          {category.name}
                        </span>

                        <LuChevronRight size={15} />
                      </button>
                    ))
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-7">
                  {activeCategory && (
                    <>
                      <div className="mb-6 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {getCategoryImage(activeCategory) && (
                            <img
                              src={getCategoryImage(activeCategory)}
                              alt={activeCategory.name}
                              className="h-12 w-12 rounded-lg bg-gray-50 p-1 object-contain"
                            />
                          )}

                          <div>
                            <h2 className="text-lg font-bold text-gray-900">
                              {activeCategory.name}
                            </h2>

                            <p className="text-xs text-gray-400">
                              Explore available brands
                            </p>
                          </div>
                        </div>

                        <span className="text-xs text-gray-400">
                          {(activeCategory.brands || []).length} Brands
                        </span>
                      </div>

                      {renderExploreContent()}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="mx-2 h-[38px] w-px shrink-0 bg-white/80 2xl:mx-3" />

          <div
            data-category-nav
            className="relative min-w-0 flex-1"
          >
            <ul className="flex h-[48px] min-w-0 items-center justify-between overflow-visible rounded-lg bg-white px-2 text-[#161616] 2xl:px-[14px]">
              {treeLoading ? (
                [0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
                  <li
                    key={item}
                    className="h-4 w-16 animate-pulse rounded bg-gray-200"
                  />
                ))
              ) : treeError ? (
                <li className="mx-auto text-xs font-medium text-red-500">
                  Categories could not be loaded.
                </li>
              ) : (
                navItems.map(renderNavItem)
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* MOBILE HEADER */}

      <div className="space-y-3 p-4 xl:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="grid h-10 w-10 place-items-center rounded-[10px] border border-white/20"
          >
            <LuMenu size={21} />
          </button>

          <Link href="/" className="mr-auto">
            <img
              src="/25.png"
              alt="dazzle"
              className="w-[100px]"
            />
          </Link>

          {accountButton("h-10 w-10")}
          {cartButton("h-10 w-10")}
          {themeButton("h-10 w-10")}
        </div>

        {renderSearch()}
      </div>

      {/* MOBILE DRAWER */}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />

          <aside className="relative flex h-full w-[88%] max-w-[380px] flex-col bg-white text-gray-800">
            <div className="flex items-center justify-between bg-[#111] p-5">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
              >
                <img
                  src="/25.png"
                  alt="dazzle"
                  className="w-28"
                />
              </Link>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="p-2 text-white"
              >
                <LuX size={22} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-4">
              <p className="mb-3 text-xs font-bold tracking-wider text-[#b07d3c]">
                ALL CATEGORIES
              </p>

              {treeLoading && (
                <p className="py-3 text-sm text-gray-400">
                  Loading categories...
                </p>
              )}

              {treeError && (
                <p className="py-3 text-sm text-red-500">
                  Categories could not be loaded.
                </p>
              )}

              {!treeLoading && !treeError && tree.length === 0 && (
                <p className="py-3 text-sm text-gray-400">
                  No categories available.
                </p>
              )}

              {!treeLoading &&
                !treeError &&
                tree.map((main) => {
                  const subCategories = getSubCategories(main);
                  const mainId = getId(main);
                  const isMainOpen = openMobileCategory === mainId;

                  return (
                    <div
                      key={mainId || main.slug}
                      className="border-b border-gray-100"
                    >
                      {/* MAIN CATEGORY DROPDOWN HEADER */}

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/categories/${main.slug}`}
                          onClick={() => setMobileOpen(false)}
                          className="flex flex-1 items-center gap-3 py-3 text-sm font-bold"
                        >
                          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gray-50 p-1">
                            {getCategoryImage(main) ? (
                              <img
                                src={getCategoryImage(main)}
                                alt={main.name}
                                loading="lazy"
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <span className="text-xs text-gray-400">
                                {main.name?.charAt(0)}
                              </span>
                            )}
                          </div>

                          {main.name}
                        </Link>

                        {subCategories.length > 0 && (
                          <button
                            type="button"
                            aria-label={`Toggle ${main.name}`}
                            aria-expanded={isMainOpen}
                            onClick={() =>
                              setOpenMobileCategory(
                                isMainOpen ? null : mainId
                              )
                            }
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg transition hover:bg-gray-100"
                          >
                            <LuChevronDown
                              size={19}
                              className={`transition-transform duration-200 ${
                                isMainOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        )}
                      </div>

                      {/* SUB CATEGORY DROPDOWN */}

                      {isMainOpen && subCategories.length > 0 && (
                        <div className="mb-3 ml-3 border-l-2 border-[#d4aa7a] pl-2">
                          {subCategories.map((sub) => (
                            <MobileCategoryItem
                              key={getId(sub) || sub.slug}
                              item={sub}
                              level={1}
                              path={{
                                category: main.slug,
                                sub: sub.slug,
                              }}
                              onNavigate={() => setMobileOpen(false)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

              <div className="mt-5 space-y-1 text-sm font-semibold">
                {[
                  ...NAV_LINKS,
                  { label: "Order Tracking", href: "#order-tracking" },
                  { label: "Gift", href: "#gift" },
                  { label: "New Blogs", href: "#blogs" },
                  { label: "EMI Policy", href: "#emi-policy" },
                  { label: "Store locations", href: "#store-location" },
                ].map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block py-2.5"
                  >
                    {link.label}
                  </Link>
                ))}

                <a
                  href="tel:09638001122"
                  className="flex items-center gap-2 py-2.5"
                >
                  <LuPhone />
                  09638001122
                </a>
              </div>
            </nav>
          </aside>
        </div>
      )}
    </header>
  );
};

export default Heading;