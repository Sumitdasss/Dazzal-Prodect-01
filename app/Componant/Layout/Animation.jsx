/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Folder,
  FolderOpen,
  FileText,
  Layers,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  ChevronDown,
  ChevronRight,
  Package,
  LayoutGrid,
  ImagePlus,
  Tag,
} from "lucide-react";

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api")
  .replace(/\/+$/, "")
  .replace(/\/category$/, "");

const API = `${BASE_URL}/category`;
const MAX_BANNER_IMAGES = 8;

const TYPES = {
  main: { label: "Main Category", endpoint: "main", parentLabel: "" },
  sub: { label: "Sub Category", endpoint: "sub", parentLabel: "Main Category" },
  child: { label: "Child Category", endpoint: "child", parentLabel: "Sub Category" },
  "sub-child": { label: "Sub Child Category", endpoint: "sub-child", parentLabel: "Child Category" },
};

const emptyCategoryForm = {
  name: "",
  slug: "",
  description: "",
  sortOrder: 0,
  parentId: "",
  image: null,
  imagePreview: null,
  bannerImages: [],
  bannerImagePreviews: [],
};

const emptyBrandForm = {
  name: "",
  slug: "",
  description: "",
  sortOrder: 0,
  mainCategory: "",
  brandImage: null,
  brandImagePreview: null,
  brandBanners: [],
  brandBannerPreviews: [],
};

const slugify = (value = "") =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const getBrandBanners = (brand) => brand?.brandBanners || brand?.banners || [];

