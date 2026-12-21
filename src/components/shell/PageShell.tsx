"use client";
import { ViewTransition, useEffect } from "react";
import { usePathname } from "next/navigation";
import CueObserver from "./CueObserver";
import { sound } from "@/lib/sound";

/** Every page change: the old page dims away and a camera iris opens on the new one (shell.css). Keyed by path. */
export default function PageShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  useEffect(() => sound.iris(), [pathname]);
  return (
    <ViewTransition key={pathname} enter="sh-in" exit="sh-out" default="none">
      <main id="main" className="sh-main" tabIndex={-1}>
        {children}
        <CueObserver key={pathname} />
      </main>
    </ViewTransition>
  );
}
