"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

// এই path টা categories/[category]/page.jsx-এ যেভাবে আছে সেভাবে দিন
import CategoryView from "../CategoryView.jsx";

function SearchContent() {
  const searchParams = useSearchParams();

  return <CategoryView searchQuery={searchParams.get("search") || ""} />;
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <main className="py-16 text-center text-sm text-gray-500">
          Searching...
        </main>
      }
    >
      <SearchContent />
    </Suspense>
  );
}