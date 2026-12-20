"use client";

import { useParams } from "next/navigation";
import CategoryView from "../../../CategoryView.jsx";

export default function CategoryBrandPage() {
  const params = useParams();

  const category = params?.category;
  const subCategory = params?.brand;

  return (
    <CategoryView
      categorySlug={subCategory}
      parentCategorySlug={category}
      brandSlug=""
    />
  );
}