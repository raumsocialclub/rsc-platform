"use client";

import { useEffect } from "react";

/**
 * 스크롤 등장 효과. `data-reveal`(떠오름)·`data-fold`(종이 펼침)·`.img-live`(사진 가라앉기 폴백) 요소가 화면에 들어오면 `is-in` 을 붙인다 (한 번만).
 * CSS(globals.css)는 html.js 가 있을 때만 숨기므로 JS 가 꺼져 있으면 모두 그대로 보인다.
 * 페이지 이동으로 새로 생긴 요소는 MutationObserver 로 잡는다.
 * 또 iOS Safari 는 touchstart 리스너가 있어야 터치에 :active 를 적용하므로, 빈 리스너를 하나 달아 사진·카드 누름 효과를 켠다.
 * 터치 기기(hover: none)에서는 `.card-live` 카드가 화면 가운데 띠를 지나는 동안 `is-focus` 를 붙여 PC 호버와 같은 강조를 켠다(들어오면 켜고 나가면 끔).
 */
const WATCH = ["[data-reveal]", "[data-fold]", ".img-live"];

export function RevealObserver() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("js");
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    // 터치 기기: 가운데 띠(위아래 38% 제외)를 지나는 카드에 is-focus 토글
    const touch = window.matchMedia("(hover: none)").matches;
    const focusIo = touch
      ? new IntersectionObserver((entries) => { for (const e of entries) e.target.classList.toggle("is-focus", e.isIntersecting); }, { rootMargin: "-38% 0px -38% 0px", threshold: 0 })
      : null;
    const seen = new WeakSet<Element>();
    const watch = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>(`${WATCH.map((w) => `${w}:not(.is-in)`).join(", ")}`).forEach((el) => {
        if (reduce) el.classList.add("is-in");
        else io.observe(el);
      });
      if (focusIo) root.querySelectorAll<HTMLElement>(".card-live").forEach((el) => { if (!seen.has(el)) { seen.add(el); focusIo.observe(el); } });
    };
    watch(document);
    const mo = new MutationObserver((muts) => {
      for (const m of muts) m.addedNodes.forEach((n) => { if (n instanceof HTMLElement) { if (n.matches([...WATCH, ".card-live"].join(", "))) watch(n.parentNode ?? document); else watch(n); } });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); focusIo?.disconnect(); mo.disconnect(); document.removeEventListener("touchstart", noop); html.classList.remove("js"); };
  }, []);
  return null;
}
