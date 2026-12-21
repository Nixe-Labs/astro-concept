"use client";
import Occasions from "@/components/home/Occasions";

/** Dev-only: the occasions scene between stand-ins for its neighbours' cues (the print before, reviews after). */
export default function Lab() {
  return (
    <>
      <div style={{ height: "40svh" }} data-cue="darkroom" />
      <Occasions />
      <div style={{ height: "80svh" }} data-cue="amber" />
    </>
  );
}
