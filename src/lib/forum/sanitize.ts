/**
 * Allowlist sanitizer for study-group / channel message HTML (admin posts
 * from the portal's rich-text editor). Runs the same on the server and in the
 * browser, so SSR and hydration match.
 *
 * - Drops `<script>`, `<style>`, `<iframe>`... together with their contents.
 * - Keeps only formatting / table tags and strips every attribute, except a
 *   safe `href` on links (http, https, mailto, tel; open in a new tab) and a
 *   safe `src` on images (http(s) or an inline data: image).
 * - Used for chat messages and forum topics / replies (student-written).
 */

import { normalizeEditorSpaces } from "@/lib/rich-text";

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "strike",
  "del",
  "ul",
  "ol",
  "li",
  "a",
  "h1",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "code",
  "pre",
  "span",
  "sub",
  "sup",
  "hr",
  // Forum editor tables.
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
]);

const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi;
const SAFE_HREF = /^(https?:|mailto:|tel:)/i;
/** Image sources: web URLs, or inline images the forum editor embeds. */
const SAFE_IMG_SRC =
  /^(https?:\/\/[^\s"<>]+|data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+)$/i;
const IMG_TAG = '<img src="[^"<>]*" alt="" loading="lazy" />';

function readImgSrc(attrs: string): string | null {
  const match = attrs.match(/\ssrc\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i);
  const raw = (match?.[2] ?? match?.[3] ?? match?.[4] ?? "").trim().replace(/&amp;/gi, "&");
  return raw && SAFE_IMG_SRC.test(raw) ? raw.replace(/\s+/g, "") : null;
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function readHref(attrs: string): string | null {
  const match = attrs.match(/\shref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i);
  const raw = (match?.[2] ?? match?.[3] ?? match?.[4] ?? "").trim();
  if (!raw) return null;
  // Decode the entities that can hide a `javascript:` scheme.
  const decoded = raw
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);?/g, (_, dec: string) => String.fromCharCode(Number.parseInt(dec, 10)))
    .replace(/&colon;/gi, ":")
    .replace(/&amp;/gi, "&")
    .replace(/[\u0000- ]/g, "");
  return SAFE_HREF.test(decoded) ? decoded : null;
}

export function sanitizeForumHtml(html: string): string {
  if (!html) return "";

  return normalizeEditorSpaces(html)
    .replace(DROP_WITH_CONTENT, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/gi, (_match, slash: string, rawTag: string, attrs: string) => {
      const tag = rawTag.toLowerCase();
      if (tag === "img") {
        if (slash) return "";
        const src = readImgSrc(attrs);
        return src ? `<img src="${escapeAttr(src)}" alt="" loading="lazy" />` : "";
      }
      if (!ALLOWED_TAGS.has(tag)) return "";
      if (slash) return tag === "br" || tag === "hr" ? "" : `</${tag}>`;
      if (tag === "br") return "<br />";
      if (tag === "hr") return "<hr />";
      if (tag === "a") {
        const href = readHref(attrs);
        return href
          ? `<a href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer nofollow">`
          : "<a>";
      }
      return `<${tag}>`;
    })
    // Any `<` left that isn't one of the tags rebuilt above (e.g. an unclosed
    // `<img onerror=…` at the end) is escaped, so it can't open markup.
    .replace(REBUILT_TAG_OR_LT, (match) => (match === "<" ? "&lt;" : match));
}

const TAG_ALTERNATION = [...ALLOWED_TAGS]
  .filter((tag) => tag !== "br" && tag !== "hr" && tag !== "a")
  .join("|");
const REBUILT_TAG_OR_LT = new RegExp(
  `<\\/?(?:${TAG_ALTERNATION})>|</a>|<a>|<br />|<hr />|${IMG_TAG}|<a href="[^"<>]*" target="_blank" rel="noopener noreferrer nofollow">|<`,
  "g"
);

export function looksLikeHtml(value: string): boolean {
  return /<[a-z][\s\S]*>/i.test(value);
}
