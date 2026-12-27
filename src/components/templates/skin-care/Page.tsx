import { ViewTransition, type ReactNode } from "react";

const MOTION = { "sc-forward": "sc-forward", "sc-back": "sc-back", "sc-tab": "sc-tab", default: "none" };

/**
 * Wraps each page so moving between pages is animated. The link decides how, with
 * transitionTypes: sc-forward (going deeper), sc-back, or sc-tab (switching section).
 */
export default function Page({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={MOTION} exit={MOTION} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
