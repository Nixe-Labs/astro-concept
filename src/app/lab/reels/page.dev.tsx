"use client";
import { useState } from "react";
import FilmStrip from "@/components/home/FilmStrip";
import Lightbox from "@/components/ui/Lightbox";
import { clips, photos } from "@/lib/media";

// what an occasion gallery will hand the shared Lightbox: landscape and portrait photos, and a clip
const GALLERY = [photos.scanpan2, photos.scanpan3, clips.corpScanpan];

/** Dev-only: the film strip between stand-ins for its neighbours' cues (the reviews before, the run sheet after). */
export default function Lab() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div style={{ height: "40svh" }} data-cue="amber" />
      <FilmStrip />
      <div style={{ height: "80svh", display: "grid", placeItems: "center" }} data-cue="work">
        <button
          type="button" id="lab-gallery" className="t-label"
          onClick={(e) => {
            e.currentTarget.focus();
            setOpen(0);
          }}
        >
          Lab · gallery lightbox
        </button>
      </div>
      <Lightbox items={GALLERY} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </>
  );
}
