"use client";

import { useEffect, useState } from "react";

/**
 * The rendered width of an element, in whole CSS pixels, kept current by a
 * `ResizeObserver` (window resizes, phone rotation, a sidebar opening). Returns
 * a callback `ref` to attach and the width, which is `null` until the first
 * measurement — during SSR and the first client render — so callers fall back
 * to a fixed default there and server and client markup match (#236 chunk 3).
 */
export function useElementWidth<T extends HTMLElement>(): readonly [(node: T | null) => void, number | null] {
  const [node, setNode] = useState<T | null>(null);
  const [width, setWidth] = useState<number | null>(null);

  useEffect(() => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      setWidth(w > 0 ? w : null);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return [setNode, width] as const;
}
