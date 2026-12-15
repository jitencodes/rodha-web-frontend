import type { DetailedHTMLProps, HTMLAttributes } from "react";

/** `<math-field>` (MathLive web component) in JSX. React 19 passes `class` and `on*` events through. */
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "math-field": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        class?: string;
      };
    }
  }
}
