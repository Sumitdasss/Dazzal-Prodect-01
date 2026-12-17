"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Urbanist } from "next/font/google";
import { useTheme } from "next-themes";
import {
  LuChevronDown,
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
import { categories, products } from "../Data/Data";
import useStore from "./Componant/Layout/Store/store";

const urbanist = Urbanist({ subsets: ["latin"] });

const NAV_CATEGORIES = [
  { label: "Phones", value: "Phones" },
  { label: "Tablet", value: "TABLET" },
  { label: "Laptop", value: "LAPTOP" },
  { label: "Smart Watch", value: "SMART WATCH" },
  { label: "Gadget", value: "GADGETS" },
  { label: "Accessories", value: "ACCESSORIES" },
  { label: "Sounds", value: "SOUNDS" },
  { label: "Smart TV", value: "SMART TV" },
  { label: "Home Appliance", value: "HOME APPLIANCE" },
  { label: "Monitor", value: "MONITOR" },
];

const NAV_LINKS = [
  { label: "Brand", href: "/Shop" },
  { label: "Online Exclusive", href: "#online-exclusive" },
  { label: "Offer", href: "#offer", active: true },
  { label: "Pre-Order", href: "#pre-order" },
];

const shopUrl = (category, brand) =>
  `/Shop?category=${encodeURIComponent(category)}` +
  (brand ? `&brand=${encodeURIComponent(brand)}` : "");

const getBrandsByCategory = (category) => [
  ...new Set(
    products
      .filter((p) => p.category?.toLowerCase() === category.toLowerCase())
      .map((p) => p.brand)
      .filter(Boolean),
  ),
];

const normalize = (str) => (str || "").toLowerCase().replace(/\s+/g, "");

const Heading = () => {
  const router = useRouter();
  const cart = useStore((state) => state.cart);
  const user = useStore((state) => state.user);
  const totalItems = cart?.length || 0;

  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCategory, setMobileCategory] = useState(null);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(categories[0]);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);

    const handleClickOutside = (e) => {
      if (!e.target.closest("[data-explore]")) setExploreOpen(false);
      if (!e.target.closest("[data-search]")) setIsFocused(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const searchResults = useMemo(() => {
    const words = debouncedSearch.trim().split(/\s+/).map(normalize);
    if (!words[0]) return [];
    return products.filter((p) => {
      const text = normalize(`${p.name} ${p.brand} ${p.category}`);
      return words.every((word) => text.includes(word));
    });
  }, [debouncedSearch]);

  const resultCategories = [
    ...new Set(searchResults.map((p) => p.category).filter(Boolean)),
  ];
  const displayedProducts = resultCategories.includes(selectedCategory)
    ? searchResults.filter((p) => p.category === selectedCategory)
    : searchResults;

  const submitSearch = (e) => {
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    setIsFocused(false);
    router.push(`/Shop?search=${encodeURIComponent(q)}`);
  };

  const isDark = mounted && resolvedTheme === "dark";
  const themeButton = (className) => (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle theme"
      className={`grid place-items-center rounded-[10px] bg-[#6b5f50]/80 hover:bg-[#7d6e5b] text-[#facc15] transition-colors ${className}`}
    >
      {isDark ? <LuMoon size={18} /> : <LuSun size={18} />}
    </button>
  );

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
          onChange={(e) => setSearch(e.target.value)}
          onFocus={() => setIsFocused(true)}
          placeholder="Search for the item"
          className="w-full h-11 xl:h-[54px] rounded-[10px] bg-white pl-[45px] pr-4 text-base text-gray-800 placeholder:text-gray-400 outline-none"
        />
      </form>

      {isFocused && (
        <div className="absolute top-full right-0 mt-2 w-full xl:w-[800px] z-50 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl">
          {!search.trim() ? (
            <>
              <h3 className="border-b border-gray-100 px-4 py-3 text-sm font-bold text-gray-800">
                Recommended For You
              </h3>
              <p className="grid min-h-[160px] place-items-center p-8 text-center text-gray-400">
                Your search history is empty!
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
                <span className="text-sm font-semibold text-gray-700">
                  {resultCategories.includes(selectedCategory)
                    ? selectedCategory
                    : "All Categories"}
                </span>
                <span className="text-xs text-gray-500">
                  {displayedProducts.length} items
                </span>
              </div>
              <div className="flex h-[420px] flex-col md:flex-row">
                <div className="flex w-full shrink-0 overflow-x-auto border-b bg-gray-50/50 md:w-[200px] md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
                  {["", ...resultCategories].map((category) => (
                    <button
                      type="button"
                      key={category || "__all"}
                      onClick={() => setSelectedCategory(category)}
                      className={`shrink-0 whitespace-nowrap px-4 py-2.5 text-left text-sm transition md:whitespace-normal ${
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
                      {displayedProducts.slice(0, 9).map((product) => (
                        <Link
                          key={product.id}
                          href={`/DetailPage/${product.id}`}
                          onClick={() => {
                            setSearch("");
                            setIsFocused(false);
                          }}
                          className="flex flex-col rounded-xl border border-gray-100 p-2 transition hover:shadow-md"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={product.img}
                            alt={product.name}
                            className="h-24 w-full object-contain"
                          />
                          <p className="mt-2 line-clamp-2 flex-1 text-xs text-gray-700">
                            {product.name}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-[#BA8E55]">
                            ৳ {product.price?.toLocaleString()}
                          </p>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="py-10 text-center text-sm text-gray-400">
                      {search === debouncedSearch
                        ? "No products found."
                        : "Searching..."}
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );

  const iconBtn =
    "relative grid place-items-center rounded-[10px] bg-white text-gray-800 hover:bg-[#f3eadf] transition-colors shrink-0";

  const accountButton = (size) => (
    <Link
      href={user ? "/Profile" : "/Login"}
      aria-label={user ? "Profile" : "Login"}
      title={user?.name || "Login"}
      className={`${iconBtn} ${size}`}
    >
      {user?.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.image}
          alt={user.name || "Profile"}
          className="h-9 w-9 rounded-full object-cover"
        />
      ) : (
        <LuUserRound size={23} strokeWidth={1.7} />
      )}
    </Link>
  );

  const cartButton = (size) => (
    <Link href="/Cart" aria-label="Cart" className={`${iconBtn} ${size}`}>
      <LuShoppingBasket size={23} strokeWidth={1.7} />
      {totalItems > 0 && (
        <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
          {totalItems}
        </span>
      )}
    </Link>
  );

  return (
    <header
      className={`${urbanist.className} relative z-40 w-full rounded-b-[20px] bg-[linear-gradient(to_bottom,#5d5953_0%,#3a3735_30%,#1b1a1a_58%,#0a0a0a_78%)] text-white`}
    >
      {/* ================= DESKTOP ================= */}
      <div className="hidden xl:block px-4 pb-[10px]">
        {/* Top bar */}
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
            <a href="tel:09638001122" className="flex items-center gap-2 hover:text-[#b07d3c]">
              <LuPhone size={16} /> 09638001122
            </a>
            <Link href="#store-location" className="flex items-center gap-2 hover:text-[#b07d3c]">
              <LuMapPin size={17} /> Store locations
            </Link>
          </div>
        </div>

        {/* Main row */}
        <div className="mx-auto flex h-[87px] max-w-[1328px] items-center">
          <Link href="/" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://dazzle.com.bd/brandlogo/logo.svg"
              alt="dazzle"
              className="w-[131px]"
            />
          </Link>

          <nav className="ml-7 2xl:ml-[28px] flex items-center gap-1 2xl:gap-3 text-[13px] 2xl:text-sm font-medium">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`flex h-[31px] items-center whitespace-nowrap rounded-lg border px-2.5 2xl:px-[12px] transition-colors ${
                  link.active
                    ? "border-[#c9a46e] bg-gradient-to-b from-[#7a653d] to-[#5c4a2b]"
                    : "border-transparent text-gray-100 hover:text-[#d4aa7a]"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="ml-4 2xl:ml-6 min-w-0 flex-1">{renderSearch()}</div>

          <div className="ml-6 flex items-center gap-3">
            {accountButton("h-[54px] w-[54px]")}
            {cartButton("h-[54px] w-[54px]")}
          </div>
          {themeButton("ml-6 2xl:ml-[58px] h-[54px] w-[54px] shrink-0")}
        </div>

        {/* Divider */}
        <div className="h-px w-full bg-white/[0.06]" />

        {/* Category row */}
        <div className="mx-auto flex max-w-[1328px] items-center pt-[10px]">
          <div data-explore className="relative shrink-0">
            <button
              type="button"
              onClick={() => setExploreOpen((v) => !v)}
              aria-expanded={exploreOpen}
              className="flex h-[46px] w-[120px] 2xl:w-[138px] items-center justify-center gap-1.5 2xl:gap-2.5 rounded-lg bg-[#d4aa7a] text-[11px] 2xl:text-xs font-bold tracking-wide text-[#161616] hover:bg-[#c99c69] transition-colors"
            >
              EXPLORE ALL
              <LuChevronDown
                size={15}
                className={`transition-transform ${exploreOpen ? "rotate-180" : ""}`}
              />
            </button>

            {exploreOpen && (
              <div className="absolute left-0 top-full z-50 mt-2 flex h-[500px] w-[700px] overflow-hidden rounded-xl bg-white text-gray-800 shadow-2xl">
                <div className="w-52 overflow-y-auto border-r bg-gray-50">
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat.name}
                      onMouseEnter={() => setActiveCategory(cat)}
                      onClick={() => setActiveCategory(cat)}
                      className={`block w-full px-4 py-3 text-left transition-colors ${
                        activeCategory?.name === cat.name
                          ? "bg-[#f3e6d4] font-semibold"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-y-auto p-6">
                  <h3 className="mb-6 text-lg font-semibold">Popular Brands</h3>
                  <div className="grid grid-cols-3 gap-6">
                    {activeCategory?.sub?.map((brand) => (
                      <Link
                        key={brand.name}
                        href={shopUrl(activeCategory.name, brand.name)}
                        onClick={() => setExploreOpen(false)}
                        className="flex flex-col items-center justify-center rounded-lg p-3 transition hover:bg-gray-50"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={brand.logo} alt={brand.name} className="h-12 w-auto object-contain" />
                        <span className="mt-2 text-center text-sm text-gray-600">
                          {brand.name}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mx-2 2xl:mx-3 h-[38px] w-px bg-white/80" />

          <ul className="flex h-[48px] min-w-0 flex-1 items-center justify-between rounded-lg bg-white px-2 2xl:px-[21px] text-[#161616]">
            {NAV_CATEGORIES.map((cat, i) => {
              const brands = getBrandsByCategory(cat.value);
              return (
                <li key={cat.value} className="group relative flex h-full items-center">
                  <Link
                    href={shopUrl(cat.value)}
                    className="flex h-full items-center gap-1 2xl:gap-1.5 whitespace-nowrap px-0.5 2xl:px-1 text-[11.5px] 2xl:text-sm font-bold group-hover:text-[#b07d3c] transition-colors"
                  >
                    {cat.label}
                    <LuChevronDown
                      size={14}
                      className="transition-transform duration-300 group-hover:rotate-180"
                    />
                  </Link>
                  <div
                    className={`invisible absolute top-full z-50 w-[220px] translate-y-1 overflow-hidden rounded-b-xl border border-gray-100 bg-white opacity-0 shadow-xl transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 ${
                      i >= NAV_CATEGORIES.length - 3 ? "right-0" : "left-0"
                    }`}
                  >
                    {brands.length ? (
                      brands.map((brand) => (
                        <Link
                          key={brand}
                          href={shopUrl(cat.value, brand)}
                          className="block px-5 py-2.5 text-xs font-semibold uppercase text-gray-800 hover:bg-[#f3e6d4] hover:text-[#8a5f26]"
                        >
                          {brand}
                        </Link>
                      ))
                    ) : (
                      <Link
                        href={shopUrl(cat.value)}
                        className="block px-5 py-2.5 text-xs font-semibold text-gray-500 hover:bg-[#f3e6d4]"
                      >
                        View all {cat.label}
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* ================= MOBILE / TABLET ================= */}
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://dazzle.com.bd/brandlogo/logo.svg" alt="dazzle" className="w-[100px]" />
          </Link>
          {accountButton("h-10 w-10")}
          {cartButton("h-10 w-10")}
          {themeButton("h-10 w-10")}
        </div>
        {renderSearch()}
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-[85%] max-w-[340px] flex-col bg-white text-gray-800">
            <div className="flex items-center justify-between bg-[#111] p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://dazzle.com.bd/brandlogo/logo.svg" alt="dazzle" className="w-28" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="p-2 text-white"
              >
                <LuX size={22} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-5">
              <p className="mb-2 text-xs font-bold tracking-wider text-[#b07d3c]">
                ALL CATEGORIES
              </p>
              {NAV_CATEGORIES.map((cat) => (
                <div key={cat.value} className="border-b border-gray-100">
                  <button
                    type="button"
                    onClick={() =>
                      setMobileCategory(mobileCategory === cat.value ? null : cat.value)
                    }
                    className="flex w-full items-center justify-between py-3 text-sm font-bold"
                  >
                    {cat.label}
                    <LuChevronDown
                      className={`transition-transform ${mobileCategory === cat.value ? "rotate-180" : ""}`}
                    />
                  </button>
                  {mobileCategory === cat.value && (
                    <div className="mb-2 rounded-lg bg-gray-50">
                      {[null, ...getBrandsByCategory(cat.value)].map((brand) => (
                        <Link
                          key={brand || "__all"}
                          href={shopUrl(cat.value, brand)}
                          onClick={() => setMobileOpen(false)}
                          className="block px-4 py-2.5 text-xs uppercase"
                        >
                          {brand || `View all ${cat.label}`}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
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
                <a href="tel:09638001122" className="flex items-center gap-2 py-2.5">
                  <LuPhone /> 09638001122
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