import { create } from "zustand";
import {
  persist,
  createJSONStorage,
} from "zustand/middleware";

// =====================================================
// VARIANT HELPERS
// =====================================================

const same = (a, b) =>
  String(a || "").trim().toLowerCase() ===
  String(b || "").trim().toLowerCase();

const colorName = (color) =>
  typeof color === "string" ? color : color?.name || "";

// cart-এ রাখার জন্য ভেরিয়েন্ট (costPrice ইচ্ছা করে বাদ)
const cleanVariant = (v) => ({
  _id: v._id,
  sku: v.sku || "",
  color: colorName(v.color),
  variantName: v.variantName || "",
  region: v.region || "",
  ram: v.ram || "",
  storage: v.storage || "",
  price: Number(v.price) || 0,
  discountPrice: Number(v.discountPrice) || 0,
  stock: v.stock,
});

// প্রোডাক্টের ভেরিয়েন্ট থেকে সিলেক্ট করা ভেরিয়েন্ট খোঁজা
// selection: { variantId, color, ram, storage, variantName, region }
export const findVariant = (variants = [], selection = {}) => {
  if (selection.variantId) {
    return (
      variants.find((v) => v._id === selection.variantId) || null
    );
  }

  const fields = ["color", "ram", "storage", "variantName", "region"];

  if (!fields.some((field) => selection[field])) return null;

  const matches = variants.filter((v) =>
    fields.every(
      (field) =>
        !selection[field] ||
        same(
          field === "color" ? colorName(v.color) : v[field],
          selection[field]
        )
    )
  );

  // একাধিক মিললে কোনটা বোঝা যায় না
  return matches.length === 1 ? matches[0] : null;
};

// null = stock জানা নেই, 0 = stock নেই
const toStock = (stock) =>
  stock == null ? null : Math.max(0, Number(stock) || 0);

// ভেরিয়েন্টের দাম থাকলে সেটা, না হলে প্রোডাক্টের দাম
const getPricing = (product, variant) => {
  const source = Number(variant?.price) > 0 ? variant : product;
  const price = Number(source?.price) || 0;
  const discount = Number(source?.discountPrice) || 0;

  return {
    price,
    discountPrice:
      discount > 0 && discount < price ? discount : price,
  };
};

// =====================================================
// CART LINE KEY
// Same product with different variants = separate cart line
// =====================================================

const buildLineKey = (item) => {
  const variantPart =
    item?.selectedVariant?._id ||
    item?.selectedVariant?.sku ||
    [
      item?.selectedColor,
      item?.selectedRam,
      item?.selectedStorage,
      item?.selectedVariantName,
    ]
      .filter(Boolean)
      .join("|");

  return `${item?._id}::${variantPart || "default"}`;
};

// =====================================================
// NORMALIZE CART ITEM
// =====================================================

const toCartItem = (product) => {
  const images =
    Array.isArray(product?.images) && product.images.length
      ? product.images
      : product?.image
        ? [product.image]
        : [];

  const variants = (product?.variants || []).map(cleanVariant);

  // selectedVariant না দিলেও color/ram/storage থেকে খুঁজে নেবে
  const picked =
    product?.selectedVariant ||
    findVariant(product?.variants, {
      color: product?.selectedColor,
      ram: product?.selectedRam,
      storage: product?.selectedStorage,
      variantName: product?.selectedVariantName,
    });

  const variant = picked ? cleanVariant(picked) : null;

  // selectedVariant-এ color না থাকলে প্রোডাক্টের তালিকা থেকে নেওয়া
  if (variant && !variant.color) {
    variant.color =
      variants.find((v) => v._id === variant._id)?.color ||
      product.selectedColor ||
      "";
  }

  const stock = toStock(variant ? variant.stock : product?.stock);

  // ভেরিয়েন্ট থাকলে রঙ/RAM/storage ভেরিয়েন্ট থেকেই
  const pick = (field, fallback) =>
    variant?.[field] || fallback || "";

  const item = {
    _id: product._id,

    name: product.name || "",

    slug: product.slug || product._id,

    brand: product.brand || "",

    image: images[0] || "",

    images: images.slice(0, 3),

    ...getPricing(product, variant),

    // cart-এ বসে ভেরিয়েন্ট বদলানোর সময় মূল দাম লাগে
    basePrice: Number(product.price) || 0,

    baseDiscountPrice: Number(product.discountPrice) || 0,

    selectedColor: pick("color", product.selectedColor),

    selectedRam: pick("ram", product.selectedRam),

    selectedStorage: pick("storage", product.selectedStorage),

    selectedVariantName: pick(
      "variantName",
      product.selectedVariantName
    ),

    selectedVariant: variant,

    variants,

    sku: variant?.sku || product.sku || "",

    stock,

    isPreOrder: Boolean(product.isPreOrder),

    quantity: Math.max(
      1,
      Math.floor(Number(product.quantity) || 1)
    ),
  };

  item.key = buildLineKey(item);

  return item;
};

