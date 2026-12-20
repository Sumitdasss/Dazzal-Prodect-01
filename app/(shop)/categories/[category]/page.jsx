"use client";

// app/(shop)/categoris/[category]/page.jsx
import { useParams } from "next/navigation";
import CategoryView from "../../CategoryView.jsx";

export default function CategoryPage() {
  const { category } = useParams();
  return <CategoryView categorySlug={category} />;
}