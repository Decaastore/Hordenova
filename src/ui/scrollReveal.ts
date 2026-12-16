/**
 * SCROLL REVEAL — the site's content sections rise in softly the first time
 * they come into view. One watcher for the whole site: it tags each section
 * as it appears in the DOM (any screen, no per-screen wiring) and reveals it
 * once. Content is never hidden where this can't run (no IntersectionObserver,
 * reduced motion), and a section is never hidden twice.
 */
const SELECTOR = ".hn-section, .pg-scroll section";
const STAGGER_MS = 90;

export function startScrollReveal(root: HTMLElement = document.body): () => void {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined" || typeof MutationObserver === "undefined") return () => {};
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return () => {};

  const seen = new WeakSet<Element>();
  let batch = 0;
  let batchTimer = 0;

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        io.unobserve(el);
        // several sections entering together come in one after the other
        el.style.setProperty("--rv-delay", `${Math.min(batch, 4) * STAGGER_MS}ms`);
        batch++;
        window.clearTimeout(batchTimer);
        batchTimer = window.setTimeout(() => (batch = 0), 120);
        requestAnimationFrame(() => el.classList.add("rv-in"));
      }
    },
    // threshold 0: a section reveals as soon as it reaches the screen. A share-of-section threshold never
    // fires for a section taller than ~12 screens (the Bosses list on a phone), which then stayed invisible.
    { rootMargin: "0px 0px -8% 0px", threshold: 0 },
  );

  const tag = (scope: ParentNode) => {
    scope.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (el.parentElement?.closest(".rv")) return; // only the outermost section moves
      el.classList.add("rv");
      io.observe(el);
    });
  };

  tag(root);
  const mo = new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) if (n instanceof HTMLElement) tag(n.matches(SELECTOR) ? (n.parentElement ?? n) : n);
  });
  mo.observe(root, { childList: true, subtree: true });

  return () => {
    mo.disconnect();
    io.disconnect();
    window.clearTimeout(batchTimer);
  };
}
