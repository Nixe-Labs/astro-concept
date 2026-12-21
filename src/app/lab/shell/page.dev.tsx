"use client";
import RackTitle from "@/components/ui/RackTitle";
import CtaButton from "@/components/ui/CtaButton";
import GoogleBadge from "@/components/ui/GoogleBadge";
import Logo from "@/components/ui/Logo";
import LazyVideo from "@/components/ui/LazyVideo";
import LitFrame from "@/components/ui/LitFrame";
import { flash } from "@/lib/flash";
import { CUE_NAMES } from "@/lib/cues";
import { clips } from "@/lib/media";

/** Dev-only: the shell primitives and every lighting cue. */
export default function ShellLab() {
  return (
    <>
      <section className="u-section u-wrap" style={{ minHeight: "100svh", paddingTop: "calc(var(--ticker-h) + var(--nav-h) + 40px)" }} data-cue="indigo">
        <p className="t-label">Lab · shell</p>
        <RackTitle as="h1" className="t-display" lines={["The future of", "capturing", <em key="m" className="t-serif">moments</em>]} />
        <p className="t-lead" style={{ maxWidth: 520, margin: "24px 0" }}>Rack-focus title, CTAs, Google badge, logo blink, flash.</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <CtaButton href="#book">Book your event</CtaButton>
          <CtaButton variant="ghost" icon="none" onClick={() => void flash({ streak: true })}>Fire the flash</CtaButton>
          <GoogleBadge />
          <Logo blink />
        </div>
      </section>
      <section id="lab-media" className="u-section u-wrap" data-cue="party" style={{ display: "grid", gap: 32, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", alignItems: "center", padding: "80px 0" }}>
        <div style={{ aspectRatio: "16 / 10", borderRadius: 18, overflow: "hidden" }}>
          <LazyVideo asset={clips.mDancers} />
        </div>
        <LitFrame media={clips.wedSam2} className="lab-frame" />
      </section>
      {CUE_NAMES.map((c) => (
        <section key={c} id={c} data-cue={c} className="u-section u-wrap" style={{ minHeight: "70svh", display: "grid", placeItems: "center" }}>
          <RackTitle className="t-display" lines={[`Cue · ${c}`]} />
        </section>
      ))}
      <section id="book" className="u-section u-wrap" style={{ minHeight: "60svh" }} data-cue="electric">
        <RackTitle className="t-display" lines={["#book"]} />
      </section>
    </>
  );
}
