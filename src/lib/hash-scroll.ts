/** Scroll to a same-page hash, offsetting the sticky site header. */
export function scrollToSamePageHash(href: string): boolean {
  if (typeof window === "undefined") return false;

  let url: URL;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return false;
  }

  if (!url.hash || url.hash === "#") return false;
  if (url.origin !== window.location.origin) return false;
  if (url.pathname !== window.location.pathname) return false;

  const id = decodeURIComponent(url.hash.slice(1));
  if (!id) return false;

  const target = document.getElementById(id);
  if (!target) return false;

  const header = document.querySelector<HTMLElement>(".site-header");
  const offset = (header?.getBoundingClientRect().height ?? 0) + 16;
  const top = window.scrollY + target.getBoundingClientRect().top - offset;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  window.scrollTo({
    top: Math.max(0, top),
    behavior: reduceMotion ? "auto" : "smooth",
  });

  const nextHash = `${url.pathname}${url.search}${url.hash}`;
  if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextHash) {
    window.history.replaceState(null, "", nextHash);
  }

  return true;
}
