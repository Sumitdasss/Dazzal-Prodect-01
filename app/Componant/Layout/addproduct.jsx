/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Toaster } from "react-hot-toast";
import RichTextEditor from "./RichTextEditor";
import { showReviewToast } from "./showReviewToast";

// Backend root URL (no trailing slash)
const API_BASE =process.env.NEXT_PUBLIC_API_URL;

// Backend এ router mount করা আছে: app.use("/api/dashboard", router)
//   router.use("/category", CategoryRouter)
//   router.use("/product", productRouter)
// তোমার app.js এ prefix আলাদা হলে শুধু DASHBOARD_BASE বদলাও।
const DASHBOARD_BASE = `${API_BASE}`;
const CATEGORY_BASE = `${DASHBOARD_BASE}/category`;
const PRODUCT_BASE = `${DASHBOARD_BASE}/products/addProduct`;

const CATEGORY_API = {
  tree: `${CATEGORY_BASE}/tree`,
  main: `${CATEGORY_BASE}/main`,
  sub: `${CATEGORY_BASE}/sub`,
  child: `${CATEGORY_BASE}/child`,
  subChild: `${CATEGORY_BASE}/sub-child`,
};

// Edit / Delete এর জন্য প্রতিটা level এর config
const CATEGORY_LEVELS = {
  main: { label: "Category", path: "main", field: "category" },
  sub: { label: "Sub Category", path: "sub", field: "subCategory" },
  child: { label: "Child Category", path: "child", field: "childCategory" },
  subChild: {
    label: "Sub Child Category",
    path: "sub-child",
    field: "subChildCategory",
  },
};

// ==============================
// TREE HELPERS
// ==============================
// Backend অনুযায়ী key এর নাম আলাদা হতে পারে, তাই দুটো নামই support করা হয়েছে
const getChildren = (sub) => sub?.children || sub?.childCategories || [];
const getSubChildren = (child) =>
  child?.subChildren || child?.subChildCategories || [];

const TREE_CHILD_KEYS = [
  "subCategories",
  "children",
  "childCategories",
  "subChildren",
  "subChildCategories",
];

const isObjectList = (list) =>
  Array.isArray(list) && list.length > 0 && typeof list[0] === "object";

const updateNodeInTree = (nodes, id, patch) =>
  (nodes || []).map((node) => {
    const next = node._id === id ? { ...node, ...patch } : { ...node };
    TREE_CHILD_KEYS.forEach((key) => {
      if (isObjectList(next[key])) {
        next[key] = updateNodeInTree(next[key], id, patch);
      }
    });
    return next;
  });

const removeNodeFromTree = (nodes, id) =>
  (nodes || [])
    .filter((node) => node._id !== id)
    .map((node) => {
      const next = { ...node };
      TREE_CHILD_KEYS.forEach((key) => {
        if (isObjectList(next[key])) {
          next[key] = removeNodeFromTree(next[key], id);
        }
      });
      return next;
    });

// কোনো category মুছলে তার নিচে মোট কয়টা category মুছে যাবে
const countDescendants = (node, level) => {
  if (!node) return 0;
  if (level === "main") {
    return (node.subCategories || []).reduce(
      (sum, sub) => sum + 1 + countDescendants(sub, "sub"),
      0
    );
  }
  if (level === "sub") {
    return getChildren(node).reduce(
      (sum, child) => sum + 1 + countDescendants(child, "child"),
      0
    );
  }
  if (level === "child") return getSubChildren(node).length;
  return 0;
};

// Backend response এর shape একটু আলাদা হলেও কাজ করবে
const pickCreated = (data) =>
  data?.category ||
  data?.subCategory ||
  data?.childCategory ||
  data?.subChildCategory ||
  data?.data ||
  null;

const pickTree = (data) => {
  const list = data?.categories || data?.tree || data?.data;
  return Array.isArray(list) ? list : [];
};

const slugify = (text = "") =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

