
"use client";

import { usePathname } from "next/navigation";
import {
  productHref,
  saveProductSource,
} from "./productlink.jsx";

export default function useProductHref() {
  const pathname = usePathname();

  return (product) => ({
    href: productHref(product),
    onClick: () => saveProductSource(product, pathname),
  });
}
