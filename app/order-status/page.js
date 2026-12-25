"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import useStore from "../../../../Data/store.js";

const MESSAGES = {
  placed: ["✅", "Order placed successfully", "We will call you to confirm the order."],
  success: ["✅", "Payment successful", "Your order has been received."],
  failed: ["❌", "Payment failed", "Your order was not placed. Please try again."],
  cancelled: ["⚠️", "Payment cancelled", "Your order was not placed."],
  review: ["⏳", "Payment under review", "Please do not pay again. We are checking your payment."],
};

function Status() {
  const params = useSearchParams();
  const status = params.get("status");
  const orderId = params.get("orderId");
  const clearCart = useStore((s) => s.clearCart);
  const [icon, title, text] = MESSAGES[status] || MESSAGES.review;

  // URL-এর status শুধু দেখানোর জন্য; আসল পেমেন্ট অবস্থা server-এর অর্ডারে থাকে
  useEffect(() => {
    if (status === "success") clearCart?.();
  }, [status, clearCart]);

  return (
    <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">
      <p className="text-4xl">{icon}</p>
      <h1 className="mt-3 text-xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-gray-500">{text}</p>
      {orderId && <p className="mt-3 text-sm">Order ID: <b>{orderId}</b></p>}
      <Link
        href={["failed", "cancelled"].includes(status) ? "/checkout" : "/"}
        className="mt-6 inline-block rounded-xl bg-[#d4a878] px-6 py-2 text-sm font-semibold text-white"
      >
        {["failed", "cancelled"].includes(status) ? "Try again" : "Continue shopping"}
      </Link>
    </div>
  );
}

export default function OrderStatusPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fffcf7] px-4">
      <Suspense>
        <Status />
      </Suspense>
    </main>
  );
}