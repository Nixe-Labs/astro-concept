"use client";
import { useEffect } from "react";
import { setCue } from "@/lib/stage";
import { CUE_NAMES, type Cue } from "@/lib/cues";

/**
 * Relights the stage from whichever [data-cue] element crosses the middle of the screen. Nested cues win over their
 * parents (an occasion row inside the occasions section). Mounted once per page by <PageShell/>.
 */
export default function CueObserver() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-cue]")];
    if (!els.length) return;
    const live = new Set<HTMLElement>();
    const pick = () => {
      const inner = [...live].filter((el) => ![...live].some((o) => o !== el && el.contains(o)));
      const cue = inner[0]?.dataset.cue as Cue | undefined;
      if (cue && (CUE_NAMES as readonly string[]).includes(cue)) setCue(cue);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) live.add(e.target as HTMLElement);
          else live.delete(e.target as HTMLElement);
        }
        pick();
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
