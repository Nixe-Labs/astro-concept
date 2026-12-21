"use client";
import RunSheet from "@/components/home/RunSheet";

/** Dev-only: the run sheet between stand-ins for its neighbours' cues (the film strip before, booking after). */
export default function Lab() {
  return (
    <>
      <div style={{ height: "40svh" }} data-cue="neon" />
      <RunSheet />
      <div style={{ height: "80svh" }} data-cue="electric" />
    </>
  );
}
