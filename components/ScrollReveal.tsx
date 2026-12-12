"use client";

import { observeReveals } from "@make-placid/core/reader";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const selector = "[data-reveal]";

export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>(selector));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    const rootStyles = getComputedStyle(root);

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const stagger = Number.parseFloat(rootStyles.getPropertyValue("--reveal-stagger")) || 20;
    return observeReveals(items, stagger);
  }, [pathname]);

  return null;
}