// Brand slug — Product model, backend controller ও storefront এর slugify এর সাথে হুবহু একই।
// (উপরের slugify শুধু product/category slug এর জন্য, brand এর জন্য এটাই ব্যবহার হবে)
const toBrandSlug = (value = "") =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Category tree এর সব main category থেকে configured brand এর unique list
const collectBrands = (nodes) => {
  const map = new Map();

  (nodes || []).forEach((node) => {
    const list = [
      ...(Array.isArray(node?.brands) ? node.brands : []),
      ...(Array.isArray(node?.categoryBrands) ? node.categoryBrands : []),
    ];

    list.forEach((brand) => {
      const name = String(
        typeof brand === "string" ? brand : brand?.name || brand?.title || ""
      ).trim();
      const slug = toBrandSlug(name);

      if (name && slug && !map.has(slug)) map.set(slug, name);
    });
  });

  return [...map.entries()]
    .map(([slug, name]) => ({ slug, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

// Product flags — field name -> label shown in the admin form / storefront section title
const PRODUCT_FLAGS = [
  { name: "isActive", label: "Active" },
  { name: "isFeatured", label: "Featured Products" },
  { name: "isTrending", label: "Trending Products" },
  { name: "isBestSeller", label: "Top Selling Products" },
  { name: "isNew", label: "New Arrivals" },
  { name: "isBrand", label: "Brand Products" },
];

// Suggested specification categories (free text is also allowed)
const SPEC_CATEGORY_SUGGESTIONS = [
  "Network",
  "Launch",
  "Body",
  "Display",
  "Platform",
  "Memory",
  "Main Camera",
  "Selfie camera",
  "Sound",
  "Comms",
  "Features",
  "Battery",
  "Misc",
];

const initialFormData = {
  name: "",
  slug: "",
  description: "",
  shortDescription: "",
  descriptionSections: [],
  category: "",
  subCategory: "",
  childCategory: "",
  subChildCategory: "",
  brand: "",
  costPrice: "",
  price: "",
  discountPrice: "",
  discountPercentage: "",
  additionalCategories: [],
  stock: "",
  sku: "",
  colors: [],
  sizes: [],
  specifications: [],
  specificationGroups: [],
  keyFeatures: [],
  ram: [],
  variants: [],
  rating: 0,
  isActive: true,
  isFeatured: false,
  isTrending: false,
  isNew: false,
  isBestSeller: false,
  isBrand: false,
  metaTitle: "",
  metaDescription: "",
  images: [],
};

const initialEditForm = {
  name: "",
  slug: "",
  description: "",
  sortOrder: "0",
};

export default function AddProductPage() {
  const [loading, setLoading] = useState(false);
  const imageInputRef = useRef(null);
  const [subChildCategories, setSubChildCategories] = useState([]);
  const [formData, setFormData] = useState(initialFormData);
  const [keyFeatureInput, setKeyFeatureInput] = useState("");
  const [colorName, setColorName] = useState("");
  const [colorCode, setColorCode] = useState("#000000");
  const [colorImage, setColorImage] = useState(null);
  const [colorImagePreview, setColorImagePreview] = useState("");
  const [size, setSize] = useState("");
  const [newSpecCategory, setNewSpecCategory] = useState("");
  const [ramValue, setRamValue] = useState("");
  const [imagePreviews, setImagePreviews] = useState([]);

  // Variants
  const [variantColorName, setVariantColorName] = useState("");
  const [variantName, setVariantName] = useState("");
  const [variantRegion, setVariantRegion] = useState("");
  const [variantRam, setVariantRam] = useState("");
  const [variantStorage, setVariantStorage] = useState("");
  const [variantStock, setVariantStock] = useState("");
  const [variantPrice, setVariantPrice] = useState("");
  const [variantCostPrice, setVariantCostPrice] = useState("");
  const [variantSku, setVariantSku] = useState("");

  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSubCategoryModal, setShowSubCategoryModal] = useState(false);
  const [showChildCategoryModal, setShowChildCategoryModal] = useState(false);
  const [showSubChildCategoryModal, setShowSubChildCategoryModal] = useState(false);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [newSubCategoryName, setNewSubCategoryName] = useState("");
  const [newChildCategoryName, setNewChildCategoryName] = useState("");
  const [newSubChildCategoryName, setNewSubChildCategoryName] = useState("");

  // Category images
  const [newCategoryImage, setNewCategoryImage] = useState(null);
  const [newCategoryImagePreview, setNewCategoryImagePreview] = useState("");
  const [newSubCategoryImage, setNewSubCategoryImage] = useState(null);
  const [newSubCategoryImagePreview, setNewSubCategoryImagePreview] = useState("");
  const [newChildCategoryImage, setNewChildCategoryImage] = useState(null);
  const [newChildCategoryImagePreview, setNewChildCategoryImagePreview] = useState("");
  const [newSubChildCategoryImage, setNewSubChildCategoryImage] = useState(null);
  const [newSubChildCategoryImagePreview, setNewSubChildCategoryImagePreview] = useState("");

  // Banner images
  const [newCategoryBannerImage, setNewCategoryBannerImage] = useState(null);
  const [newCategoryBannerPreview, setNewCategoryBannerPreview] = useState("");
  const [newSubCategoryBannerImage, setNewSubCategoryBannerImage] = useState(null);
  const [newSubCategoryBannerPreview, setNewSubCategoryBannerPreview] = useState("");
  const [newChildCategoryBannerImage, setNewChildCategoryBannerImage] = useState(null);
  const [newChildCategoryBannerPreview, setNewChildCategoryBannerPreview] = useState("");
  const [newSubChildCategoryBannerImage, setNewSubChildCategoryBannerImage] = useState(null);
  const [newSubChildCategoryBannerPreview, setNewSubChildCategoryBannerPreview] = useState("");

  const [categoryAdding, setCategoryAdding] = useState(false);
  const [subCategoryAdding, setSubCategoryAdding] = useState(false);
  const [childCategoryAdding, setChildCategoryAdding] = useState(false);
  const [subChildCategoryAdding, setSubChildCategoryAdding] = useState(false);

  // ==============================
  // EDIT / DELETE CATEGORY STATE
  // ==============================
  const [editLevel, setEditLevel] = useState(null); // "main" | "sub" | "child" | "subChild" | null
  const [editForm, setEditForm] = useState(initialEditForm);
  const [editImage, setEditImage] = useState(null);
  const [editImagePreview, setEditImagePreview] = useState("");
  const [editOriginalImage, setEditOriginalImage] = useState("");
  const [editBannerImage, setEditBannerImage] = useState(null);
  const [editBannerPreview, setEditBannerPreview] = useState("");
  const [editOriginalBanner, setEditOriginalBanner] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null); // { level, id, name }
  const [deleting, setDeleting] = useState(false);

  // Description sections
  const [sectionTitle, setSectionTitle] = useState("");
  const [sectionDescription, setSectionDescription] = useState("");
  const [sectionImage, setSectionImage] = useState(null);
  const [sectionImagePreview, setSectionImagePreview] = useState("");

  const getAdminToken = () => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("token");
  };

  // All admin API calls go through this so Authorization is always attached
  const authFetch = async (url, options = {}) => {
    const token = getAdminToken();
    const headers = {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    // Never force Content-Type when body is FormData
    if (options.body instanceof FormData) {
      delete headers["Content-Type"];
    }
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
      localStorage.removeItem("token");
      // optional: window.location.href = "/admin/login";
    }
    return res;
  };

  const handleSectionImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showReviewToast("Please select a valid image", 8000, "error");
      e.target.value = "";
      return;
    }
    if (sectionImagePreview) URL.revokeObjectURL(sectionImagePreview);
    setSectionImage(file);
    setSectionImagePreview(URL.createObjectURL(file));
    e.target.value = "";
  };

  const addDescriptionSection = () => {
    if (!sectionTitle.trim()) {
      showReviewToast("Please enter a heading", 8000, "error");
      return;
    }
    if (!sectionDescription.trim()) {
      showReviewToast("Please enter a description", 8000, "error");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      descriptionSections: [
        ...prev.descriptionSections,
        {
          title: sectionTitle.trim(),
          description: sectionDescription.trim(),
          imageFile: sectionImage,
          imagePreview: sectionImagePreview,
        },
      ],
    }));
    setSectionTitle("");
    setSectionDescription("");
    setSectionImage(null);
    setSectionImagePreview("");
  };

  const removeDescriptionSection = (index) => {
    setFormData((prev) => {
      const section = prev.descriptionSections[index];
      if (section?.imagePreview) URL.revokeObjectURL(section.imagePreview);
      return {
        ...prev,
        descriptionSections: prev.descriptionSections.filter((_, i) => i !== index),
      };
    });
  };

  // ==============================
  // LOAD CATEGORIES
  // ==============================
  const loadCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true);
      setCategoriesError("");
      const response = await authFetch(CATEGORY_API.tree, { method: "GET", cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Could not load categories");
      setCategories(pickTree(data));
    } catch (error) {
      console.error("Load categories error:", error);
      setCategoriesError(error.message || "Could not load categories");
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    if (!formData.category) {
      setSubCategories([]);
      return;
    }
    const selected = categories.find((c) => c._id === formData.category);
    setSubCategories(selected?.subCategories || []);
  }, [formData.category, categories]);

  useEffect(() => {
    if (!formData.subCategory) {
      setChildCategories([]);
      return;
    }
    const selected = subCategories.find((s) => s._id === formData.subCategory);
    setChildCategories(getChildren(selected));
  }, [formData.subCategory, subCategories]);

  useEffect(() => {
    if (!formData.childCategory) {
      setSubChildCategories([]);
      return;
    }
    const selected = childCategories.find((c) => c._id === formData.childCategory);
    setSubChildCategories(getSubChildren(selected));
  }, [formData.childCategory, childCategories]);

  // ==============================
  // KEY FEATURES
  // ==============================
  const addKeyFeature = () => {
    const feature = keyFeatureInput.trim();
    if (!feature) {
      showReviewToast("Please enter a key feature", 8000, "error");
      return;
    }
    if (formData.keyFeatures.some((item) => item.toLowerCase() === feature.toLowerCase())) {
      showReviewToast("This key feature already exists", 8000, "error");
      return;
    }
    setFormData((prev) => ({ ...prev, keyFeatures: [...prev.keyFeatures, feature] }));
    setKeyFeatureInput("");
  };

  const removeKeyFeature = (index) => {
    setFormData((prev) => ({
      ...prev,
      keyFeatures: prev.keyFeatures.filter((_, i) => i !== index),
    }));
  };

  // ==============================
  // INPUT CHANGE
  // ==============================
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: type === "checkbox" ? checked : value };

      if (name === "name") {
        updated.slug = slugify(value);
      }
      if (name === "category") {
        updated.subCategory = "";
        updated.childCategory = "";
        updated.subChildCategory = "";
      }
      if (name === "subCategory") {
        updated.childCategory = "";
        updated.subChildCategory = "";
      }
      if (name === "childCategory") {
        updated.subChildCategory = "";
      }
      if (name === "price" || name === "discountPrice") {
        const price = name === "price" ? parseFloat(value) : parseFloat(prev.price);
        const discountPrice =
          name === "discountPrice" ? parseFloat(value) : parseFloat(prev.discountPrice);
        if (price > 0 && discountPrice > 0 && discountPrice < price) {
          updated.discountPercentage = (((price - discountPrice) / price) * 100).toFixed(2);
        } else {
          updated.discountPercentage = "";
        }
      }
      return updated;
    });
  };

  // ==============================
  // IMAGES
  // ==============================
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const validFiles = files.filter((file) => file.type.startsWith("image/"));
    if (validFiles.length !== files.length) {
      showReviewToast("Only image files are allowed", 8000, "error");
    }
    if (!validFiles.length) return;
    setFormData((prev) => ({ ...prev, images: [...prev.images, ...validFiles] }));
    const newPreviews = validFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setImagePreviews((prev) => [...prev, ...newPreviews]);
    e.target.value = "";
  };

  const removeImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
    setImagePreviews((prev) => {
      const updated = [...prev];
      if (updated[index]?.url) URL.revokeObjectURL(updated[index].url);
      updated.splice(index, 1);
      return updated;
    });
  };

  // ==============================
  // COLOR
  // ==============================
  const handleColorImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showReviewToast("Only image files are allowed", 8000, "error");
      return;
    }
    setColorImage(file);
    setColorImagePreview(URL.createObjectURL(file));
    e.target.value = "";
  };

  const addColor = () => {
    if (!colorName.trim()) {
      showReviewToast("Enter color name", 8000, "error");
      return;
    }
    if (!colorImage) {
      showReviewToast("Please choose an image for this color", 8000, "error");
      return;
    }
    if (formData.colors.some((c) => c.name.toLowerCase() === colorName.trim().toLowerCase())) {
      showReviewToast("This color is already added", 8000, "error");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      colors: [
        ...prev.colors,
        {
          name: colorName.trim(),
          code: colorCode,
          imageFile: colorImage,
          imagePreview: colorImagePreview,
        },
      ],
    }));
    setColorName("");
    setColorCode("#000000");
    setColorImage(null);
    setColorImagePreview("");
  };

  const removeColor = (index) => {
    setFormData((prev) => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== index),
    }));
  };

  // ==============================
  // SIZE / SPEC / RAM
  // ==============================
  const addSize = () => {
    if (!size.trim()) return;
    if (formData.sizes.some((s) => s.toLowerCase() === size.trim().toLowerCase())) {
      showReviewToast("This size is already added", 8000, "error");
      return;
    }
    setFormData((prev) => ({ ...prev, sizes: [...prev.sizes, size.trim()] }));
    setSize("");
  };

  const removeSize = (index) => {
    setFormData((prev) => ({
      ...prev,
      sizes: prev.sizes.filter((_, i) => i !== index),
    }));
  };

  // ==============================
  // SPECIFICATION GROUPS
  // category (e.g. Body, Display, Memory) -> rows of { key, value }
  // ==============================
  const addSpecGroup = () => {
    const category = newSpecCategory.trim();
    if (!category) {
      showReviewToast("Please enter a specification category name", 8000, "error");
      return;
    }
    if (
      formData.specificationGroups.some(
        (group) => group.category.toLowerCase() === category.toLowerCase()
      )
    ) {
      showReviewToast("This specification category already exists", 8000, "error");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      specificationGroups: [...prev.specificationGroups, { category, items: [] }],
    }));
    setNewSpecCategory("");
  };

  const removeSpecGroup = (groupIndex) => {
    setFormData((prev) => ({
      ...prev,
      specificationGroups: prev.specificationGroups.filter((_, i) => i !== groupIndex),
    }));
  };

  const moveSpecGroup = (groupIndex, direction) => {
    setFormData((prev) => {
      const target = groupIndex + direction;
      if (target < 0 || target >= prev.specificationGroups.length) return prev;
      const groups = [...prev.specificationGroups];
      [groups[groupIndex], groups[target]] = [groups[target], groups[groupIndex]];
      return { ...prev, specificationGroups: groups };
    });
  };

  // returns true when the row was added (so the row inputs can be cleared)
  const addSpecItem = (groupIndex, rawKey, rawValue) => {
    const key = rawKey.trim();
    const value = rawValue.trim();
    if (!key) {
      showReviewToast("Please enter specification name", 8000, "error");
      return false;
    }
    if (!value) {
      showReviewToast("Please enter specification value", 8000, "error");
      return false;
    }
    const group = formData.specificationGroups[groupIndex];
    if (group?.items.some((item) => item.key.toLowerCase() === key.toLowerCase())) {
      showReviewToast(`"${key}" already exists in ${group.category}`, 8000, "error");
      return false;
    }
    setFormData((prev) => ({
      ...prev,
      specificationGroups: prev.specificationGroups.map((g, i) =>
        i === groupIndex ? { ...g, items: [...g.items, { key, value }] } : g
      ),
    }));
    return true;
  };

  const removeSpecItem = (groupIndex, itemIndex) => {
    setFormData((prev) => ({
      ...prev,
      specificationGroups: prev.specificationGroups.map((g, i) =>
        i === groupIndex
          ? { ...g, items: g.items.filter((_, itemI) => itemI !== itemIndex) }
          : g
      ),
    }));
  };

  const addRam = () => {
    if (!ramValue.trim()) {
      showReviewToast("Enter RAM / Memory value", 8000, "error");
      return;
    }
    if (formData.ram.some((item) => item.toLowerCase() === ramValue.trim().toLowerCase())) {
      showReviewToast("This RAM / Memory is already added", 8000, "error");
      return;
    }
    setFormData((prev) => ({ ...prev, ram: [...prev.ram, ramValue.trim()] }));
    setRamValue("");
  };

  const removeRam = (index) => {
    setFormData((prev) => ({
      ...prev,
      ram: prev.ram.filter((_, i) => i !== index),
    }));
  };

  // ==============================
  // VARIANTS
  // ==============================
  const addVariant = () => {
    if (!variantColorName) {
      showReviewToast("Select a color for this variant", 8000, "error");
      return;
    }
    if (!variantRam.trim()) {
      showReviewToast("Enter RAM for this variant", 8000, "error");
      return;
    }
    if (!variantStorage.trim()) {
      showReviewToast("Enter storage for this variant", 8000, "error");
      return;
    }
    if (variantStock === "" || Number(variantStock) < 0) {
      showReviewToast("Enter a valid stock quantity", 8000, "error");
      return;
    }
    if (!variantPrice || Number(variantPrice) <= 0) {
      showReviewToast("Enter a valid price for this variant", 8000, "error");
      return;
    }
    if (variantCostPrice !== "" && Number(variantCostPrice) < 0) {
      showReviewToast("Enter a valid cost price for this variant", 8000, "error");
      return;
    }
    if (!variantSku.trim()) {
      showReviewToast("Enter a SKU for this variant", 8000, "error");
      return;
    }
    const skuTaken = formData.variants.some(
      (v) => v.sku?.trim().toLowerCase() === variantSku.trim().toLowerCase()
    );
    if (skuTaken) {
      showReviewToast("This SKU is already used by another variant", 8000, "error");
      return;
    }
    const selectedColor = formData.colors.find(
      (c) => c.name.trim().toLowerCase() === variantColorName.trim().toLowerCase()
    );
    if (!selectedColor) {
      showReviewToast("Selected color was not found", 8000, "error");
      return;
    }
    const newVariant = {
      color: { name: selectedColor.name, code: selectedColor.code || "#000000" },
      variantName: variantName.trim(),
      region: variantRegion.trim(),
      ram: variantRam.trim(),
      storage: variantStorage.trim(),
      stock: Number(variantStock),
      costPrice: variantCostPrice === "" ? 0 : Number(variantCostPrice),
      price: Number(variantPrice),
      sku: variantSku.trim(),
    };
    setFormData((prev) => ({ ...prev, variants: [...prev.variants, newVariant] }));
    setVariantColorName("");
    setVariantName("");
    setVariantRegion("");
    setVariantRam("");
    setVariantStorage("");
    setVariantStock("");
    setVariantPrice("");
    setVariantCostPrice("");
    setVariantSku("");
  };

  const removeVariant = (index) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }));
  };

  // ==============================
  // RESET
  // ==============================
  const resetForm = () => {
    setFormData(initialFormData);
    setImagePreviews([]);
    setSubCategories([]);
    setChildCategories([]);
    setColorName("");
    setColorCode("#000000");
    setSize("");
    setNewSpecCategory("");
    setColorImage(null);
    setColorImagePreview("");
    setVariantColorName("");
    setVariantName("");
    setVariantRegion("");
    setVariantRam("");
    setVariantStorage("");
    setVariantStock("");
    setVariantPrice("");
    setVariantCostPrice("");
    setVariantSku("");
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  // ==============================
  // SUBMIT
  // ==============================
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.images || formData.images.length === 0) {
      showReviewToast("Choose at least one product image", 8000, "error");
      return;
    }
    const rating = parseFloat(formData.rating);
    if (Number.isNaN(rating) || rating < 0 || rating > 5) {
      showReviewToast("Rating must be between 0 and 5", 8000, "error");
      return;
    }
    if (
      formData.discountPrice &&
      parseFloat(formData.discountPrice) >= parseFloat(formData.price)
    ) {
      showReviewToast("Discount price must be lower than price", 8000, "error");
      return;
    }

    const emptyGroup = formData.specificationGroups.find((group) => group.items.length === 0);
    if (emptyGroup) {
      showReviewToast(
        `Add at least one row to "${emptyGroup.category}" or remove the category`,
        8000,
        "error"
      );
      return;
    }

    try {
      setLoading(true);
      const data = new FormData();

      data.append("name", formData.name);
      data.append("slug", formData.slug);
      data.append("description", formData.description);

      const sectionsMetadata = formData.descriptionSections.map((section, index) => ({
        title: section.title,
        description: section.description,
        imageIndex: section.imageFile ? index : null,
      }));
      data.append("descriptionSections", JSON.stringify(sectionsMetadata));
      formData.descriptionSections.forEach((section) => {
        if (section.imageFile) data.append("descriptionSectionImages", section.imageFile);
      });

      data.append("shortDescription", formData.shortDescription);
      data.append("category", formData.category);
      data.append("subCategory", formData.subCategory);
      data.append("childCategory", formData.childCategory);
      data.append("subChildCategory", formData.subChildCategory);
      data.append("brand", formData.brand);
      data.append("price", formData.price);
      data.append("costPrice", formData.costPrice);
      data.append("discountPrice", formData.discountPrice || "");
      data.append("discountPercentage", formData.discountPercentage || "");
      data.append("stock", formData.stock);
      data.append("sku", formData.sku);
      data.append("additionalCategories", JSON.stringify(formData.additionalCategories || []));

      const colorsWithoutFiles = formData.colors.map((c) => ({ name: c.name, code: c.code }));
      data.append("colors", JSON.stringify(colorsWithoutFiles));
      formData.colors.forEach((color) => {
        if (color.imageFile) data.append("colorImages", color.imageFile);
      });

      data.append("sizes", JSON.stringify(formData.sizes));
      data.append("ram", JSON.stringify(formData.ram));
      data.append("specifications", JSON.stringify(formData.specifications));
      data.append("specificationGroups", JSON.stringify(formData.specificationGroups));
      data.append("variants", JSON.stringify(formData.variants));
      data.append("rating", String(rating));
      PRODUCT_FLAGS.forEach(({ name }) => {
        data.append(name, String(Boolean(formData[name])));
      });
      data.append("metaTitle", formData.metaTitle);
      data.append("metaDescription", formData.metaDescription);
      data.append("keyFeatures", JSON.stringify(formData.keyFeatures));

      formData.images.forEach((image) => data.append("images", image));

      const response = await authFetch(PRODUCT_BASE, {
        method: "POST",
        body: data,
      });

      const text = await response.text();
      let result;
      try {
        result = JSON.parse(text);
      } catch {
        result = { success: false, message: text || "Invalid server response" };
      }

      if (!response.ok) throw new Error(result.message || "Could not add product");

      showReviewToast("Product added successfully", 8000, "success");
      resetForm();
    } catch (error) {
      console.error("Add product error:", error);
      showReviewToast(error.message || "Something went wrong", 8000, "error");
    } finally {
      setLoading(false);
    }
  };

  // ==============================
  // CATEGORY HANDLERS (ADD)
  // ==============================
  const handleCategoryImageChange = (e, level) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showReviewToast("Only image files are allowed", 8000, "error");
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    if (level === "main") {
      setNewCategoryImage(file);
      setNewCategoryImagePreview(previewUrl);
    } else if (level === "sub") {
      setNewSubCategoryImage(file);
      setNewSubCategoryImagePreview(previewUrl);
    } else if (level === "child") {
      setNewChildCategoryImage(file);
      setNewChildCategoryImagePreview(previewUrl);
    } else if (level === "subChild") {
      setNewSubChildCategoryImage(file);
      setNewSubChildCategoryImagePreview(previewUrl);
    }
    e.target.value = "";
  };

  const clearCategoryImage = (level) => {
    if (level === "main") {
      if (newCategoryImagePreview) URL.revokeObjectURL(newCategoryImagePreview);
      setNewCategoryImage(null);
      setNewCategoryImagePreview("");
    } else if (level === "sub") {
      if (newSubCategoryImagePreview) URL.revokeObjectURL(newSubCategoryImagePreview);
      setNewSubCategoryImage(null);
      setNewSubCategoryImagePreview("");
    } else if (level === "child") {
      if (newChildCategoryImagePreview) URL.revokeObjectURL(newChildCategoryImagePreview);
      setNewChildCategoryImage(null);
      setNewChildCategoryImagePreview("");
    } else if (level === "subChild") {
      if (newSubChildCategoryImagePreview) URL.revokeObjectURL(newSubChildCategoryImagePreview);
      setNewSubChildCategoryImage(null);
      setNewSubChildCategoryImagePreview("");
    }
  };

  const handleCategoryBannerChange = (e, level) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showReviewToast("Only image files are allowed", 8000, "error");
      e.target.value = "";
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    const config = {
      main: [setNewCategoryBannerImage, setNewCategoryBannerPreview, newCategoryBannerPreview],
      sub: [setNewSubCategoryBannerImage, setNewSubCategoryBannerPreview, newSubCategoryBannerPreview],
      child: [setNewChildCategoryBannerImage, setNewChildCategoryBannerPreview, newChildCategoryBannerPreview],
      subChild: [
        setNewSubChildCategoryBannerImage,
        setNewSubChildCategoryBannerPreview,
        newSubChildCategoryBannerPreview,
      ],
    }[level];
    if (!config) {
      URL.revokeObjectURL(previewUrl);
      return;
    }
    if (config[2]) URL.revokeObjectURL(config[2]);
    config[0](file);
    config[1](previewUrl);
    e.target.value = "";
  };

  const clearCategoryBanner = (level) => {
    const config = {
      main: [setNewCategoryBannerImage, setNewCategoryBannerPreview, newCategoryBannerPreview],
      sub: [setNewSubCategoryBannerImage, setNewSubCategoryBannerPreview, newSubCategoryBannerPreview],
      child: [setNewChildCategoryBannerImage, setNewChildCategoryBannerPreview, newChildCategoryBannerPreview],
      subChild: [
        setNewSubChildCategoryBannerImage,
        setNewSubChildCategoryBannerPreview,
        newSubChildCategoryBannerPreview,
      ],
    }[level];
    if (!config) return;
    if (config[2]) URL.revokeObjectURL(config[2]);
    config[0](null);
    config[1]("");
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      showReviewToast("Enter a main category name", 8000, "error");
      return;
    }
    try {
      setCategoryAdding(true);
      const formDataToSend = new FormData();
      formDataToSend.append("name", newCategoryName.trim());
      if (newCategoryImage) formDataToSend.append("image", newCategoryImage);
      if (newCategoryBannerImage) formDataToSend.append("bannerImages", newCategoryBannerImage);

      const response = await authFetch(CATEGORY_API.main, {
        method: "POST",
        body: formDataToSend,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Could not add main category");
      const created = pickCreated(data);
      if (!created?._id) throw new Error("Invalid category response");

      const newCategory = { ...created, subCategories: [] };
      setCategories((prev) => [...prev, newCategory]);
      setFormData((prev) => ({
        ...prev,
        category: newCategory._id,
        subCategory: "",
        childCategory: "",
        subChildCategory: "",
      }));
      setNewCategoryName("");
      clearCategoryImage("main");
      clearCategoryBanner("main");
      setShowCategoryModal(false);
    } catch (error) {
      console.error(error);
      showReviewToast(error.message || "Could not add main category", 8000, "error");
    } finally {
      setCategoryAdding(false);
    }
  };

  const handleAddSubCategory = async () => {
    if (!formData.category) {
      showReviewToast("Select a main category first", 8000, "error");
      return;
    }
    if (!newSubCategoryName.trim()) {
      showReviewToast("Enter a sub category name", 8000, "error");
      return;
    }
    try {
      setSubCategoryAdding(true);
      const formDataToSend = new FormData();
      formDataToSend.append("name", newSubCategoryName.trim());
      formDataToSend.append("mainCategory", formData.category);
      if (newSubCategoryImage) formDataToSend.append("image", newSubCategoryImage);
      if (newSubCategoryBannerImage) formDataToSend.append("bannerImages", newSubCategoryBannerImage);

      const response = await authFetch(CATEGORY_API.sub, {
        method: "POST",
        body: formDataToSend,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Could not add sub category");
      const created = pickCreated(data);
      if (!created?._id) throw new Error("Invalid sub category response");

      const newSubCategory = { ...created, children: [] };
      setCategories((prev) =>
        prev.map((main) =>
          main._id === formData.category
            ? { ...main, subCategories: [...(main.subCategories || []), newSubCategory] }
            : main
        )
      );
      setFormData((prev) => ({
        ...prev,
        subCategory: newSubCategory._id,
        childCategory: "",
        subChildCategory: "",
      }));
      setNewSubCategoryName("");
      clearCategoryImage("sub");
      clearCategoryBanner("sub");
      setShowSubCategoryModal(false);
    } catch (error) {
      console.error(error);
      showReviewToast(error.message || "Could not add sub category", 8000, "error");
    } finally {
      setSubCategoryAdding(false);
    }
  };

  const handleAddChildCategory = async () => {
    if (!formData.subCategory) {
      showReviewToast("Select a sub category first", 8000, "error");
      return;
    }
    if (!newChildCategoryName.trim()) {
      showReviewToast("Enter a child category name", 8000, "error");
      return;
    }
    try {
      setChildCategoryAdding(true);
      const formDataToSend = new FormData();
      formDataToSend.append("name", newChildCategoryName.trim());
      formDataToSend.append("subCategory", formData.subCategory);
      if (newChildCategoryImage) formDataToSend.append("image", newChildCategoryImage);
      if (newChildCategoryBannerImage) formDataToSend.append("bannerImages", newChildCategoryBannerImage);

      const response = await authFetch(CATEGORY_API.child, {
        method: "POST",
        body: formDataToSend,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Could not add child category");
      const created = pickCreated(data);
      if (!created?._id) throw new Error("Invalid child category response");

      const newChildCategory = { ...created, subChildren: [] };
      setCategories((prev) =>
        prev.map((main) => {
          if (main._id !== formData.category) return main;
          return {
            ...main,
            subCategories: (main.subCategories || []).map((sub) =>
              sub._id === formData.subCategory
                ? { ...sub, children: [...getChildren(sub), newChildCategory] }
                : sub
            ),
          };
        })
      );
      setFormData((prev) => ({
        ...prev,
        childCategory: newChildCategory._id,
        subChildCategory: "",
      }));
      setNewChildCategoryName("");
      clearCategoryImage("child");
      clearCategoryBanner("child");
      setShowChildCategoryModal(false);
    } catch (error) {
      console.error(error);
      showReviewToast(error.message || "Could not add child category", 8000, "error");
    } finally {
      setChildCategoryAdding(false);
    }
  };

  const handleAddSubChildCategory = async () => {
    if (!formData.childCategory) {
      showReviewToast("Select a child category first", 8000, "error");
      return;
    }
    if (!newSubChildCategoryName.trim()) {
      showReviewToast("Enter a sub child category name", 8000, "error");
      return;
    }
    try {
      setSubChildCategoryAdding(true);
      const formDataToSend = new FormData();
      formDataToSend.append("name", newSubChildCategoryName.trim());
      formDataToSend.append("childCategory", formData.childCategory);
      if (newSubChildCategoryImage) formDataToSend.append("image", newSubChildCategoryImage);
      if (newSubChildCategoryBannerImage)
        formDataToSend.append("bannerImages", newSubChildCategoryBannerImage);

      const response = await authFetch(CATEGORY_API.subChild, {
        method: "POST",
        body: formDataToSend,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Could not add sub child category");
      const created = pickCreated(data);
      if (!created?._id) throw new Error("Invalid sub child category response");

      const newSubChildCategory = { ...created };
      setCategories((prev) =>
        prev.map((main) => {
          if (main._id !== formData.category) return main;
          return {
            ...main,
            subCategories: (main.subCategories || []).map((sub) => {
              if (sub._id !== formData.subCategory) return sub;
              return {
                ...sub,
                children: getChildren(sub).map((child) =>
                  child._id === formData.childCategory
                    ? {
                        ...child,
                        subChildren: [...getSubChildren(child), newSubChildCategory],
                      }
                    : child
                ),
              };
            }),
          };
        })
      );
      setFormData((prev) => ({ ...prev, subChildCategory: newSubChildCategory._id }));
      setNewSubChildCategoryName("");
      clearCategoryImage("subChild");
      clearCategoryBanner("subChild");
      setShowSubChildCategoryModal(false);
    } catch (error) {
      console.error(error);
      showReviewToast(error.message || "Could not add sub child category", 8000, "error");
    } finally {
      setSubChildCategoryAdding(false);
    }
  };

  // ==============================
  // CATEGORY HANDLERS (EDIT)
  // ==============================
  const getSelectedCategoryItem = (level) => {
    if (level === "main") return categories.find((c) => c._id === formData.category);
    if (level === "sub") return subCategories.find((s) => s._id === formData.subCategory);
    if (level === "child") return childCategories.find((c) => c._id === formData.childCategory);
    if (level === "subChild")
      return subChildCategories.find((s) => s._id === formData.subChildCategory);
    return null;
  };

  const revokeIfBlob = (url) => {
    if (typeof url === "string" && url.startsWith("blob:")) URL.revokeObjectURL(url);
  };

  const openEditModal = (level) => {
    const item = getSelectedCategoryItem(level);
    if (!item) {
      showReviewToast(`Select a ${CATEGORY_LEVELS[level].label.toLowerCase()} first`, 8000, "error");
      return;
    }
    setEditLevel(level);
    setEditForm({
      name: item.name || "",
      slug: item.slug || "",
      description: item.description || "",
      sortOrder: String(item.sortOrder ?? 0),
    });
    setEditImage(null);
    setEditImagePreview(item.image || "");
    setEditOriginalImage(item.image || "");
    setEditBannerImage(null);
    setEditBannerPreview(item.bannerImage || "");
    setEditOriginalBanner(item.bannerImage || "");
  };

  const closeEditModal = () => {
    revokeIfBlob(editImagePreview);
    revokeIfBlob(editBannerPreview);
    setEditLevel(null);
    setEditForm(initialEditForm);
    setEditImage(null);
    setEditImagePreview("");
    setEditOriginalImage("");
    setEditBannerImage(null);
    setEditBannerPreview("");
    setEditOriginalBanner("");
  };

  const handleEditFormChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditImageChange = (e, kind) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showReviewToast("Only image files are allowed", 8000, "error");
      e.target.value = "";
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    if (kind === "image") {
      revokeIfBlob(editImagePreview);
      setEditImage(file);
      setEditImagePreview(previewUrl);
    } else {
      revokeIfBlob(editBannerPreview);
      setEditBannerImage(file);
      setEditBannerPreview(previewUrl);
    }
    e.target.value = "";
  };

  const undoEditImage = (kind) => {
    if (kind === "image") {
      revokeIfBlob(editImagePreview);
      setEditImage(null);
      setEditImagePreview(editOriginalImage);
    } else {
      revokeIfBlob(editBannerPreview);
      setEditBannerImage(null);
      setEditBannerPreview(editOriginalBanner);
    }
  };

  const handleUpdateCategory = async () => {
    if (!editLevel) return;
    const config = CATEGORY_LEVELS[editLevel];
    const item = getSelectedCategoryItem(editLevel);

    if (!item?._id) {
      showReviewToast("Category not found", 8000, "error");
      return;
    }
    if (!editForm.name.trim()) {
      showReviewToast(`Enter a ${config.label.toLowerCase()} name`, 8000, "error");
      return;
    }

    try {
      setEditSaving(true);
      const body = new FormData();
      body.append("name", editForm.name.trim());
      body.append("slug", editForm.slug.trim() || slugify(editForm.name));
      body.append("description", editForm.description || "");
      body.append("sortOrder", editForm.sortOrder === "" ? "0" : editForm.sortOrder);
      if (editImage) body.append("image", editImage);
      if (editBannerImage) body.append("bannerImages", editBannerImage);

      const response = await authFetch(`${CATEGORY_BASE}/${config.path}/${item._id}`, {
        method: "PUT",
        body,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || `Could not update ${config.label.toLowerCase()}`);

      const updated = pickCreated(data) || {};
      // শুধু এই field গুলোই মার্জ করা হচ্ছে, যাতে children এর তালিকা নষ্ট না হয়
      const patch = {
        name: updated.name ?? editForm.name.trim(),
        slug: updated.slug ?? editForm.slug.trim(),
        description: updated.description ?? editForm.description,
        sortOrder: updated.sortOrder ?? Number(editForm.sortOrder || 0),
        image: updated.image ?? item.image,
        bannerImage: updated.bannerImage ?? item.bannerImage,
        bannerPublicId: updated.bannerPublicId ?? item.bannerPublicId,
      };

      setCategories((prev) => updateNodeInTree(prev, item._id, patch));
      showReviewToast(`${config.label} updated successfully`, 8000, "success");
      closeEditModal();
    } catch (error) {
      console.error(error);
      showReviewToast(error.message || "Could not update category", 8000, "error");
    } finally {
      setEditSaving(false);
    }
  };

  // ==============================
  // CATEGORY HANDLERS (DELETE)
  // ==============================
  const openDeleteModal = (level) => {
    const item = getSelectedCategoryItem(level);
    if (!item) {
      showReviewToast(`Select a ${CATEGORY_LEVELS[level].label.toLowerCase()} first`, 8000, "error");
      return;
    }
    setDeleteTarget({
      level,
      id: item._id,
      name: item.name,
      descendants: countDescendants(item, level),
    });
  };

  const handleDeleteCategory = async () => {
    if (!deleteTarget) return;
    const { level, id } = deleteTarget;
    const config = CATEGORY_LEVELS[level];

    try {
      setDeleting(true);
      const response = await authFetch(`${CATEGORY_BASE}/${config.path}/${id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || `Could not delete ${config.label.toLowerCase()}`);

      setCategories((prev) => removeNodeFromTree(prev, id));

      setFormData((prev) => {
        const updated = {
          ...prev,
          additionalCategories: (prev.additionalCategories || []).filter((cid) => cid !== id),
        };
        if (level === "main") {
          updated.category = "";
          updated.subCategory = "";
          updated.childCategory = "";
          updated.subChildCategory = "";
        } else if (level === "sub") {
          updated.subCategory = "";
          updated.childCategory = "";
          updated.subChildCategory = "";
        } else if (level === "child") {
          updated.childCategory = "";
          updated.subChildCategory = "";
        } else if (level === "subChild") {
          updated.subChildCategory = "";
        }
        return updated;
      });

      showReviewToast(`${config.label} deleted successfully`, 8000, "success");
      setDeleteTarget(null);
    } catch (error) {
      console.error(error);
      showReviewToast(error.message || "Could not delete category", 8000, "error");
    } finally {
      setDeleting(false);
    }
  };

  const selectedCategoryName =
    categories.find((c) => c._id === formData.category)?.name || "—";
  const selectedSubCategoryName =
    subCategories.find((s) => s._id === formData.subCategory)?.name || "—";
  const selectedChildCategoryName =
    childCategories.find((c) => c._id === formData.childCategory)?.name || "";

  // ব্র্যান্ড পেজ category-র বাইরেও কাজ করে, তাই সব category-র brand suggest করা হচ্ছে
  const brandOptions = useMemo(() => collectBrands(categories), [categories]);
  const brandSlugPreview = toBrandSlug(formData.brand);
  const brandIsKnown = brandOptions.some((b) => b.slug === brandSlugPreview);

  // লিস্টের কোনো ব্র্যান্ডের সাথে slug মিলে গেলে বানান/কেস লিস্টের মতো করে দেয়
  // ("oneplus" -> "OnePlus"), যাতে একই ব্র্যান্ড দুই বানানে সেভ না হয়
  const handleBrandBlur = () => {
    const typed = formData.brand.trim();
    if (!typed) return;

    const match = brandOptions.find((b) => b.slug === toBrandSlug(typed));
    setFormData((prev) => ({ ...prev, brand: match ? match.name : typed }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <Toaster
        position="top-center"
        toastOptions={{
          style: { padding: 0, background: "transparent", boxShadow: "none" },
        }}
      />

      <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            Add New Product
          </h1>
          <p className="mt-2 text-slate-500">
            Create a premium product listing for your store
          </p>
        </div>

        <form id="product-form" onSubmit={handleSubmit} className="space-y-6 pb-28">
          {/* ================= BASIC INFORMATION ================= */}
          <Section title="Basic Information" subtitle="Product name, description & details">
            <div className="grid gap-5 md:grid-cols-2">
              <Input
                label="Product Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter product name"
                required
              />
              <Input
                label="Slug"
                name="slug"
                value={formData.slug}
                onChange={handleChange}
                placeholder="product-slug"
                required
              />

              {/* Description Builder */}
              <div className="md:col-span-2">
                <div className="mb-4">
                  <h3 className="text-base font-semibold text-slate-800">
                    Product Description Builder
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Add headings, rich text and images for each section
                  </p>
                </div>

                <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Section Heading
                    </label>
                    <input
                      type="text"
                      value={sectionTitle}
                      onChange={(e) => setSectionTitle(e.target.value)}
                      placeholder="e.g. Pro Camera System"
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Section Description
                    </label>
                    <RichTextEditor value={sectionDescription} onChange={setSectionDescription} />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Section Image (Optional)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSectionImageChange}
                      className="w-full rounded-xl border border-dashed border-slate-300 bg-white p-3 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
                    />
                    {sectionImagePreview && (
                      <div className="mt-3">
                        <img
                          src={sectionImagePreview}
                          alt="Section preview"
                          className="h-48 w-full rounded-xl bg-white object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(sectionImagePreview);
                            setSectionImage(null);
                            setSectionImagePreview("");
                          }}
                          className="mt-2 text-sm font-medium text-red-600 hover:text-red-700"
                        >
                          Remove image
                        </button>
                      </div>
                    )}
                  </div>

                  <button type="button" onClick={addDescriptionSection} className="btn-primary">
                    + Add Description Section
                  </button>
                </div>

                {/* Added Sections */}
                <div className="mt-5 space-y-4">
                  {formData.descriptionSections.map((section, index) => (
                    <div
                      key={index}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="text-lg font-semibold text-slate-900">
                          {index + 1}. {section.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() => removeDescriptionSection(index)}
                          className="text-sm font-medium text-red-600 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>
                      <div
                        className="product-description-content mt-3 text-sm leading-7 text-slate-600"
                        dangerouslySetInnerHTML={{ __html: section.description || "" }}
                      />
                      {section.imagePreview && (
                        <img
                          src={section.imagePreview}
                          alt={section.title || "Product section"}
                          className="mt-4 max-h-72 w-full rounded-xl bg-slate-50 object-contain"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Short Description
                </label>
                <textarea
                  name="shortDescription"
                  value={formData.shortDescription}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Short product description..."
                  className="input-field resize-none"
                />
              </div>
            </div>
          </Section>

          {/* ================= CATEGORY & BRAND ================= */}
          <Section
            title="Category & Brand"
            subtitle="Organize your product hierarchy — add, edit or delete categories"
          >
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {/* Main Category */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Category
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                  disabled={categoriesLoading}
                  className="input-field"
                >
                  <option value="">
                    {categoriesLoading
                      ? "Loading..."
                      : categories.length === 0
                        ? "No category yet"
                        : "Select category"}
                  </option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <CategoryActions
                  canAdd
                  canModify={Boolean(formData.category)}
                  onAdd={() => setShowCategoryModal(true)}
                  onEdit={() => openEditModal("main")}
                  onDelete={() => openDeleteModal("main")}
                />
                {categoriesError && (
                  <p className="mt-2 text-sm text-red-600">
                    {categoriesError}{" "}
                    <button type="button" onClick={loadCategories} className="font-semibold underline">
                      Try again
                    </button>
                  </p>
                )}
              </div>

              {/* Sub Category */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Sub Category
                </label>
                <select
                  name="subCategory"
                  value={formData.subCategory}
                  onChange={handleChange}
                  disabled={!formData.category}
                  className="input-field"
                >
                  <option value="">
                    {!formData.category
                      ? "Select category first"
                      : subCategories.length === 0
                        ? "No sub category yet"
                        : "Select sub category"}
                  </option>
                  {subCategories.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <CategoryActions
                  canAdd={Boolean(formData.category)}
                  canModify={Boolean(formData.subCategory)}
                  onAdd={() => setShowSubCategoryModal(true)}
                  onEdit={() => openEditModal("sub")}
                  onDelete={() => openDeleteModal("sub")}
                />
              </div>

              {/* Child Category */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Child Category
                </label>
                <select
                  name="childCategory"
                  value={formData.childCategory}
                  onChange={handleChange}
                  disabled={!formData.subCategory}
                  className="input-field"
                >
                  <option value="">
                    {!formData.subCategory
                      ? "Select sub category first"
                      : childCategories.length === 0
                        ? "No child category yet"
                        : "Select child category"}
                  </option>
                  {childCategories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <CategoryActions
                  canAdd={Boolean(formData.subCategory)}
                  canModify={Boolean(formData.childCategory)}
                  onAdd={() => setShowChildCategoryModal(true)}
                  onEdit={() => openEditModal("child")}
                  onDelete={() => openDeleteModal("child")}
                />
              </div>

              {/* Sub Child Category */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Sub Child Category
                </label>
                <select
                  name="subChildCategory"
                  value={formData.subChildCategory}
                  onChange={handleChange}
                  disabled={!formData.childCategory}
                  className="input-field"
                >
                  <option value="">
                    {!formData.childCategory
                      ? "Select child category first"
                      : subChildCategories.length === 0
                        ? "No sub child yet"
                        : "Select sub child category"}
                  </option>
                  {subChildCategories.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <CategoryActions
                  canAdd={Boolean(formData.childCategory)}
                  canModify={Boolean(formData.subChildCategory)}
                  onAdd={() => setShowSubChildCategoryModal(true)}
                  onEdit={() => openEditModal("subChild")}
                  onDelete={() => openDeleteModal("subChild")}
                />
              </div>
            </div>

            <div className="mt-5 max-w-md">
              <Input
                label="Brand"
                name="brand"
                value={formData.brand}
                onChange={handleChange}
                onBlur={handleBrandBlur}
                list="brand-options"
                autoComplete="off"
                placeholder="Apple"
              />
              <datalist id="brand-options">
                {brandOptions.map((b) => (
                  <option key={b.slug} value={b.name} />
                ))}
              </datalist>

              {brandSlugPreview && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Brand slug:{" "}
                  <span className="font-semibold text-slate-700">{brandSlugPreview}</span>
                  {brandOptions.length > 0 && !brandIsKnown && (
                    <span className="ml-1 text-amber-600">
                      · এই ব্র্যান্ড Brand list এ নেই, বানান ঠিক আছে কি না দেখো
                    </span>
                  )}
                </p>
              )}
            </div>

            {/* Additional Categories */}
            <div className="mt-8 border-t border-slate-200 pt-6">
              <h3 className="text-base font-semibold text-slate-800">Additional Categories</h3>
              <p className="mt-1 text-sm text-slate-500">
                Select other main categories where this product should also appear
              </p>

              {categories.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No categories available.</p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {categories
                    .filter((c) => c._id !== formData.category)
                    .map((category) => {
                      const checked = (formData.additionalCategories || []).includes(category._id);
                      return (
                        <label
                          key={category._id}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${
                            checked
                              ? "border-indigo-500 bg-indigo-50"
                              : "border-slate-200 bg-white hover:border-indigo-300"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setFormData((prev) => {
                                const current = prev.additionalCategories || [];
                                if (e.target.checked) {
                                  if (current.includes(category._id)) return prev;
                                  return {
                                    ...prev,
                                    additionalCategories: [...current, category._id],
                                  };
                                }
                                return {
                                  ...prev,
                                  additionalCategories: current.filter((id) => id !== category._id),
                                };
                              });
                            }}
                            className="h-4 w-4 accent-indigo-600"
                          />
                          <span className="text-sm font-medium text-slate-700">{category.name}</span>
                        </label>
                      );
                    })}
                </div>
              )}

              {formData.additionalCategories?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {formData.additionalCategories.map((id) => {
                    const cat = categories.find((c) => c._id === id);
                    if (!cat) return null;
                    return (
                      <span
                        key={id}
                        className="rounded-full bg-indigo-100 px-3 py-1 text-sm font-medium text-indigo-700"
                      >
                        {cat.name}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </Section>

          {/* ================= PRICING ================= */}
          <Section title="Pricing & Inventory" subtitle="Set price, discount and stock">
            <div className="grid gap-5 md:grid-cols-3 lg:grid-cols-5">
              <Input
                label="Price"
                name="price"
                type="number"
                value={formData.price}
                onChange={handleChange}
                placeholder="1000"
                required
                min="0"
                step="0.01"
              />
              <Input
                label="Discount Price"
                name="discountPrice"
                type="number"
                value={formData.discountPrice}
                onChange={handleChange}
                placeholder="900"
                min="0"
                step="0.01"
              />
              <Input
                label="CostPrice"
                name="costPrice"
                type="number"
                value={formData.costPrice}
                onChange={handleChange}
                placeholder="900"
                min="0"
                step="0.01"
              />
              <Input
                label="Discount %"
                name="discountPercentage"
                type="number"
                value={formData.discountPercentage}
                onChange={handleChange}
                placeholder="10"
                readOnly
              />
              <Input
                label="Stock"
                name="stock"
                type="number"
                value={formData.stock}
                onChange={handleChange}
                placeholder="50"
                required
                min="0"
              />
              <Input
                label="SKU"
                name="sku"
                value={formData.sku}
                onChange={handleChange}
                placeholder="SKU-001"
              />
            </div>
          </Section>

          {/* ================= GALLERY ================= */}
          <Section title="Product Gallery" subtitle="Upload multiple product images">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
              className="w-full cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-sm transition hover:border-indigo-400 hover:bg-indigo-50/30 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white"
            />

            {imagePreviews.length > 0 ? (
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {imagePreviews.map((image, index) => (
                  <div
                    key={`${image.file.name}-${index}`}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    <img
                      src={image.url}
                      alt={`Product ${index + 1}`}
                      className="h-40 w-full object-cover"
                    />
                    {index === 0 && (
                      <span className="absolute left-2 top-2 rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white">
                        Main
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-red-500 text-lg font-bold text-white opacity-90 transition hover:bg-red-600"
                    >
                      ×
                    </button>
                    <div className="p-2">
                      <p className="truncate text-xs text-slate-500">{image.file.name}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
                <p className="text-sm font-medium text-slate-600">No images selected</p>
                <p className="mt-1 text-xs text-slate-400">
                  Select multiple images to create your product gallery
                </p>
              </div>
            )}
          </Section>

          {/* ================= COLORS ================= */}
          <Section title="Colors" subtitle="Add available color options with images">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Color Name</label>
                <input
                  type="text"
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  placeholder="e.g. Burgundy"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Color Code</label>
                <div className="flex gap-3">
                  <input
                    type="color"
                    value={colorCode}
                    onChange={(e) => setColorCode(e.target.value)}
                    className="h-[46px] w-[70px] cursor-pointer rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    value={colorCode}
                    onChange={(e) => setColorCode(e.target.value)}
                    className="input-field flex-1 uppercase"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Color Image</label>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <label className="flex h-32 w-32 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-indigo-400">
                  {colorImagePreview ? (
                    <img
                      src={colorImagePreview}
                      alt="Color preview"
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <>
                      <span className="text-3xl text-slate-400">+</span>
                      <span className="mt-1 text-xs text-slate-500">Choose Image</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleColorImageChange}
                    className="hidden"
                  />
                </label>
                <div>
                  {colorImage ? (
                    <>
                      <p className="text-sm font-medium text-slate-700">{colorImage.name}</p>
                      <p className="mt-1 text-xs text-emerald-600">Image selected</p>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500">Upload the product image for this color</p>
                  )}
                </div>
              </div>
            </div>

            <button type="button" onClick={addColor} className="btn-primary mt-5">
              + Add Color
            </button>

            {formData.colors.length > 0 && (
              <div className="mt-6 space-y-3">
                <h3 className="text-sm font-semibold text-slate-700">Added Colors</h3>
                {formData.colors.map((color, index) => (
                  <div
                    key={`${color.name}-${index}`}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
                  >
                    <div className="flex items-center gap-4">
                      {color.imagePreview ? (
                        <img
                          src={color.imagePreview}
                          alt={color.name}
                          className="h-16 w-16 rounded-xl border border-slate-200 bg-white object-contain p-1"
                        />
                      ) : (
                        <div className="h-16 w-16 rounded-xl border bg-slate-50" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-5 w-5 rounded-full border"
                            style={{ backgroundColor: color.code }}
                          />
                          <span className="font-medium text-slate-800">{color.name}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{color.code}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeColor(index)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-500 hover:bg-red-100"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* ================= SIZES ================= */}
          <Section title="Sizes" subtitle="Available size options">
            <div className="flex gap-3">
              <input
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="S / M / L / XL"
                className="input-field flex-1"
              />
              <button type="button" onClick={addSize} className="btn-primary">
                Add size
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {formData.sizes.map((item, index) => (
                <div
                  key={`${item}-${index}`}
                  className="flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => removeSize(index)}
                    className="text-red-500 hover:text-red-700"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </Section>

          {/* ================= SPECIFICATIONS ================= */}
          <Section
            title="Specifications"
            subtitle="Group specifications by category (Body, Display, Memory, Main Camera...) — each category has its own name / value rows"
          >
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
              <h3 className="mb-1 text-base font-semibold text-slate-800">Memory / RAM</h3>
              <p className="mb-4 text-sm text-slate-500">You can add multiple memory variants</p>
              <div className="flex flex-col gap-3 md:flex-row">
                <input
                  value={ramValue}
                  onChange={(e) => setRamValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addRam();
                    }
                  }}
                  placeholder="e.g. 256GB / 12GB RAM"
                  className="input-field flex-1"
                />
                <button type="button" onClick={addRam} className="btn-dark">
                  + Add Memory
                </button>
              </div>
              {formData.ram.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {formData.ram.map((item, index) => (
                    <div
                      key={`${item}-${index}`}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => removeRam(index)}
                        className="font-bold text-red-500 hover:text-red-700"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add category */}
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
              <h3 className="mb-1 text-base font-semibold text-slate-800">
                Add Specification Category
              </h3>
              <p className="mb-4 text-sm text-slate-500">
                First create a category, then add its name / value rows below it.
              </p>
              <div className="flex flex-col gap-3 md:flex-row">
                <input
                  list="spec-category-options"
                  value={newSpecCategory}
                  onChange={(e) => setNewSpecCategory(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSpecGroup();
                    }
                  }}
                  placeholder="e.g. Memory"
                  className="input-field flex-1"
                />
                <datalist id="spec-category-options">
                  {SPEC_CATEGORY_SUGGESTIONS.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                <button type="button" onClick={addSpecGroup} className="btn-primary">
                  + Add Category
                </button>
              </div>
            </div>

            {/* Added categories */}
            {formData.specificationGroups.length > 0 && (
              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-800">Specification Categories</h3>
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
                    {formData.specificationGroups.length} categories
                  </span>
                </div>
                <div className="space-y-4">
                  {formData.specificationGroups.map((group, groupIndex) => (
                    <SpecGroupEditor
                      key={group.category.toLowerCase()}
                      group={group}
                      index={groupIndex}
                      total={formData.specificationGroups.length}
                      onMove={(direction) => moveSpecGroup(groupIndex, direction)}
                      onRemoveGroup={() => removeSpecGroup(groupIndex)}
                      onAddItem={(key, value) => addSpecItem(groupIndex, key, value)}
                      onRemoveItem={(itemIndex) => removeSpecItem(groupIndex, itemIndex)}
                    />
                  ))}
                </div>
              </div>
            )}
          </Section>

          {/* ================= KEY FEATURES ================= */}
          <Section title="Key Features" subtitle="Main highlights shown on the product page">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={keyFeatureInput}
                onChange={(e) => setKeyFeatureInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addKeyFeature();
                  }
                }}
                placeholder="e.g. AMD Ryzen 5 PRO 5650GE Processor"
                className="input-field flex-1"
              />
              <button type="button" onClick={addKeyFeature} className="btn-primary">
                + Add Feature
              </button>
            </div>

            {formData.keyFeatures.length > 0 && (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 font-semibold text-slate-800">
                  Added Key Features ({formData.keyFeatures.length})
                </h3>
                <ul className="space-y-3">
                  {formData.keyFeatures.map((feature, index) => (
                    <li key={`${feature}-${index}`} className="flex items-start gap-3">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      <span className="flex-1 text-sm text-slate-700">{feature}</span>
                      <button
                        type="button"
                        onClick={() => removeKeyFeature(index)}
                        className="text-sm font-medium text-red-500 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Section>

          {/* ================= VARIANTS ================= */}
          <Section
            title="Product Variants"
            subtitle="Combine color, RAM & storage with individual stock, cost price, price & SKU"
          >
            {formData.colors.length === 0 && (
              <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
                Add at least one color above before creating variants.
              </p>
            )}

            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
              <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Variant Name
                  </label>
                  <input
                    list="variant-name-options"
                    value={variantName}
                    onChange={(e) => setVariantName(e.target.value)}
                    placeholder="China Variant"
                    className="input-field"
                  />
                  <datalist id="variant-name-options">
                    <option value="China Variant" />
                    <option value="Global Variant" />
                    <option value="Indian Variant" />
                    <option value="Official" />
                    <option value="Unofficial" />
                  </datalist>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Region
                  </label>
                  <input
                    list="variant-region-options"
                    value={variantRegion}
                    onChange={(e) => setVariantRegion(e.target.value)}
                    placeholder="China / Global / JP"
                    className="input-field"
                  />
                  <datalist id="variant-region-options">
                    <option value="China" />
                    <option value="Global" />
                    <option value="India" />
                    <option value="Japan (JP)" />
                    <option value="USA (US)" />
                    <option value="Hong Kong (HK)" />
                  </datalist>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Color</label>
                  <select
                    value={variantColorName}
                    onChange={(e) => setVariantColorName(e.target.value)}
                    disabled={formData.colors.length === 0}
                    className="input-field"
                  >
                    <option value="">Select color</option>
                    {formData.colors.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">RAM</label>
                  <input
                    list="variant-ram-options"
                    value={variantRam}
                    onChange={(e) => setVariantRam(e.target.value)}
                    placeholder="8GB"
                    className="input-field"
                  />
                  <datalist id="variant-ram-options">
                    {formData.ram.map((item, i) => (
                      <option key={`${item}-${i}`} value={item} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Storage</label>
                  <input
                    value={variantStorage}
                    onChange={(e) => setVariantStorage(e.target.value)}
                    placeholder="256GB"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={variantStock}
                    onChange={(e) => setVariantStock(e.target.value)}
                    placeholder="5"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Cost Price
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={variantCostPrice}
                    onChange={(e) => setVariantCostPrice(e.target.value)}
                    placeholder="48000"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Price</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={variantPrice}
                    onChange={(e) => setVariantPrice(e.target.value)}
                    placeholder="55000"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">SKU</label>
                  <input
                    value={variantSku}
                    onChange={(e) => setVariantSku(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addVariant();
                      }
                    }}
                    placeholder="IQOO-BLK-8-256"
                    className="input-field"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={addVariant}
                disabled={formData.colors.length === 0}
                className="btn-primary mt-4 disabled:cursor-not-allowed disabled:opacity-50"
              >
                + Add Variant
              </button>
            </div>

            {formData.variants.length > 0 && (
              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-800">Added Variants</h3>
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
                    {formData.variants.length} variants
                  </span>
                </div>
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full min-w-[1000px] text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-medium">Variant</th>
                        <th className="px-4 py-3 font-medium">Region</th>
                        <th className="px-4 py-3 font-medium">Color</th>
                        <th className="px-4 py-3 font-medium">RAM</th>
                        <th className="px-4 py-3 font-medium">Storage</th>
                        <th className="px-4 py-3 font-medium">Stock</th>
                        <th className="px-4 py-3 font-medium">Cost Price</th>
                        <th className="px-4 py-3 font-medium">Price</th>
                        <th className="px-4 py-3 font-medium">SKU</th>
                        <th className="px-4 py-3 font-medium" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {formData.variants.map((variant, index) => (
                        <tr key={`${variant.sku}-${index}`}>
                          <td className="px-4 py-3">{variant.variantName || "—"}</td>
                          <td className="px-4 py-3">{variant.region || "—"}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-4 w-4 rounded-full border"
                                style={{ backgroundColor: variant.color.code }}
                              />
                              {variant.color.name}
                            </div>
                          </td>
                          <td className="px-4 py-3">{variant.ram}</td>
                          <td className="px-4 py-3">{variant.storage}</td>
                          <td className="px-4 py-3">
                            {variant.stock === 0 ? (
                              <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600">
                                Out of stock
                              </span>
                            ) : (
                              variant.stock
                            )}
                          </td>
                          <td className="px-4 py-3">{variant.costPrice ?? 0}</td>
                          <td className="px-4 py-3">{variant.price}</td>
                          <td className="px-4 py-3">{variant.sku}</td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => removeVariant(index)}
                              className="rounded-lg px-3 py-2 text-sm font-medium text-red-500 transition hover:bg-red-50 hover:text-red-700"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Section>

          {/* ================= STATUS + RATING ================= */}
          <Section title="Product Status & Rating">
            <div className="mb-5 max-w-xs">
              <Input
                label="Rating (0-5)"
                name="rating"
                type="number"
                value={formData.rating}
                onChange={handleChange}
                placeholder="0"
                min="0"
                max="5"
                step="0.1"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {PRODUCT_FLAGS.map(({ name, label }) => (
                <Checkbox
                  key={name}
                  name={name}
                  checked={Boolean(formData[name])}
                  onChange={handleChange}
                  label={label}
                />
              ))}
            </div>
          </Section>

          {/* ================= SEO ================= */}
          <Section title="SEO" subtitle="Search engine optimization">
            <div className="space-y-5">
              <Input
                label="Meta Title"
                name="metaTitle"
                value={formData.metaTitle}
                onChange={handleChange}
                placeholder="Product SEO title"
              />
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Meta Description
                </label>
                <textarea
                  name="metaDescription"
                  value={formData.metaDescription}
                  onChange={handleChange}
                  rows={4}
                  placeholder="SEO description..."
                  className="input-field resize-none"
                />
              </div>
            </div>
          </Section>
        </form>
      </div>

      {/* Sticky Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-4 py-4 md:px-6 lg:px-8">
          <button
            type="button"
            onClick={resetForm}
            disabled={loading}
            className="rounded-xl border border-slate-300 px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Clear form
          </button>
          <button
            type="submit"
            form="product-form"
            onClick={handleSubmit}
            disabled={loading}
            className="rounded-xl bg-slate-900 px-8 py-3 font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Adding product..." : "Add Product"}
          </button>
        </div>
      </div>

      {/* ================= ADD MODALS ================= */}
      <Modal
        open={showCategoryModal}
        title="Add Category"
        onClose={() => {
          setShowCategoryModal(false);
          setNewCategoryName("");
          clearCategoryImage("main");
          clearCategoryBanner("main");
        }}
      >
        <input
          autoFocus
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddCategory();
            }
          }}
          placeholder="Category name"
          className="input-field"
        />
        <CategoryImageUpload
          label="Category Image (optional)"
          preview={newCategoryImagePreview}
          fileName={newCategoryImage?.name}
          onChange={(e) => handleCategoryImageChange(e, "main")}
          onRemove={() => clearCategoryImage("main")}
        />
        <CategoryFileUpload
          label="Category banner image (optional)"
          fileName={newCategoryBannerImage?.name}
          preview={newCategoryBannerPreview}
          onChange={(e) => handleCategoryBannerChange(e, "main")}
          onRemove={() => clearCategoryBanner("main")}
        />
        <ModalActions
          onCancel={() => {
            setShowCategoryModal(false);
            setNewCategoryName("");
            clearCategoryImage("main");
            clearCategoryBanner("main");
          }}
          onSave={handleAddCategory}
          loading={categoryAdding}
          saveLabel="Save category"
        />
      </Modal>

      <Modal
        open={showSubCategoryModal}
        title="Add Sub Category"
        onClose={() => {
          setShowSubCategoryModal(false);
          setNewSubCategoryName("");
          clearCategoryImage("sub");
          clearCategoryBanner("sub");
        }}
      >
        <p className="mb-3 text-sm text-slate-500">
          Under <span className="font-semibold text-slate-700">{selectedCategoryName}</span>
        </p>
        <input
          autoFocus
          value={newSubCategoryName}
          onChange={(e) => setNewSubCategoryName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddSubCategory();
            }
          }}
          placeholder="Sub category name"
          className="input-field"
        />
        <CategoryImageUpload
          label="Sub Category Image (optional)"
          preview={newSubCategoryImagePreview}
          fileName={newSubCategoryImage?.name}
          onChange={(e) => handleCategoryImageChange(e, "sub")}
          onRemove={() => clearCategoryImage("sub")}
        />
        <CategoryFileUpload
          label="Sub category banner image (optional)"
          fileName={newSubCategoryBannerImage?.name}
          preview={newSubCategoryBannerPreview}
          onChange={(e) => handleCategoryBannerChange(e, "sub")}
          onRemove={() => clearCategoryBanner("sub")}
        />
        <ModalActions
          onCancel={() => {
            setShowSubCategoryModal(false);
            setNewSubCategoryName("");
            clearCategoryImage("sub");
            clearCategoryBanner("sub");
          }}
          onSave={handleAddSubCategory}
          loading={subCategoryAdding}
          saveLabel="Save sub category"
        />
      </Modal>

      <Modal
        open={showChildCategoryModal}
        title="Add Child Category"
        onClose={() => {
          setShowChildCategoryModal(false);
          setNewChildCategoryName("");
          clearCategoryImage("child");
          clearCategoryBanner("child");
        }}
      >
        <p className="mb-3 text-sm text-slate-500">
          Under{" "}
          <span className="font-semibold text-slate-700">
            {selectedCategoryName} › {selectedSubCategoryName}
          </span>
        </p>
        <input
          autoFocus
          value={newChildCategoryName}
          onChange={(e) => setNewChildCategoryName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddChildCategory();
            }
          }}
          placeholder="Child category name"
          className="input-field"
        />
        <CategoryImageUpload
          label="Child Category Image (optional)"
          preview={newChildCategoryImagePreview}
          fileName={newChildCategoryImage?.name}
          onChange={(e) => handleCategoryImageChange(e, "child")}
          onRemove={() => clearCategoryImage("child")}
        />
        <CategoryFileUpload
          label="Child category banner image (optional)"
          fileName={newChildCategoryBannerImage?.name}
          preview={newChildCategoryBannerPreview}
          onChange={(e) => handleCategoryBannerChange(e, "child")}
          onRemove={() => clearCategoryBanner("child")}
        />
        <ModalActions
          onCancel={() => {
            setShowChildCategoryModal(false);
            setNewChildCategoryName("");
            clearCategoryImage("child");
            clearCategoryBanner("child");
          }}
          onSave={handleAddChildCategory}
          loading={childCategoryAdding}
          saveLabel="Save child category"
        />
      </Modal>

      <Modal
        open={showSubChildCategoryModal}
        title="Add Sub Child Category"
        onClose={() => {
          setShowSubChildCategoryModal(false);
          setNewSubChildCategoryName("");
          clearCategoryImage("subChild");
          clearCategoryBanner("subChild");
        }}
      >
        <p className="mb-3 text-sm text-slate-500">
          Under{" "}
          <span className="font-semibold text-slate-700">
            {selectedCategoryName} › {selectedSubCategoryName} › {selectedChildCategoryName}
          </span>
        </p>
        <input
          autoFocus
          value={newSubChildCategoryName}
          onChange={(e) => setNewSubChildCategoryName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddSubChildCategory();
            }
          }}
          placeholder="Sub child category name"
          className="input-field"
        />
        <CategoryImageUpload
          label="Sub Child Category Image (optional)"
          preview={newSubChildCategoryImagePreview}
          fileName={newSubChildCategoryImage?.name}
          onChange={(e) => handleCategoryImageChange(e, "subChild")}
          onRemove={() => clearCategoryImage("subChild")}
        />
        <CategoryFileUpload
          label="Sub child category banner image (optional)"
          fileName={newSubChildCategoryBannerImage?.name}
          preview={newSubChildCategoryBannerPreview}
          onChange={(e) => handleCategoryBannerChange(e, "subChild")}
          onRemove={() => clearCategoryBanner("subChild")}
        />
        <ModalActions
          onCancel={() => {
            setShowSubChildCategoryModal(false);
            setNewSubChildCategoryName("");
            clearCategoryImage("subChild");
            clearCategoryBanner("subChild");
          }}
          onSave={handleAddSubChildCategory}
          loading={subChildCategoryAdding}
          saveLabel="Save sub child category"
        />
      </Modal>

      {/* ================= EDIT MODAL (সব level এর জন্য একটাই) ================= */}
      <Modal
        open={Boolean(editLevel)}
        title={editLevel ? `Edit ${CATEGORY_LEVELS[editLevel].label}` : "Edit Category"}
        onClose={closeEditModal}
      >
        <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Name</label>
            <input
              autoFocus
              name="name"
              value={editForm.name}
              onChange={handleEditFormChange}
              placeholder="Category name"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Slug</label>
            <input
              name="slug"
              value={editForm.slug}
              onChange={handleEditFormChange}
              placeholder="category-slug"
              className="input-field"
            />
            <p className="mt-1 text-xs text-slate-500">
              Slug বদলালে এই category এর URL বদলে যাবে।
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
            <textarea
              name="description"
              value={editForm.description}
              onChange={handleEditFormChange}
              rows={3}
              placeholder="Category description (optional)"
              className="input-field resize-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Sort Order</label>
            <input
              name="sortOrder"
              type="number"
              value={editForm.sortOrder}
              onChange={handleEditFormChange}
              className="input-field"
            />
          </div>

          <CategoryImageUpload
            label="Category Image"
            preview={editImagePreview}
            fileName={editImage?.name}
            removeLabel="Undo"
            onChange={(e) => handleEditImageChange(e, "image")}
            onRemove={() => undoEditImage("image")}
          />
          <CategoryFileUpload
            label="Category banner image"
            preview={editBannerPreview}
            fileName={editBannerImage?.name}
            removeLabel="Undo"
            onChange={(e) => handleEditImageChange(e, "banner")}
            onRemove={() => undoEditImage("banner")}
          />
        </div>

        <ModalActions
          onCancel={closeEditModal}
          onSave={handleUpdateCategory}
          loading={editSaving}
          saveLabel="Update category"
          loadingLabel="Updating..."
        />
      </Modal>

      {/* ================= DELETE CONFIRM MODAL ================= */}
      <Modal
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete ${CATEGORY_LEVELS[deleteTarget.level].label}` : "Delete"}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-slate-900">{deleteTarget?.name}</span>? This action
          cannot be undone.
        </p>
        {deleteTarget?.descendants > 0 ? (
          <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            এর ভেতরের {deleteTarget.descendants}টা category-ও একসাথে delete হয়ে যাবে।
          </p>
        ) : (
          <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-700">
            এই category এর ভেতরে আর কোনো category নেই।
          </p>
        )}
        <ModalActions
          onCancel={() => setDeleteTarget(null)}
          onSave={handleDeleteCategory}
          loading={deleting}
          saveLabel="Yes, delete"
          loadingLabel="Deleting..."
          danger
        />
      </Modal>

      {/* Global styles for consistent inputs */}
      <style jsx global>{`
        .input-field {
          width: 100%;
          border-radius: 0.75rem;
          border: 1px solid #e2e8f0;
          background: white;
          padding: 0.75rem 1rem;
          font-size: 0.875rem;
          outline: none;
          transition: all 0.15s;
        }
        .input-field:focus {
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
        }
        .input-field:disabled {
          background: #f1f5f9;
          cursor: not-allowed;
        }
        .input-field:read-only {
          background: #f8fafc;
        }
        .btn-primary {
          border-radius: 0.75rem;
          background: #4f46e5;
          padding: 0.75rem 1.5rem;
          font-weight: 600;
          color: white;
          transition: all 0.15s;
        }
        .btn-primary:hover {
          background: #4338ca;
        }
        .btn-dark {
          border-radius: 0.75rem;
          background: #0f172a;
          padding: 0.75rem 1.5rem;
          font-weight: 600;
          color: white;
          transition: all 0.15s;
        }
        .btn-dark:hover {
          background: #1e293b;
        }
      `}</style>
    </div>
  );
}

// ======================================
// REUSABLE COMPONENTS
// ======================================

// One specification category card: header + rows + "add row" inputs
function SpecGroupEditor({
  group,
  index,
  total,
  onMove,
  onRemoveGroup,
  onAddItem,
  onRemoveItem,
}) {
  const [itemKey, setItemKey] = useState("");
  const [itemValue, setItemValue] = useState("");
  const keyInputRef = useRef(null);

  const submitItem = () => {
    if (onAddItem(itemKey, itemValue)) {
      setItemKey("");
      setItemValue("");
      keyInputRef.current?.focus();
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Category header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <h4 className="font-semibold text-slate-900">{group.category}</h4>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-500 ring-1 ring-slate-200">
            {group.items.length} rows
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            title="Move up"
            className="rounded-lg px-2.5 py-1.5 text-sm text-slate-500 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-30"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            title="Move down"
            className="rounded-lg px-2.5 py-1.5 text-sm text-slate-500 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-30"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={onRemoveGroup}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-500 transition hover:bg-red-50 hover:text-red-700"
          >
            Remove category
          </button>
        </div>
      </div>

      {/* Rows */}
      {group.items.length > 0 ? (
        <div className="divide-y divide-slate-100">
          {group.items.map((item, itemIndex) => (
            <div
              key={`${item.key}-${itemIndex}`}
              className="grid grid-cols-1 md:grid-cols-[220px_1fr_auto] md:items-center"
            >
              <div className="px-4 py-3 text-sm font-medium text-slate-500">{item.key}</div>
              <div className="px-4 py-3 text-sm text-slate-800">{item.value}</div>
              <div className="px-4 py-2">
                <button
                  type="button"
                  onClick={() => onRemoveItem(itemIndex)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-red-500 transition hover:bg-red-50 hover:text-red-700"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="px-4 py-4 text-sm text-amber-600">
          No rows yet — add at least one name / value row below.
        </p>
      )}

      {/* Add row */}
      <div className="border-t border-slate-200 bg-slate-50/50 p-4">
        <div className="grid gap-3 md:grid-cols-[220px_1fr_auto]">
          <input
            ref={keyInputRef}
            value={itemKey}
            onChange={(e) => setItemKey(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submitItem();
              }
            }}
            placeholder="Name (e.g. Internal)"
            className="input-field"
          />
          <input
            value={itemValue}
            onChange={(e) => setItemValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submitItem();
              }
            }}
            placeholder="Value (e.g. 256GB 12GB RAM)"
            className="input-field"
          />
          <button type="button" onClick={submitItem} className="btn-dark">
            + Add Row
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-7">
      <div className="mb-5">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function Input({ label, name, value, onChange, placeholder, type = "text", required = false, ...rest }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        {...rest}
        className="input-field"
      />
    </div>
  );
}

function Checkbox({ name, checked, onChange, label }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={onChange}
        className="h-5 w-5 accent-indigo-600"
      />
      <span className="font-medium text-slate-700">{label}</span>
    </label>
  );
}

// select এর নিচের Add / Edit / Delete বাটন
function CategoryActions({ canAdd, canModify, onAdd, onEdit, onDelete }) {
  return (
    <div className="mt-2 flex items-center gap-4">
      <button
        type="button"
        disabled={!canAdd}
        onClick={onAdd}
        className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 disabled:cursor-not-allowed disabled:text-slate-400"
      >
        + Add
      </button>
      <button
        type="button"
        disabled={!canModify}
        onClick={onEdit}
        className="text-sm font-semibold text-emerald-600 hover:text-emerald-700 disabled:cursor-not-allowed disabled:text-slate-400"
      >
        Edit
      </button>
      <button
        type="button"
        disabled={!canModify}
        onClick={onDelete}
        className="text-sm font-semibold text-red-600 hover:text-red-700 disabled:cursor-not-allowed disabled:text-slate-400"
      >
        Delete
      </button>
    </div>
  );
}

function CategoryImageUpload({ label, preview, fileName, onChange, onRemove, removeLabel = "Remove" }) {
  return (
    <div className="mt-4">
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <div className="flex items-center gap-4">
        <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-indigo-400">
          {preview ? (
            <img src={preview} alt="preview" className="h-full w-full object-cover" />
          ) : (
            <>
              <span className="text-2xl text-slate-400">+</span>
              <span className="mt-1 text-xs text-slate-500">Image</span>
            </>
          )}
          <input type="file" accept="image/*" onChange={onChange} className="hidden" />
        </label>
        {fileName && (
          <div>
            <p className="max-w-[160px] truncate text-sm font-medium text-slate-700">{fileName}</p>
            <button
              type="button"
              onClick={onRemove}
              className="mt-1 text-xs font-medium text-red-500 hover:text-red-700"
            >
              {removeLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function CategoryFileUpload({ label, fileName, preview, onChange, onRemove, removeLabel = "Remove banner" }) {
  return (
    <div className="mt-4">
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex h-28 w-full max-w-xs cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-indigo-400">
          {preview ? (
            <img src={preview} alt={label} className="h-full w-full object-cover" />
          ) : (
            <>
              <span className="text-2xl text-slate-400">+</span>
              <span className="mt-1 text-xs text-slate-500">Choose banner</span>
            </>
          )}
          <input type="file" accept="image/*" onChange={onChange} className="hidden" />
        </label>
        {fileName && (
          <div className="min-w-0">
            <p className="max-w-[180px] truncate text-sm font-medium text-slate-700">{fileName}</p>
            <button
              type="button"
              onClick={onRemove}
              className="mt-1 text-xs font-medium text-red-500 hover:text-red-700"
            >
              {removeLabel}
            </button>
          </div>
        )}
      </div>
      <p className="mt-1 text-xs text-slate-500">Banner is saved separately from the category thumbnail.</p>
    </div>
  );
}

function ModalActions({
  onCancel,
  onSave,
  loading,
  saveLabel,
  loadingLabel = "Saving...",
  danger = false,
}) {
  return (
    <div className="mt-5 flex justify-end gap-3">
      <button
        type="button"
        onClick={onCancel}
        disabled={loading}
        className="rounded-xl border border-slate-300 px-5 py-2.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={loading}
        className={`rounded-xl px-5 py-2.5 font-medium text-white transition disabled:opacity-50 ${
          danger ? "bg-red-600 hover:bg-red-700" : "bg-indigo-600 hover:bg-indigo-700"
        }`}
      >
        {loading ? loadingLabel : saveLabel}
      </button>
    </div>
  );
}

function Modal({ open, title, onClose, children }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h3 className="mb-4 text-lg font-semibold text-slate-900">{title}</h3>
        {children}
      </div>
    </div>
  );
}