export default function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [categoryModal, setCategoryModal] = useState(false);
  const [brandModal, setBrandModal] = useState(false);

  const [categoryType, setCategoryType] = useState("main");
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingBrand, setEditingBrand] = useState(null);
  const [brandParent, setBrandParent] = useState(null);

  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm);
  const [brandForm, setBrandForm] = useState(emptyBrandForm);
  const [expanded, setExpanded] = useState({});

  // =====================================================
  // API REQUEST HELPER
  // =====================================================

  const request = async (url, options = {}) => {
    const response = await fetch(url, {
      credentials: "include",
      ...options,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      throw new Error(data.message || "Request failed");
    }

    return data;
  };

  // =====================================================
  // FETCH CATEGORY TREE
  // =====================================================

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await request(`${API}/category/tree`, {
        cache: "no-store",
      });

      // প্রতিটা main category-র brand আলাদা route থেকে আনা হচ্ছে
      const tree = await Promise.all(
        (data.categories || []).map(async (main) => {
          try {
            const res = await request(
              `${API}/getBrandsByMainCategory/${main._id}`,
              { cache: "no-store" }
            );

            return { ...main, brands: res.brands || res.data || [] };
          } catch {
            return { ...main, brands: main.brands || [] };
          }
        })
      );

      setCategories(tree);
    } catch (err) {
      setError(err.message || "Server connection failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // =====================================================
  // IMAGE HELPERS
  // =====================================================

  const getImageUrl = (item) => {
    if (typeof item === "string") return item;
    return item?.url || item?.secure_url || "";
  };

  const revokePreview = (url) => {
    if (url?.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  };

  const revokeCategoryPreviews = () => {
    revokePreview(categoryForm.imagePreview);
    categoryForm.bannerImagePreviews.forEach(revokePreview);
  };

  const revokeBrandPreview = () => {
    revokePreview(brandForm.brandImagePreview);
    brandForm.brandBannerPreviews.forEach(revokePreview);
  };

  // =====================================================
  // CATEGORY MODAL
  // =====================================================

  const openCreateCategory = (type, parentId = "") => {
    setEditingCategory(null);
    setCategoryType(type);

    setCategoryForm({
      ...emptyCategoryForm,
      parentId,
    });

    setCategoryModal(true);
  };

  const openEditCategory = (type, category) => {
    setEditingCategory(category);
    setCategoryType(type);

    setCategoryForm({
      ...emptyCategoryForm,
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      sortOrder: category.sortOrder ?? 0,
      image: null,
      imagePreview: getImageUrl(category.image) || null,
      bannerImages: [],
      bannerImagePreviews: [],
    });

    setCategoryModal(true);
  };

  const closeCategoryModal = () => {
    revokeCategoryPreviews();
    setCategoryModal(false);
    setEditingCategory(null);
    setCategoryForm({ ...emptyCategoryForm });
  };

  // =====================================================
  // CATEGORY FORM HANDLERS
  // =====================================================

  const handleCategoryNameChange = (value) => {
    setCategoryForm((prev) => ({
      ...prev,
      name: value,
      slug: editingCategory ? prev.slug : slugify(value),
    }));
  };

  const handleCategoryImage = (file) => {
    setCategoryForm((prev) => {
      revokePreview(prev.imagePreview);

      return {
        ...prev,
        image: file,
        imagePreview: file ? URL.createObjectURL(file) : null,
      };
    });
  };

  const handleBannerFiles = (files) => {
    const selected = Array.from(files || []);
    if (!selected.length) return;

    setCategoryForm((prev) => {
      const available = MAX_BANNER_IMAGES - prev.bannerImages.length;

      const validFiles = selected
        .filter((file) =>
          ["image/jpeg", "image/png", "image/webp"].includes(file.type)
        )
        .slice(0, Math.max(0, available));

      if (validFiles.length !== selected.length) {
        alert(`Only JPG, PNG, WEBP images are allowed. Maximum ${MAX_BANNER_IMAGES} images.`);
      }

      return {
        ...prev,
        bannerImages: [...prev.bannerImages, ...validFiles],
        bannerImagePreviews: [
          ...prev.bannerImagePreviews,
          ...validFiles.map((file) => URL.createObjectURL(file)),
        ],
      };
    });
  };

  const removeBannerImage = (index) => {
    setCategoryForm((prev) => {
      revokePreview(prev.bannerImagePreviews[index]);

      return {
        ...prev,
        bannerImages: prev.bannerImages.filter((_, i) => i !== index),
        bannerImagePreviews: prev.bannerImagePreviews.filter((_, i) => i !== index),
      };
    });
  };

  

  // =====================================================
  // CREATE / UPDATE CATEGORY
  // =====================================================

  const handleCategorySubmit = async (e) => {
    e.preventDefault();

    if (!categoryForm.name.trim()) return alert("Category name is required");
    if (!categoryForm.slug.trim()) return alert("Category slug is required");

    if (!editingCategory && categoryType !== "main" && !categoryForm.parentId) {
      return alert("Please select parent category");
    }

    if (categoryForm.bannerImages.length > MAX_BANNER_IMAGES) {
      return alert(`Maximum ${MAX_BANNER_IMAGES} banner images allowed`);
    }

    try {
      setSaving(true);

      const body = new FormData();

      body.append("name", categoryForm.name.trim());
      body.append("slug", categoryForm.slug.trim());
      body.append("description", categoryForm.description);
      body.append("sortOrder", String(categoryForm.sortOrder));

      if (categoryForm.image) {
        body.append("image", categoryForm.image);
      }

      categoryForm.bannerImages.forEach((file) => {
        body.append("bannerImages", file);
      });

      if (!editingCategory) {
        if (categoryType === "sub") body.append("mainCategory", categoryForm.parentId);
        if (categoryType === "child") body.append("subCategory", categoryForm.parentId);
        if (categoryType === "sub-child") body.append("childCategory", categoryForm.parentId);
      }

      const endpoint = TYPES[categoryType].endpoint;

      const url = editingCategory
        ? `${API}/category/${endpoint}/${editingCategory._id}`
        : `${API}/category/${endpoint}`;

      const data = await request(url, {
        method: editingCategory ? "PUT" : "POST",
        body,
      });

      alert(data.message || "Category saved successfully");
      closeCategoryModal();
      await fetchCategories();
    } catch (err) {
      alert(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DELETE CATEGORY
  // =====================================================

  const handleDeleteCategory = async (type, category) => {
    const hasChildren =
      type === "main" || type === "sub"
        ? (category.counts?.total || 0) > 0
        : type === "child"
          ? (category.counts?.subChildCategories || 0) > 0
          : false;

    const message = hasChildren
      ? `Delete "${category.name}" and all its child categories?`
      : `Delete "${category.name}"?`;

    if (!window.confirm(message)) return;

    try {
      const endpoint = TYPES[type].endpoint;
      const data = await request(`${API}/category/${endpoint}/${category._id}`, {
        method: "DELETE",
      });

      alert(data.message || "Deleted successfully");
      await fetchCategories();
    } catch (err) {
      alert(err.message);
    }
  };

  // =====================================================
  // BRAND MODAL
  // =====================================================

  const openCreateBrand = (mainCategory) => {
    setEditingBrand(null);
    setBrandParent(mainCategory);

    setBrandForm({
      ...emptyBrandForm,
      mainCategory: mainCategory._id,
    });

    setBrandModal(true);
  };

  const openEditBrand = (brand, mainCategory) => {
    setEditingBrand(brand);
    setBrandParent(mainCategory);

    const existingBanners = getBrandBanners(brand)
      .map(getImageUrl)
      .filter(Boolean);

    setBrandForm({
      ...emptyBrandForm,
      name: brand.name || "",
      slug: brand.slug || "",
      description: brand.description || "",
      sortOrder: brand.sortOrder ?? 0,
      mainCategory: mainCategory._id,
      brandImage: null,
      brandImagePreview: getImageUrl(brand.brandImage) || null,
      brandBanners: [],
      brandBannerPreviews: existingBanners,
    });

    setBrandModal(true);
  };

  const closeBrandModal = () => {
    revokeBrandPreview();

    setBrandModal(false);
    setEditingBrand(null);
    setBrandParent(null);
    setBrandForm({ ...emptyBrandForm });
  };

  // =====================================================
  // BRAND FORM HANDLERS
  // =====================================================

  const handleBrandNameChange = (value) => {
    setBrandForm((prev) => ({
      ...prev,
      name: value,
      slug: editingBrand ? prev.slug : slugify(value),
    }));
  };

  const handleBrandImage = (file) => {
    setBrandForm((prev) => {
      revokePreview(prev.brandImagePreview);

      return {
        ...prev,
        brandImage: file,
        brandImagePreview: file
          ? URL.createObjectURL(file)
          : getImageUrl(editingBrand?.brandImage) || null,
      };
    });
  };

  // =====================================================
  // BRAND BANNER HANDLERS
  // =====================================================

  const handleBrandBannerFiles = (files) => {
    const selected = Array.from(files || []);
    if (!selected.length) return;

    setBrandForm((prev) => {
      const available = MAX_BANNER_IMAGES - prev.brandBannerPreviews.length;

      const validFiles = selected
        .filter((file) =>
          ["image/jpeg", "image/png", "image/webp"].includes(file.type)
        )
        .slice(0, Math.max(0, available));

      if (validFiles.length !== selected.length) {
        alert(`Only JPG, PNG, WEBP allowed. Maximum ${MAX_BANNER_IMAGES} images.`);
      }

      return {
        ...prev,
        brandBanners: [...prev.brandBanners, ...validFiles],
        brandBannerPreviews: [
          ...prev.brandBannerPreviews,
          ...validFiles.map((file) => URL.createObjectURL(file)),
        ],
      };
    });
  };

  const removeBrandBanner = (index) => {
    setBrandForm((prev) => {
      const existingCount =
        prev.brandBannerPreviews.length - prev.brandBanners.length;

      // Existing server images are not removed by this local-only UI.
      if (index < existingCount) {
        alert("This is an existing banner. Backend support is needed to delete it.");
        return prev;
      }

      const fileIndex = index - existingCount;
      revokePreview(prev.brandBannerPreviews[index]);

      return {
        ...prev,
        brandBanners: prev.brandBanners.filter((_, i) => i !== fileIndex),
        brandBannerPreviews: prev.brandBannerPreviews.filter((_, i) => i !== index),
      };
    });
  };

  // =====================================================
  // CREATE / UPDATE BRAND
  // =====================================================

  const handleBrandSubmit = async (e) => {
    e.preventDefault();

    if (!brandForm.name.trim()) return alert("Brand name is required");
    if (!brandForm.slug.trim()) return alert("Brand slug is required");

    if (!editingBrand && !brandForm.brandImage) {
      return alert("Brand image is required");
    }

    if (brandForm.brandBannerPreviews.length > MAX_BANNER_IMAGES) {
      return alert(`Maximum ${MAX_BANNER_IMAGES} banner images allowed`);
    }

    try {
      setSaving(true);

      const body = new FormData();

      body.append("name", brandForm.name.trim());
      body.append("slug", brandForm.slug.trim());
      body.append("description", brandForm.description);
      body.append("sortOrder", String(brandForm.sortOrder));
      body.append("mainCategory", brandForm.mainCategory);

      if (brandForm.brandImage) {
        body.append("brandImage", brandForm.brandImage);
      }

      brandForm.brandBanners.forEach((file) => {
        body.append("brandBanners", file);
      });

      // Backend routes:
      // POST  /api/category/createBrand
      // PATCH /api/category/brand/:id
      const url = editingBrand
        ? `${API}/brand/${editingBrand._id}`
        : `${API}/createBrand`;

      const data = await request(url, {
        method: editingBrand ? "PATCH" : "POST",
        body,
      });

      alert(data.message || "Brand saved successfully");

      closeBrandModal();
      await fetchCategories();
    } catch (err) {
      alert(err.message || "Brand operation failed");
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DELETE BRAND
  // =====================================================

  const handleDeleteBrand = async (brand) => {
    if (!window.confirm(`Are you sure you want to delete "${brand.name}"?`)) {
      return;
    }

    try {
      const data = await request(`${API}/brand/${brand._id}`, {
        method: "DELETE",
      });

      alert(data.message || "Brand deleted successfully");
      await fetchCategories();
    } catch (err) {
      alert(err.message);
    }
  };

  // =====================================================
  // PARENT OPTIONS
  // =====================================================

  const getParentOptions = () => {
    if (categoryType === "sub") {
      return categories.map((item) => ({
        id: item._id,
        name: item.name,
      }));
    }

    if (categoryType === "child") {
      return categories.flatMap((main) =>
        (main.subCategories || []).map((sub) => ({
          id: sub._id,
          name: `${main.name} / ${sub.name}`,
        }))
      );
    }

    if (categoryType === "sub-child") {
      return categories.flatMap((main) =>
        (main.subCategories || []).flatMap((sub) =>
          (sub.childCategories || []).map((child) => ({
            id: child._id,
            name: `${main.name} / ${sub.name} / ${child.name}`,
          }))
        )
      );
    }

    return [];
  };

  // =====================================================
  // TREE EXPAND
  // =====================================================

  const toggleExpand = (id) => {
    setExpanded((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // =====================================================
  // BRAND LIST
  // =====================================================

  const renderBrands = (mainCategory) => {
    const brands = mainCategory.brands || [];

    return (
      <div className="ml-12 mt-3 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
              Brands ({brands.length})
            </h4>
          </div>

          <button
            type="button"
            onClick={() => openCreateBrand(mainCategory)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Brand
          </button>
        </div>

        {brands.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            No brands added to this category.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((brand) => (
              <div
                key={brand._id}
                className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-white dark:border-gray-700">
                  {getImageUrl(brand.brandImage) ? (
                    <img
                      src={getImageUrl(brand.brandImage)}
                      alt={brand.name}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <Tag className="h-5 w-5 text-gray-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                    {brand.name}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {brand.slug}
                  </p>
                  <p className="text-xs text-gray-400">
                    {getBrandBanners(brand).length} banners
                  </p>
                </div>

                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    title="Edit brand"
                    onClick={() => openEditBrand(brand, mainCategory)}
                    className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    title="Delete brand"
                    onClick={() => handleDeleteBrand(brand)}
                    className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // =====================================================
  // CATEGORY TREE NODE
  // =====================================================

  const renderNode = (type, category, depth = 0) => {
    const childConfig = {
      main: { type: "sub", items: category.subCategories || [] },
      sub: { type: "child", items: category.childCategories || [] },
      child: { type: "sub-child", items: category.subChildCategories || [] },
      "sub-child": { type: null, items: [] },
    };

    const config = childConfig[type];
    const children = config.items;
    const hasChildren = children.length > 0;
    const hasBrands = type === "main";
    const isOpen = expanded[category._id] !== false;

    const count = {
      main: category.counts?.total || 0,
      sub: category.counts?.total || 0,
      child: category.counts?.subChildCategories || 0,
      "sub-child": 0,
    }[type];

    const Icon = {
      main: Folder,
      sub: FolderOpen,
      child: Layers,
      "sub-child": FileText,
    }[type];

    return (
      <div key={category._id} className="relative">
        <div
          className="group flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200/80 bg-white/80 px-4 py-3.5 shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900/70"
          style={{ marginLeft: `${depth * 28}px` }}
        >
          <button
            type="button"
            onClick={() => toggleExpand(category._id)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            {hasChildren || hasBrands ? (
              isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />
            ) : (
              <span className="h-1.5 w-1.5 rounded-full bg-gray-300" />
            )}
          </button>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
            <Icon className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
              {category.name}
            </p>
            <p className="mt-0.5 truncate text-xs text-gray-500">
              {category.slug}
            </p>
          </div>

          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {count} {type === "main" || type === "sub" ? "Total" : "Children"}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {config.type && (
              <button
                type="button"
                onClick={() => openCreateCategory(config.type, category._id)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            )}

            <button
              type="button"
              onClick={() => openEditCategory(type, category)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>

            <button
              type="button"
              onClick={() => handleDeleteCategory(type, category)}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-950 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>

        {isOpen && hasBrands && renderBrands(category)}

        {hasChildren && isOpen && (
          <div className="mt-2 space-y-2">
            {children.map((item) => renderNode(config.type, item, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  // =====================================================
  // STATISTICS
  // =====================================================

  const stats = categories.reduce(
    (acc, main) => {
      acc.main++;
      acc.brands += (main.brands || []).length;

      for (const sub of main.subCategories || []) {
        acc.sub++;

        for (const child of sub.childCategories || []) {
          acc.child++;
          acc.subChild += (child.subChildCategories || []).length;
        }
      }

      return acc;
    },
    { main: 0, sub: 0, child: 0, subChild: 0, brands: 0 }
  );

  // =====================================================
  // REUSABLE INPUT CLASS
  // =====================================================

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white";

  const labelClass =
    "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

  // =====================================================
  // MAIN UI
  // =====================================================

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 text-gray-900 dark:from-gray-950 dark:via-gray-950 dark:to-indigo-950/20 dark:text-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* HEADER */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
              Admin Panel · Catalog
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Category Management
            </h1>

            <p className="mt-2 max-w-xl text-sm text-gray-500 dark:text-gray-400">
              Manage Main, Sub, Child, Sub Child Categories and Brands.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={fetchCategories}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => openCreateCategory("main")}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              New Main Category
            </button>
          </div>
        </div>

        {/* STATISTICS */}
        <div className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[
            { label: "Main Categories", value: stats.main, icon: Folder },
            { label: "Sub Categories", value: stats.sub, icon: FolderOpen },
            { label: "Child Categories", value: stats.child, icon: Layers },
            { label: "Sub Child Categories", value: stats.subChild, icon: FileText },
            { label: "Brands", value: stats.brands, icon: Tag },
          ].map((stat) => {
            const StatIcon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-gray-500">{stat.label}</p>
                    <p className="mt-2 text-3xl font-bold">{stat.value}</p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                    <StatIcon className="h-5 w-5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* CATEGORY TREE */}
        <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white/80 shadow-sm dark:border-gray-800 dark:bg-gray-900/70">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 px-6 py-5 dark:border-gray-800">
            <div>
              <h2 className="text-lg font-semibold">Category Structure</h2>
              <p className="mt-0.5 text-xs text-gray-500">
                Expand categories to manage child categories and brands.
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3.5 py-1.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              <LayoutGrid className="h-3.5 w-3.5" />
              {stats.main + stats.sub + stats.child + stats.subChild} Categories
            </span>
          </div>

          <div className="p-5 md:p-6">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24">
                <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-indigo-200 border-t-indigo-600" />
                <p className="mt-4 text-sm font-medium text-gray-500">Loading categories...</p>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-900 dark:bg-rose-950/30">
                <p className="text-sm font-medium text-rose-700 dark:text-rose-300">{error}</p>
                <button
                  type="button"
                  onClick={fetchCategories}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try Again
                </button>
              </div>
            ) : categories.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <Package className="h-12 w-12 text-indigo-500" />
                <p className="mt-5 text-lg font-semibold">No categories yet</p>
                <p className="mt-1 text-sm text-gray-500">Start by creating your first main category.</p>
                <button
                  type="button"
                  onClick={() => openCreateCategory("main")}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Create First Category
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {categories.map((main) => renderNode("main", main))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =================================================
          CATEGORY CREATE / EDIT MODAL
      ================================================= */}

      {categoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <button
            type="button"
            aria-label="Close modal backdrop"
            className="absolute inset-0 cursor-default bg-gray-900/60 backdrop-blur-sm"
            onClick={closeCategoryModal}
          />

          <div className="relative my-8 w-full max-w-2xl overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5 dark:border-gray-800">
              <div>
                <h2 className="text-xl font-semibold">
                  {editingCategory ? "Update" : "Create"} {TYPES[categoryType].label}
                </h2>
                <p className="mt-1 text-sm text-gray-500">Enter category information.</p>
              </div>

              <button
                type="button"
                onClick={closeCategoryModal}
                disabled={saving}
                className="rounded-xl p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleCategorySubmit}
              className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-6"
            >
              {!editingCategory && categoryType !== "main" && (
                <div>
                  <label className={labelClass}>Select {TYPES[categoryType].parentLabel}</label>
                  <select
                    required
                    value={categoryForm.parentId}
                    onChange={(e) => setCategoryForm((prev) => ({ ...prev, parentId: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="">Choose parent category</option>
                    {getParentOptions().map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className={labelClass}>Category Name *</label>
                <input
                  required
                  value={categoryForm.name}
                  onChange={(e) => handleCategoryNameChange(e.target.value)}
                  placeholder="e.g. Electronics"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Slug *</label>
                <input
                  required
                  value={categoryForm.slug}
                  onChange={(e) => setCategoryForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))}
                  placeholder="electronics"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Description</label>
                <textarea
                  rows={3}
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Category description..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Sort Order</label>
                <input
                  type="number"
                  value={categoryForm.sortOrder}
                  onChange={(e) => setCategoryForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                  className={inputClass}
                />
              </div>

              {/* CATEGORY IMAGE */}
              <div>
                <label className={labelClass}>Category Image</label>

                {categoryForm.imagePreview && (
                  <div className="relative mb-3 h-36 w-36 overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
                    <img src={categoryForm.imagePreview} alt="Category preview" className="h-full w-full object-cover" />
                    {categoryForm.image && (
                      <button
                        type="button"
                        onClick={() => handleCategoryImage(null)}
                        className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                )}

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleCategoryImage(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-gray-500"
                />
              </div>

              {/* CATEGORY BANNER IMAGES */}
              <div className="border-t border-gray-100 pt-5 dark:border-gray-800">
                <div className="mb-3 flex items-center justify-between">
                  <label className="text-sm font-semibold">Banner Images</label>
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {categoryForm.bannerImages.length}/{MAX_BANNER_IMAGES}
                  </span>
                </div>

                {categoryForm.bannerImagePreviews.length > 0 && (
                  <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {categoryForm.bannerImagePreviews.map((preview, index) => (
                      <div key={preview} className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
                        <img src={preview} alt={`Banner ${index + 1}`} className="h-28 w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeBannerImage(index)}
                          className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white hover:bg-rose-600"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {categoryForm.bannerImages.length < MAX_BANNER_IMAGES && (
                  <div className="rounded-xl border-2 border-dashed border-gray-300 p-5 text-center dark:border-gray-700">
                    <input
                      id="categoryBannerImages"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(e) => {
                        handleBannerFiles(e.target.files);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                    <label htmlFor="categoryBannerImages" className="flex cursor-pointer flex-col items-center gap-2">
                      <ImagePlus className="h-7 w-7 text-indigo-500" />
                      <span className="text-sm font-semibold">Add Banner Images</span>
                      <span className="text-xs text-gray-500">JPG, PNG, WEBP · Maximum {MAX_BANNER_IMAGES}</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
                <button type="button" onClick={closeCategoryModal} disabled={saving} className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold dark:border-gray-700">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60">
                  {saving ? "Saving..." : editingCategory ? "Update Category" : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================
          BRAND CREATE / EDIT MODAL
      ================================================= */}

      {brandModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-4">
          <button
            type="button"
            aria-label="Close brand modal backdrop"
            className="absolute inset-0 cursor-default bg-gray-900/60 backdrop-blur-sm"
            onClick={closeBrandModal}
          />

          <div className="relative my-8 w-full max-w-2xl overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900">
            {/* BRAND HEADER */}
            <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5 dark:border-gray-800">
              <div>
                <h2 className="text-xl font-semibold">
                  {editingBrand ? "Update Brand" : "Create Brand"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Main Category: {brandParent?.name || ""}
                </p>
              </div>

              <button
                type="button"
                onClick={closeBrandModal}
                disabled={saving}
                className="rounded-xl p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* BRAND FORM */}
            <form onSubmit={handleBrandSubmit} className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-6">
              <div>
                <label className={labelClass}>Brand Name *</label>
                <input
                  required
                  value={brandForm.name}
                  onChange={(e) => handleBrandNameChange(e.target.value)}
                  placeholder="e.g. Apple"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Brand Slug *</label>
                <input
                  required
                  value={brandForm.slug}
                  onChange={(e) => setBrandForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))}
                  placeholder="apple"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Description</label>
                <textarea
                  rows={3}
                  value={brandForm.description}
                  onChange={(e) => setBrandForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Brand description..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Sort Order</label>
                <input
                  type="number"
                  value={brandForm.sortOrder}
                  onChange={(e) => setBrandForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                  className={inputClass}
                />
              </div>

              {/* BRAND MAIN IMAGE */}
              <div className="border-t border-gray-100 pt-5 dark:border-gray-800">
                <label className={labelClass}>Brand Main Image {!editingBrand && "*"}</label>

                {brandForm.brandImagePreview && (
                  <div className="relative mb-3 flex h-36 w-36 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700">
                    <img
                      src={brandForm.brandImagePreview}
                      alt="Brand preview"
                      className="h-full w-full object-contain p-2"
                    />
                    {brandForm.brandImage && (
                      <button
                        type="button"
                        onClick={() => handleBrandImage(null)}
                        className="absolute right-1 top-1 rounded-full bg-black/70 p-1.5 text-white"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                )}

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleBrandImage(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-gray-500"
                />

                <p className="mt-2 text-xs text-gray-500">
                  JPG, PNG, WEBP. Select one brand image.
                </p>
              </div>

              {/* BRAND BANNER IMAGES */}
              <div className="border-t border-gray-100 pt-5 dark:border-gray-800">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <label className="text-sm font-semibold">Brand Banner Images</label>
                    <p className="mt-1 text-xs text-gray-500">
                      Upload up to 8 banner images for this brand.
                    </p>
                  </div>

                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {brandForm.brandBannerPreviews.length}/{MAX_BANNER_IMAGES}
                  </span>
                </div>

                {/* BANNER PREVIEW */}
                {brandForm.brandBannerPreviews.length > 0 && (
                  <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {brandForm.brandBannerPreviews.map((preview, index) => (
                      <div
                        key={`${preview}-${index}`}
                        className="group relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700"
                      >
                        <img
                          src={preview}
                          alt={`Brand banner ${index + 1}`}
                          className="h-32 w-full object-cover"
                        />

                        <div className="absolute inset-x-0 bottom-0 bg-black/60 px-2 py-1.5">
                          <p className="text-xs font-medium text-white">
                            Banner {index + 1}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeBrandBanner(index)}
                          className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white transition hover:bg-rose-600"
                          title="Remove banner"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* UPLOAD FIELD */}
                {brandForm.brandBannerPreviews.length < MAX_BANNER_IMAGES && (
                  <div className="rounded-xl border-2 border-dashed border-gray-300 p-6 text-center transition hover:border-indigo-400 dark:border-gray-700">
                    <input
                      id="brandBannerImages"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(e) => {
                        handleBrandBannerFiles(e.target.files);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />

                    <label
                      htmlFor="brandBannerImages"
                      className="flex cursor-pointer flex-col items-center gap-3"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                        <ImagePlus className="h-6 w-6" />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                          Click to upload brand banners
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          JPG, PNG, WEBP
                        </p>
                      </div>

                      <span className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white">
                        Choose Images
                      </span>
                    </label>
                  </div>
                )}

                {brandForm.brandBannerPreviews.length >= MAX_BANNER_IMAGES && (
                  <p className="rounded-lg bg-amber-50 p-3 text-xs font-medium text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                    Maximum 8 brand banner images reached.
                  </p>
                )}
              </div>

              {/* BRAND FOOTER */}
              <div className="flex justify-end gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
                <button
                  type="button"
                  onClick={closeBrandModal}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold dark:border-gray-700"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingBrand ? "Update Brand" : "Create Brand"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}