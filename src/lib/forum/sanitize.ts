/**
 * Allowlist sanitizer for study-group / channel message HTML (admin posts
 * from the portal's rich-text editor). Runs the same on the server and in the
 * browser, so SSR and hydration match.
 *
 * - Drops `<script>`, `<style>`, `<iframe>`... together with their contents.
 * - Keeps only formatting tags and strips every attribute, except a safe
 *   `href` on links (http, https, mailto, tel), which open in a new tab.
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
]);

const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi;
const SAFE_HREF = /^(https?:|mailto:|tel:)/i;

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
      if (!ALLOWED_TAGS.has(tag)) return "";
      if (slash) return tag === "br" ? "" : `</${tag}>`;
      if (tag === "br") return "<br />";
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

const TAG_ALTERNATION = [...ALLOWED_TAGS].filter((tag) => tag !== "br" && tag !== "a").join("|");
const REBUILT_TAG_OR_LT = new RegExp(
  `<\\/?(?:${TAG_ALTERNATION})>|</a>|<a>|<br />|<a href="[^"<>]*" target="_blank" rel="noopener noreferrer nofollow">|<`,
  "g"
);

export function looksLikeHtml(value: string): boolean {
  return /<[a-z][\s\S]*>/i.test(value);
}
