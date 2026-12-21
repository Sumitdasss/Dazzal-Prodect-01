import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

// =====================================================
// CART STORE
// Used as:  const { addTocart } = useStore();
// =====================================================

// Same product with a different color / RAM / storage / variant is a separate cart line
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

// Keep only what the cart / checkout needs (small localStorage, no private fields like costPrice)
const toCartItem = (product) => {
  const images =
    Array.isArray(product?.images) && product.images.length
      ? product.images
      : product?.image
        ? [product.image]
        : [];

  const variant = product?.selectedVariant || null;

  const stock = Number(
    variant ? variant.stock ?? 0 : product?.stock ?? 0
  );

  const item = {
    _id: product._id,
    name: product.name,
    slug: product.slug || product._id,
    brand: product.brand || "",
    image: images[0] || "",
    images: images.slice(0, 3),

    price: Number(product.price || 0),
    discountPrice: Number(product.discountPrice ?? product.price ?? 0),

    selectedColor: product.selectedColor || "",
    selectedRam: product.selectedRam || "",
    selectedStorage: product.selectedStorage || "",
    selectedVariantName: product.selectedVariantName || "",
    selectedVariant: variant
      ? {
          _id: variant._id,
          sku: variant.sku || "",
          price: variant.price,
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
    quantity: Math.max(1, Number(product.quantity) || 1),
  };

  item.key = buildLineKey(item);

  return item;
};

const clampQuantity = (quantity, stock) => {
  const q = Math.max(1, Math.floor(Number(quantity) || 1));
  return stock > 0 ? Math.min(q, stock) : q;
};

const useStore = create(
  persist(
    (set, get) => ({
      cart: [],

      // Add (or merge into an existing line). Quantity never goes above stock.
      addTocart: (product) => {
        if (!product?._id) return;

        const item = toCartItem(product);

        set((state) => {
          const existing = state.cart.find((line) => line.key === item.key);

          if (existing) {
            return {
              cart: state.cart.map((line) =>
                line.key === item.key
                  ? {
                      ...line,
                      ...item,
                      quantity: clampQuantity(
                        line.quantity + item.quantity,
                        item.stock
                      ),
                    }
                  : line
              ),
            };
          }

          return {
            cart: [
              ...state.cart,
              { ...item, quantity: clampQuantity(item.quantity, item.stock) },
            ],
          };
        });
      },

      removeFromCart: (key) =>
        set((state) => ({
          cart: state.cart.filter((line) => line.key !== key),
        })),

      updateQuantity: (key, quantity) =>
        set((state) => ({
          cart: state.cart.map((line) =>
            line.key === key
              ? { ...line, quantity: clampQuantity(quantity, line.stock) }
              : line
          ),
        })),

      increaseQuantity: (key) => {
        const line = get().cart.find((item) => item.key === key);
        if (line) get().updateQuantity(key, line.quantity + 1);
      },

      decreaseQuantity: (key) => {
        const line = get().cart.find((item) => item.key === key);
        if (line) get().updateQuantity(key, line.quantity - 1);
      },

      clearCart: () => set({ cart: [] }),

      // Helpers
      getCartCount: () =>
        get().cart.reduce((sum, line) => sum + line.quantity, 0),

      getCartTotal: () =>
        get().cart.reduce(
          (sum, line) => sum + line.discountPrice * line.quantity,
          0
        ),
    }),
    {
      name: "cart-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ cart: state.cart }),
    }
  )
);

export default useStore;