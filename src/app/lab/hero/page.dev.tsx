"use client";
import Hero from "@/components/home/Hero";

/** Dev-only: the hero at the top of the page, as on home, with room below to judge the scroll-out. */
export default function HeroLab() {
  return (
    <>
      <Hero />
      <div data-cue="dim" style={{ height: "120svh" }} />
    </>
  );
}
