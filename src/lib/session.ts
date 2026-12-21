import type { Tier } from "./tier.ts";

/** The 3·2·1 opening plays once per session on a plain visit to home (spec §7.1). `pathname` excludes the base path. */
export function shouldPlayIntro(o: { pathname: string; hash: string; search: string; played: boolean; tier: Tier }): boolean {
  const q = new URLSearchParams(o.search);
  if (o.tier === "calm") return false;
  if (q.get("intro") === "1") return true;
  if (q.get("intro") === "0" || q.has("type")) return false;
  return o.pathname === "/" && !o.hash && !o.played;
}

export const INTRO_KEY = "astro:intro-played";
