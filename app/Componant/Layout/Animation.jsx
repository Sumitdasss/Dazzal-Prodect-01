"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function ProductPage() {
  const imageRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Image rotate
      gsap.to(imageRef.current, {
        rotation: 360,
        scale: 1.2,

        scrollTrigger: {
          trigger: "#product-section",
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
        },
      });

      // Image left/right movement
      gsap.to(imageRef.current, {
        x: 300,
        y: 100,

        scrollTrigger: {
          trigger: "#product-section",
          start: "center center",
          end: "bottom bottom",
          scrub: 1,
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="product-section"
      className=""
    >
      <div className="sticky top-0 h-screen flex items-center justify-center overflow-hidden">

        <img
          ref={imageRef}
          src="/pexels-rkftr-9423131.jpg"
          alt="Product"
          className="w-[300px] object-contain"
        />

      </div>
    </section>
  );
}