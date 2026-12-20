import CategoryView from "../../BrandView.jsx";

export default async function BrandPage({ params }) {
  const { slug } = await params;

  return (
    <CategoryView
      categorySlug=""
      brandSlug={slug}
      globalBrandPage={true}
    />
  );
}
