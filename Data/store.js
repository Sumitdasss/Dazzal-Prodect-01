
import { create } from "zustand";
import {
  persist,
  createJSONStorage,
} from "zustand/middleware";

// =====================================================
// CART LINE KEY
// Same product with different variants = separate cart line
// =====================================================

const buildLineKey = (item) => {
  const variantPart =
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

  const variant = product?.selectedVariant || null;

  // null = stock unknown, 0 = out of stock
  const rawStock = variant
    ? variant.stock
    : product?.stock;

  const stock =
    rawStock == null
      ? null
      : Math.max(0, Number(rawStock) || 0);

  // Variant price has priority
  const source =
    Number(variant?.price) > 0
      ? variant
      : product;

  const price = Number(source.price) || 0;

  const discount = Number(source.discountPrice) || 0;

  const discountPrice =
    discount > 0 && discount < price
      ? discount
      : price;

  const item = {
    _id: product._id,

    name: product.name || "",

    slug: product.slug || product._id,

    brand: product.brand || "",

    image: images[0] || "",

    images: images.slice(0, 3),

    price,

    discountPrice,

    selectedColor: product.selectedColor || "",

    selectedRam: product.selectedRam || "",

    selectedStorage: product.selectedStorage || "",

    selectedVariantName:
      product.selectedVariantName || "",

    selectedVariant: variant
      ? {
          _id: variant._id,

          sku: variant.sku || "",

          price: Number(variant.price) || 0,

          discountPrice:
            Number(variant.discountPrice) || 0,

          stock: variant.stock,

          variantName: variant.variantName || "",

          region: variant.region || "",

          ram: variant.ram || "",

          storage: variant.storage || "",
        }
      : null,

    sku: product.sku || variant?.sku || "",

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

      version: 2,

      storage: createJSONStorage(() => localStorage),

      migrate: (persistedState, version) => {
        if (version < 2) {
          return migrateCart(persistedState);
        }

        return migrateCart(persistedState);
      },

      partialize: (state) => ({
        cart: state.cart,
      }),
    }
  )
);

export default useStore;
