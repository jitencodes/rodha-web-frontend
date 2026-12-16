import katex from "katex";

/**
 * LaTeX in forum content. The forum editor's formula button inserts
 * `\(…\)` as plain text; posts may also use `\[…\]` or `$$…$$` (display).
 * Single `$` is not math (prices). Only text between tags is scanned, and
 * never inside `<code>` / `<pre>`. KaTeX output is escaped and `trust` is
 * off, so this is safe after sanitizing. Same output on server and client.
 */

const MATH_PATTERN = /\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$|\\\(([\s\S]+?)\\\)/g;
const TAG_SPLIT = /(<[^>]+>)/;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntities(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name: string) => ENTITIES[name.toLowerCase()] ?? match);
}

const cache = new Map<string, string>();
const CACHE_LIMIT = 500;

function renderTex(tex: string, displayMode: boolean): string {
  const key = `${displayMode ? "D" : "I"}:${tex}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const html = katex.renderToString(tex, {
    displayMode,
    throwOnError: false,
    strict: "ignore",
    trust: false,
    output: "html",
  });
  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(key, html);
  return html;
}

/** True when the string may hold LaTeX (cheap check before parsing). */
export function hasForumMath(value: string): boolean {
  return /\\\(|\\\[|\$\$/.test(value);
}

/**
 * Replace LaTeX in already-sanitized forum HTML with KaTeX markup.
 * Use `toForumDisplayHtml` (sanitize + math) for raw content.
 */
export function renderForumMath(html: string): string {
  if (!html || !hasForumMath(html)) return html;

  let codeDepth = 0;
  return html
    .split(TAG_SPLIT)
    .map((part) => {
      if (part.startsWith("<")) {
        if (/^<(code|pre)\b/i.test(part)) codeDepth += 1;
        else if (/^<\/(code|pre)>/i.test(part)) codeDepth = Math.max(0, codeDepth - 1);
        return part;
      }
      if (codeDepth > 0 || !hasForumMath(part)) return part;
      return part.replace(MATH_PATTERN, (match, block?: string, dollars?: string, inline?: string) => {
        const tex = decodeEntities(block ?? dollars ?? inline ?? "").trim();
        if (!tex) return match;
        return renderTex(tex, inline === undefined);
      });
    })
    .join("");
}
