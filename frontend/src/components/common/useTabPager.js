import { useEffect, useRef } from "react";

export default function useTabPager(items) {
  const listRef = useRef(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return undefined;
    let timeoutId;

    const handleScroll = () => {
      el.classList.add("scrolling");
      if (timeoutId) window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        el.classList.remove("scrolling");
      }, 700);
    };

    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", handleScroll);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, []);

  return {
    listRef,
    visibleItems: items,
  };
}
