/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const BASE = `${API}/reel`;

async function reelApi(path = "", options = {}) {
  const isForm = options.body instanceof FormData;
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: isForm || !options.body ? {} : { "Content-Type": "application/json" },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || "Request failed");
  return json.data;
}

// সার্ভার ভুল আকারের ডেটা দিলে ক্র্যাশ না করে মেসেজ দেখাবে
const asList = (data) => {
  if (!Array.isArray(data)) {
    throw new Error("সার্ভার থেকে reel list আসেনি। API path চেক করুন");
  }
  return data;
};

const asProducts = (data) => {
  const ok =
    Array.isArray(data) &&
    data.every((p) => Array.isArray(p.variants) && Array.isArray(p.images));
  if (!ok) {
    throw new Error("ভুল search response। route-এ searchReelProducts বসান");
  }
  return data;
};

const input = "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm";
const btn = "rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-40";
const primary = "rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";

const tooBig = (file) => file && file.size > 100 * 1024 * 1024;

export default function AdminReelsPage() {
  const [reels, setReels] = useState([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [product, setProduct] = useState(null);
  const [variantId, setVariantId] = useState("");
  const [productImage, setProductImage] = useState("");
  const [video, setVideo] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    reelApi("/admin/getAdminReels")
      .then((data) => setReels(asList(data)))
      .catch((e) => setMessage(e.message));
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    let stale = false;
    const timer = setTimeout(() => {
      reelApi(`/admin/search?q=${encodeURIComponent(query)}`)
        .then((data) => !stale && setResults(asProducts(data)))
        .catch((e) => {
          if (stale) return;
          setResults([]);
          setMessage(e.message);
        });
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query]);

  const run = async (task, success, working = "Please wait...") => {
    setBusy(true);
    setMessage(working);
    try {
      await task();
      setMessage(success);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  };

  const pickProduct = (p) => {
    setProduct(p);
    setVariantId("");
    setProductImage("");
  };

  const variant = product?.variants.find((v) => v._id === variantId);
  const preview = productImage || variant?.image || product?.image;

  const addReel = (e) => {
    e.preventDefault();
    if (!product) return setMessage("আগে প্রোডাক্ট সিলেক্ট করুন");
    if (!video) return setMessage("ভিডিও বাছাই করুন");
    if (tooBig(video)) return setMessage("ভিডিও 100MB-এর কম হতে হবে");

    run(async () => {
      const form = new FormData();
      form.append("product", product._id);
      form.append("variantId", variantId);
      form.append("productImage", productImage);
      form.append("video", video);
      if (thumbnail) form.append("thumbnail", thumbnail);
      setReels(asList(await reelApi("/admin/addReel", { method: "POST", body: form })));
      pickProduct(null);
      setVideo(null);
      setThumbnail(null);
      setQuery("");
      setFormKey((k) => k + 1);
    }, "Reel added ✓", "Uploading... পেজ বন্ধ করবেন না");
  };

  const updateReel = (id, fields) => {
    if (tooBig(fields.video)) return setMessage("ভিডিও 100MB-এর কম হতে হবে");
    run(async () => {
      const form = new FormData();
      Object.entries(fields).forEach(([k, v]) => form.append(k, v));
      setReels(asList(await reelApi(`/updateReel/${id}`, { method: "PUT", body: form })));
    }, "Updated ✓");
  };

  const moveReel = (from, to) =>
    run(async () => {
      const ids = reels.map((r) => r._id);
      [ids[from], ids[to]] = [ids[to], ids[from]];
      setReels(asList(await reelApi("/admin/order", { method: "PUT", body: JSON.stringify({ ids }) })));
    }, "Order updated ✓");

  const deleteReel = (id) => {
    if (!window.confirm("এই রিলটি মুছে ফেলবেন?")) return;
    run(async () => {
      setReels(asList(await reelApi(`/deleteReel/${id}`, { method: "DELETE" })));
    }, "Deleted");
  };

  const fileButton = (label, accept, onPick) => (
    <label className={`${btn} cursor-pointer`}>
      {label}
      <input type="file" hidden accept={accept} disabled={busy}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) onPick(file);
          e.target.value = "";
        }} />
    </label>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Clip to Cart</h1>
        {message && <span className="text-sm text-gray-600">{message}</span>}
      </header>

      <form onSubmit={addReel} className="space-y-4 rounded-xl border bg-white p-4">
        <h2 className="font-semibold">Add new clip</h2>

        {product ? (
          <div className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center gap-3">
              <img src={preview || undefined} alt="" className="h-16 w-16 object-contain" />
              <div className="flex-1 text-sm">
                <p className="font-medium">{product.name}</p>
                <p className="text-gray-500">৳{(variant?.price ?? product.price).toLocaleString("en-IN")}</p>
              </div>
              <button type="button" className={btn} onClick={() => pickProduct(null)}>Change</button>
            </div>

            {product.variants.length > 0 && (
              <label className="block text-sm">
                কোন ভ্যারিয়েন্ট
                <select className={input} value={variantId}
                  onChange={(e) => {
                    setVariantId(e.target.value);
                    setProductImage("");
                  }}>
                  <option value="">পুরো প্রোডাক্ট (নির্দিষ্ট নয়)</option>
                  {product.variants.map((v, i) => (
                    <option key={v._id} value={v._id}>
                      {v.label || `Variant ${i + 1}`} - ৳{v.price.toLocaleString("en-IN")}
                      {v.stock > 0 ? "" : " (Out of stock)"}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {product.images.length > 1 && (
              <div className="text-sm">
                পপ-আপে ফোনের কোন ছবি দেখাবে
                <div className="mt-1 flex flex-wrap gap-2">
                  {product.images.map((src) => (
                    <button type="button" key={src} onClick={() => setProductImage(src)}
                      aria-pressed={preview === src}
                      className={`rounded-lg border-2 p-1 ${preview === src ? "border-amber-600" : "border-gray-200"}`}>
                      <img src={src} alt="" className="h-14 w-14 object-contain" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <input className={input} placeholder="প্রোডাক্টের নাম বা SKU দিয়ে সার্চ করুন..." value={query}
              onChange={(e) => setQuery(e.target.value)} />
            <ul className="max-h-60 divide-y overflow-y-auto">
              {results.map((p) => (
                <li key={p._id}>
                  <button type="button" onClick={() => pickProduct(p)}
                    className="flex w-full items-center gap-3 py-2 text-left text-sm hover:bg-gray-50">
                    <img src={p.image || undefined} alt="" className="h-10 w-10 object-contain" />
                    <span className="flex-1">{p.name}</span>
                    <span>৳{p.price.toLocaleString("en-IN")}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div key={formKey} className="grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            Video (MP4, 9:16, max 100MB)
            <input type="file" accept="video/mp4,video/webm,video/quicktime" className={input}
              onChange={(e) => setVideo(e.target.files[0] || null)} />
          </label>
          <label className="text-sm">
            Cover image (না দিলে ভিডিও থেকে নেবে)
            <input type="file" accept="image/jpeg,image/png,image/webp" className={input}
              onChange={(e) => setThumbnail(e.target.files[0] || null)} />
          </label>
        </div>

        <button className={primary} disabled={busy}>Add clip</button>
      </form>

      <section className="space-y-3">
        <h2 className="font-semibold">All clips ({reels.length})</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reels.map((r, i) => (
            <div key={r._id} className="space-y-2 rounded-xl border bg-white p-3">
              <video key={r.video} src={r.video} poster={r.thumbnail} controls preload="none"
                className="aspect-[9/16] w-full rounded-lg bg-black object-contain" />
              <p className="text-sm font-medium">{r.product?.name || "⚠️ Product deleted"}</p>
              {r.product?.variantLabel && (
                <p className="text-xs text-gray-500">{r.product.variantLabel}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {fileButton("Change video", "video/mp4,video/webm,video/quicktime",
                  (file) => updateReel(r._id, { video: file }))}
                {fileButton("Change cover", "image/jpeg,image/png,image/webp",
                  (file) => updateReel(r._id, { thumbnail: file }))}
                {product && (
                  <button className={btn} disabled={busy} onClick={() => updateReel(r._id, { product: product._id, variantId, productImage })}>
                    Use selected product
                  </button>
                )}
                <button className={btn} disabled={busy} onClick={() => updateReel(r._id, { isActive: !r.isActive })}>
                  {r.isActive ? "Hide" : "Show"}
                </button>
                <button className={btn} disabled={busy || i === 0} onClick={() => moveReel(i, i - 1)}>←</button>
                <button className={btn} disabled={busy || i === reels.length - 1} onClick={() => moveReel(i, i + 1)}>→</button>
                <button className={`${btn} text-red-600`} disabled={busy} onClick={() => deleteReel(r._id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}