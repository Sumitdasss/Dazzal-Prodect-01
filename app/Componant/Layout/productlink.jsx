
const FROM_PATH = /^\/(brands|categories)(\/[A-Za-z0-9_-]+)*\/?$/;

export const productHref = (product) => {
  const slug = product?.slug || product?._id || "";
  return `/products/${encodeURIComponent(slug)}`;
};

export const saveProductSource = (product, fromPath) => {
  if (typeof window === "undefined") return;

  const slug = String(product?.slug || product?._id || "");
  const path = String(fromPath || "").split(/[?#]/)[0];

  if (!slug || !FROM_PATH.test(path)) return;

  sessionStorage.setItem(
    "productBreadcrumbSource",
    JSON.stringify({ slug, path })
  );
};
