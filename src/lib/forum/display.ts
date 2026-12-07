import { renderForumMath } from "@/lib/forum/math";
import { looksLikeHtml, sanitizeForumHtml } from "@/lib/forum/sanitize";

const QUILL_FORMULA =
  /<span\b[^>]*\bclass="[^"]*\bql-formula\b[^"]*"[^>]*\bdata-value="([^"]*)"[^>]*>[\s\S]*?<\/span>/gi;

function escapeText(value: string): string {
  return value.replace(/&(?![a-z]+;|#\d+;|#x[0-9a-f]+;)/gi, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Forum topic / reply / chat HTML → safe HTML for `dangerouslySetInnerHTML`.
 * Content is student-written, so it is always sanitized; LaTeX (`\(…\)`,
 * `\[…\]`, `$$…$$`, Quill formula spans) is rendered with KaTeX afterwards.
 */
export function toForumDisplayHtml(content: string | null | undefined): string {
  if (!content?.trim()) return "";
  // Quill's own formula embeds keep the TeX in an attribute the sanitizer
  // strips: turn them into `\(…\)` text first.
  const withTex = content.replace(
    QUILL_FORMULA,
    (_, value: string) => `\\(${escapeText(value)}\\)`
  );
  const safe = looksLikeHtml(withTex)
    ? sanitizeForumHtml(withTex)
    : `<p>${escapeText(withTex).replace(/\n/g, "<br />")}</p>`;
  return renderForumMath(safe);
}
