"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import katex from "katex";
import { Loader2, Sigma, X } from "lucide-react";

import { cn } from "@/lib/utils";

import "katex/dist/katex.min.css";
import "mathlive/fonts.css";

export type MathFormulaMode = "inline" | "block";

type MathfieldElement = HTMLElement & {
  value: string;
  setValue?: (value: string, options?: { silenceNotifications?: boolean }) => void;
  executeCommand?: (command: string | [string, ...unknown[]]) => boolean;
};

type ForumMathFormulaDialogProps = {
  open: boolean;
  /** Mode selected when the dialog opens. */
  mode?: MathFormulaMode;
  onClose: () => void;
  /** Called with the LaTeX (no delimiters) and the chosen mode. */
  onConfirm: (latex: string, mode: MathFormulaMode) => void;
};

const QUICK_INSERTS: { label: string; latex: string }[] = [
  { label: "Fraction", latex: "\\frac{a}{b}" },
  { label: "Square root", latex: "\\sqrt{x}" },
  { label: "Power", latex: "x^{n}" },
  { label: "Subscript", latex: "x_{n}" },
  { label: "Integral", latex: "\\int_{a}^{b} f(x)\\,dx" },
  { label: "Sum", latex: "\\sum_{i=1}^{n} x_i" },
  { label: "Limit", latex: "\\lim_{x \\to 0}" },
  { label: "Matrix", latex: "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}" },
  { label: "α", latex: "\\alpha" },
  { label: "β", latex: "\\beta" },
  { label: "π", latex: "\\pi" },
  { label: "θ", latex: "\\theta" },
];

/** MathLive registers `<math-field>` on import; load it once, in the browser only. */
let mathliveReady: Promise<boolean> | null = null;
function loadMathlive(): Promise<boolean> {
  mathliveReady ??= import("mathlive")
    .then(({ MathfieldElement }) => {
      // Fonts come from mathlive/fonts.css; no sounds (avoids 404s).
      MathfieldElement.fontsDirectory = null;
      MathfieldElement.soundsDirectory = null;
      return true;
    })
    .catch(() => {
      mathliveReady = null;
      return false;
    });
  return mathliveReady;
}

/**
 * "Insert equation" dialog (matches the admin portal): MathLive visual
 * input, Inline / Block toggle, quick inserts and a live KaTeX preview.
 * Falls back to a plain LaTeX box if MathLive can't load.
 */
export function ForumMathFormulaDialog({
  open,
  mode = "inline",
  onClose,
  onConfirm,
}: ForumMathFormulaDialogProps) {
  const titleId = useId();
  const fieldRef = useRef<MathfieldElement | null>(null);
  const fallbackRef = useRef<HTMLTextAreaElement>(null);
  const [latex, setLatex] = useState("");
  const [activeMode, setActiveMode] = useState<MathFormulaMode>(mode);
  const [editor, setEditor] = useState<"loading" | "mathlive" | "fallback">("loading");
  const [openedAt, setOpenedAt] = useState<boolean>(false);

  // Reset each time the dialog opens (render-time sync).
  if (open !== openedAt) {
    setOpenedAt(open);
    if (open) {
      setLatex("");
      setActiveMode(mode);
    }
  }

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void loadMathlive().then((ok) => {
      if (!cancelled) setEditor(ok ? "mathlive" : "fallback");
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Focus the input once it exists.
  useEffect(() => {
    if (!open || editor === "loading") return;
    const frame = requestAnimationFrame(() => {
      if (editor === "mathlive") {
        fieldRef.current?.setValue?.("", { silenceNotifications: true });
        fieldRef.current?.focus();
      } else {
        fallbackRef.current?.focus();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open, editor]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const preview = useMemo(() => {
    const tex = latex.trim();
    if (!tex) return "";
    return katex.renderToString(tex, {
      displayMode: activeMode === "block",
      throwOnError: false,
      strict: "ignore",
      trust: false,
      output: "html",
    });
  }, [activeMode, latex]);

  if (!open) return null;

  const insertSnippet = (snippet: string) => {
    const field = fieldRef.current;
    if (editor === "mathlive" && field?.executeCommand) {
      // MathLive ignores commands while unfocused (e.g. after clicking Block).
      field.focus();
      field.executeCommand(["insert", snippet]);
      setLatex(field.value);
      return;
    }
    const next = `${latex}${snippet}`;
    setLatex(next);
    fallbackRef.current?.focus();
  };

  const confirm = () => {
    const value = (editor === "mathlive" ? fieldRef.current?.value : latex)?.trim() ?? "";
    if (!value) return;
    onConfirm(value, activeMode);
    onClose();
  };

  const modeButton = (value: MathFormulaMode, label: string) => (
    <button
      type="button"
      onClick={() => setActiveMode(value)}
      aria-pressed={activeMode === value}
      className={cn(
        "h-8 rounded-md px-3 text-caption font-semibold transition-colors",
        activeMode === value
          ? "bg-orange-500 text-white shadow-sm"
          : "text-neutral-600 hover:bg-white hover:text-neutral-900"
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-5 py-3.5">
          <h2 id={titleId} className="inline-flex items-center gap-2 text-body font-bold text-neutral-900">
            <Sigma className="size-4 text-orange-500" aria-hidden />
            Insert equation
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
            aria-label="Close"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="inline-flex rounded-lg bg-section-cream p-1" role="group" aria-label="Equation style">
            {modeButton("inline", "Inline")}
            {modeButton("block", "Block")}
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white p-3 focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">
            {editor === "loading" ? (
              <p className="flex h-12 items-center gap-2 text-caption text-neutral-500">
                <Loader2 className="size-4 animate-spin text-orange-500" aria-hidden />
                Loading equation editor…
              </p>
            ) : editor === "mathlive" ? (
              <math-field
                ref={(node: HTMLElement | null) => {
                  fieldRef.current = node as MathfieldElement | null;
                }}
                class="forum-math-field block min-h-12 w-full text-lg"
                aria-label="Equation"
                onInput={(event) =>
                  setLatex((event.currentTarget as MathfieldElement).value ?? "")
                }
              />

            ) : (
              <textarea
                ref={fallbackRef}
                value={latex}
                onChange={(event) => setLatex(event.target.value)}
                rows={3}
                placeholder="Type LaTeX, e.g. \frac{a}{b}"
                aria-label="Equation in LaTeX"
                className="w-full resize-y bg-transparent font-mono text-body-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
              />
            )}
          </div>

          <div className="space-y-2">
            <p className="text-caption font-semibold text-neutral-600">Quick insert</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_INSERTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => insertSnippet(item.latex)}
                  disabled={editor === "loading"}
                  className="h-8 rounded-md border border-neutral-200 bg-white px-2.5 text-caption font-medium text-neutral-700 transition-colors hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 disabled:opacity-50"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {preview ? (
            <div className="space-y-1.5 rounded-lg border border-section-beige bg-section-cream/60 p-3">
              <p className="text-caption font-semibold text-neutral-600">Preview</p>
              <div
                className="overflow-x-auto text-body text-neutral-900"
                dangerouslySetInnerHTML={{ __html: preview }}
              />
            </div>
          ) : null}
        </div>

        <footer className="flex justify-end gap-2 border-t border-neutral-100 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-body-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={!latex.trim()}
            className="btn-primary h-9 rounded-lg px-4 text-body-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            Insert equation
          </button>
        </footer>
      </div>
    </div>
  );
}
