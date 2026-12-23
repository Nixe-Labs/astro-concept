// The drafted headline's timing (RackTitle): each line types in as an outline, then its words fill. Pure, so tested.
import { isValidElement, type ReactNode } from "react";

/** How many characters a line shows (strings, numbers, and elements' children). */
export function textLength(node: ReactNode): number {
  if (node == null || typeof node === "boolean") return 0;
  if (typeof node === "string" || typeof node === "number") return String(node).length;
  if (Array.isArray(node)) return node.reduce((n: number, x: ReactNode) => n + textLength(x), 0);
  if (isValidElement<{ children?: ReactNode }>(node)) return textLength(node.props.children);
  return 0;
}

/** When each line starts typing, how long it types (by its length), and when its words fill in, in seconds. */
export function draftTimes(lengths: number[], delay = 0) {
  return lengths.map((len, i) => {
    const t0 = delay + i * 0.22;
    const td = Math.min(0.9, Math.max(0.35, len * 0.035));
    return { t0, td, tf: t0 + td + 0.05 };
  });
}

/** A word's share of its line's draft (`from`, `len`: characters into the line): it types while the line's caret
 * crosses it, and fills as the line's fill sweeps past it, once the whole line has typed. */
export function wordTimes(line: { t0: number; td: number; tf: number }, length: number, from: number, len: number) {
  const per = line.td / Math.max(1, length);
  return { t0: line.t0 + from * per, td: len * per, tf: line.tf + (from / Math.max(1, length)) * 0.3 };
}
