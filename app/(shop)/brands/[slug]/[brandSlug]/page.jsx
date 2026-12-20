import CategoryView from "../../../BrandView.jsx";

export default async function CategoryBrandPage({ params }) {
  const { slug, brandSlug } = await params;

  return (
    <CategoryView
      categorySlug={slug}
      brandSlug={brandSlug}
      globalBrandPage={false}
    />
  );
}