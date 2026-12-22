"use client";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { asset, clips, printSets } from "@/lib/media";
import { rig, SHOTS, setShot } from "@/lib/rig";

const AstroScene = dynamic(() => import("@/components/astro/AstroScene"), { ssr: false });
const CLIPS = [clips.heroPortrait.src, clips.mWelcomeNames.src].map(asset);
const clip = { current: 0 };
const PRINT = printSets.wedding.map((c) => asset(c.src));

/** Lab: Astro alone. ?shot=face|hero|roam|snap|made|print&power=&stage=&screen=&q=full|light&fx=&smile=1&face=ring|happy|wink|wow&wave=&dance=&print= */
export default function RobotLab() {
  const q = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
  useEffect(() => {
    const n = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d);
    setShot(SHOTS[(q.get("shot") ?? "hero") as keyof typeof SHOTS]);
    Object.assign(rig, { power: n("power", 1), stage: n("stage", 1), screen: n("screen", 1), frameX: n("fx", 0), frameY: n("fy", 0), back: n("back", 1), smile: n("smile", 0), face: q.get("face") ?? "ring", wave: n("wave", 0), dance: n("dance", 0), print: n("print", 0) });
  });
  return (
    <div style={{ position: "fixed", inset: 0, background: "#f2f0eb", zIndex: 200 }}>
      <AstroScene quality={(q.get("q") as "full" | "light") ?? "full"} clips={CLIPS} clip={clip} print={PRINT} />
    </div>
  );
}
