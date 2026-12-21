import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

// =====================================================
// COMPARE STORE
// Used as:  const { addToCompare } = useCompareStore();
// =====================================================

export const MAX_COMPARE_ITEMS = 4;

// Keep only what the compare page needs
const toCompareItem = (product) => {
  const images =
    Array.isArray(product?.images) && product.images.length
      ? product.images
      : product?.image
        ? [product.image]
        : [];

  return {
    _id: product._id,
    name: product.name,
    slug: product.slug || product._id,
    brand: product.brand || "",
    sku: product.sku || "",
    price: Number(product.price || 0),
    discountPrice:
      product.discountPrice != null ? Number(product.discountPrice) : null,
    image: images[0] || "",
    images: images.slice(0, 3),
    specifications: Array.isArray(product.specifications)
      ? product.specifications
      : [],
    specificationGroups: Array.isArray(product.specificationGroups)
      ? product.specificationGroups
      : [],
  };
};

const useCompareStore = create(
  persist(
    (set, get) => ({
      compareItems: [],

      // Already added -> nothing changes.
      // List is full -> the oldest product is dropped to make room.
      addToCompare: (product) => {
        if (!product?._id) return;

        set((state) => {
          if (state.compareItems.some((item) => item._id === product._id)) {
            return state;
          }

          const next = [...state.compareItems, toCompareItem(product)];

          return { compareItems: next.slice(-MAX_COMPARE_ITEMS) };
        });
      },

      removeFromCompare: (id) =>
        set((state) => ({
          compareItems: state.compareItems.filter((item) => item._id !== id),
        })),

      clearCompare: () => set({ compareItems: [] }),

      isInCompare: (id) =>
        get().compareItems.some((item) => item._id === id),
    }),
    {
      name: "compare-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ compareItems: state.compareItems }),
    }
  )
);

export default useCompareStore;