// =====================================================
// QUANTITY VALIDATION
// =====================================================

const clampQuantity = (quantity, stock) => {
  const q = Math.max(
    1,
    Math.floor(Number(quantity) || 1)
  );

  // Unknown stock
  if (stock === null || stock === undefined) {
    return q;
  }

  // Available stock
  if (stock > 0) {
    return Math.min(q, stock);
  }

  return q;
};

// =====================================================
// MIGRATION FUNCTION
// =====================================================

const migrateCart = (persistedState) => {
  const oldCart = Array.isArray(persistedState?.cart)
    ? persistedState.cart
    : [];

  const cart = oldCart
    .filter((line) => line?._id)
    .map((line) => {
      const item = {
        ...line,

        price: Number(line.price) || 0,

        discountPrice:
          Number(line.discountPrice) ||
          Number(line.price) ||
          0,

        quantity: Math.max(
          1,
          Math.floor(Number(line.quantity) || 1)
        ),

        stock:
          line.stock == null
            ? null
            : Math.max(0, Number(line.stock) || 0),
      };

      item.key = buildLineKey(item);

      return item;
    });

  return { cart };
};

// =====================================================
// ZUSTAND STORE
// =====================================================

const useStore = create(
  persist(
    (set, get) => ({
      cart: [],

      // ================================================
      // ADD TO CART
      // ================================================

      addTocart: (product) => {
        if (!product?._id) return false;

        const item = toCartItem(product);

        // ভেরিয়েন্টওয়ালা প্রোডাক্টে ভেরিয়েন্ট সিলেক্ট না করলে যোগ হবে না
        if (item.variants.length > 0 && !item.selectedVariant) {
          return false;
        }

        // Out of stock
        if (item.stock === 0 && !item.isPreOrder) {
          return false;
        }

        let added = false;

        set((state) => {
          const existing = state.cart.find(
            (line) => line.key === item.key
          );

          if (existing) {
            const nextQuantity = clampQuantity(
              existing.quantity + item.quantity,
              item.stock
            );

            if (
              item.stock !== null &&
              nextQuantity <= existing.quantity &&
              item.stock <= existing.quantity
            ) {
              return state;
            }

            added = true;

            return {
              cart: state.cart.map((line) =>
                line.key === item.key
                  ? {
                      ...line,
                      ...item,
                      quantity: nextQuantity,
                    }
                  : line
              ),
            };
          }

          added = true;

          return {
            cart: [
              ...state.cart,
              {
                ...item,
                quantity: clampQuantity(
                  item.quantity,
                  item.stock
                ),
              },
            ],
          };
        });

        return added;
      },

      // ================================================
      // VARIANT CHECK
      // ================================================

      // এই ভেরিয়েন্ট cart-এ থাকলে line, না থাকলে null
      getCartLine: (productId, variantId) =>
        get().cart.find(
          (line) =>
            line._id === productId &&
            (!variantId || line.selectedVariant?._id === variantId)
        ) || null,

      // সিলেক্ট করা ভেরিয়েন্টের স্টক, cart-এ কয়টা আছে, আর কয়টা নেওয়া যাবে
      getVariantStock: (product, selection) => {
        const variant = findVariant(product?.variants, selection);
        const hasVariants = product?.variants?.length > 0;

        // ভেরিয়েন্ট সিলেক্ট হয়নি
        if (hasVariants && !variant) return null;

        const stock = toStock(
          variant ? variant.stock : product?.stock
        );

        const line = get().getCartLine(product?._id, variant?._id);
        const inCart = line?.quantity || 0;

        return {
          variant,
          stock,
          inCart,
          available:
            stock === null ? null : Math.max(0, stock - inCart),
        };
      },

      // cart-এর ভেতরেই ভেরিয়েন্ট বদলানো
      changeVariant: (key, variantId) => {
        const line = get().cart.find((item) => item.key === key);
        const variant = line?.variants?.find(
          (v) => v._id === variantId
        );

        if (!variant) return false;

        const stock = toStock(variant.stock);

        if (stock === 0 && !line.isPreOrder) return false;

        const next = {
          ...line,
          ...getPricing(
            {
              price: line.basePrice,
              discountPrice: line.baseDiscountPrice,
            },
            variant
          ),
          selectedVariant: variant,
          selectedColor: variant.color,
          selectedRam: variant.ram,
          selectedStorage: variant.storage,
          selectedVariantName: variant.variantName,
          sku: variant.sku,
          stock,
        };

        next.key = buildLineKey(next);

        set((state) => {
          // একই ভেরিয়েন্ট আগে থেকে থাকলে দুই line এক হবে
          const other = state.cart.find(
            (item) => item.key === next.key && item.key !== key
          );

          next.quantity = clampQuantity(
            line.quantity + (other?.quantity || 0),
            stock
          );

          return {
            cart: state.cart
              .filter((item) => item !== other)
              .map((item) => (item.key === key ? next : item)),
          };
        });

        return true;
      },

      // সার্ভারের সর্বশেষ ভেরিয়েন্ট, দাম ও স্টক cart-এ বসানো
      syncProducts: (products) =>
        set((state) => {
          const byId = new Map(products.map((p) => [p._id, p]));
          const lines = new Map();

          for (const line of state.cart) {
            let next = line;
            const product = byId.get(line._id);

            if (product) {
              const variants = (product.variants || []).map(cleanVariant);
              const selected = findVariant(
                variants,
                line.selectedVariant?._id
                  ? { variantId: line.selectedVariant._id }
                  : {
                      color: line.selectedColor,
                      ram: line.selectedRam,
                      storage: line.selectedStorage,
                      variantName: line.selectedVariantName,
                    }
              );

              next = {
                ...line,
                variants,
                basePrice: Number(product.price) || 0,
                baseDiscountPrice: Number(product.discountPrice) || 0,
                ...getPricing(product, selected),
                selectedVariant: selected,
                stock: toStock(
                  selected ? selected.stock : variants.length ? null : product.stock
                ),
              };

              if (selected) {
                next.selectedColor = selected.color;
                next.selectedRam = selected.ram;
                next.selectedStorage = selected.storage;
                next.selectedVariantName = selected.variantName;
                next.sku = selected.sku;
              }

              next.key = buildLineKey(next);
              next.quantity = clampQuantity(next.quantity, next.stock);
            }

            const same = lines.get(next.key);
            lines.set(
              next.key,
              same
                ? {
                    ...next,
                    quantity: clampQuantity(same.quantity + next.quantity, next.stock),
                  }
                : next
            );
          }

          return { cart: [...lines.values()] };
        }),

      // ================================================
      // REMOVE FROM CART
      // ================================================

      removeFromCart: (key) =>
        set((state) => ({
          cart: state.cart.filter(
            (line) => line.key !== key
          ),
        })),

      // ================================================
      // UPDATE QUANTITY
      // ================================================

      updateQuantity: (key, quantity) =>
        set((state) => ({
          cart: state.cart.map((line) =>
            line.key === key
              ? {
                  ...line,
                  quantity: clampQuantity(
                    quantity,
                    line.stock
                  ),
                }
              : line
          ),
        })),

      // ================================================
      // INCREASE QUANTITY
      // ================================================

      increaseQuantity: (key) => {
        const line = get().cart.find(
          (item) => item.key === key
        );

        if (!line) return false;

        if (
          line.stock !== null &&
          line.stock !== undefined &&
          line.quantity >= line.stock
        ) {
          return false;
        }

        get().updateQuantity(
          key,
          line.quantity + 1
        );

        return true;
      },

      // ================================================
      // DECREASE QUANTITY
      // ================================================

      decreaseQuantity: (key) => {
        const line = get().cart.find(
          (item) => item.key === key
        );

        if (!line) return false;

        if (line.quantity <= 1) return false;

        get().updateQuantity(
          key,
          line.quantity - 1
        );

        return true;
      },

      // ================================================
      // CLEAR CART
      // ================================================

      clearCart: () => set({ cart: [] }),

      // ================================================
      // CART COUNT
      // ================================================

      getCartCount: () =>
        get().cart.reduce(
          (sum, line) =>
            sum + (Number(line.quantity) || 0),
          0
        ),

      // ================================================
      // CART TOTAL
      // ================================================

      getCartTotal: () =>
        get().cart.reduce(
          (sum, line) =>
            sum +
            (Number(line.discountPrice) || 0) *
              (Number(line.quantity) || 0),
          0
        ),
    }),

    // =================================================
    // PERSIST CONFIG
    // =================================================

    {
      name: "cart-storage",

      version: 3,

      storage: createJSONStorage(() => localStorage),

      // পুরোনো cart-এর key নতুন নিয়মে বানানো হবে
      migrate: (persistedState) => migrateCart(persistedState),

      partialize: (state) => ({
        cart: state.cart,
      }),
    }
  )
);

export default useStore;