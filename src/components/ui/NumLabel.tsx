import type { ReactNode } from "react";

/**
 * A section's label as nixe numbers them on home: "01 / OCCASIONS" on a hairline across the column, the name at the right.
 * Without a number (the occasion pages, which keep their look) it's the plain label.
 */
export default function NumLabel({ n, children }: { n?: string; children: ReactNode }) {
  if (!n) return <p className="t-label">{children}</p>;
  return (
    <p className="t-label ui-num">
      <span className="ui-num__n" aria-hidden>{n} / </span>
      {children}
      <span className="ui-num__brand" aria-hidden>Astro</span>
    </p>
  );
}
