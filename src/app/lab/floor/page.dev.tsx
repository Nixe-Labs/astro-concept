"use client";
import FloorPlan from "@/components/home/FloorPlan";

/** Dev-only: scene 3 with room above and below, so the pin and scrub can be judged. */
export default function Lab() {
  return (
    <>
      <div style={{ height: "40svh" }} />
      <FloorPlan />
      <div style={{ height: "80svh" }} />
    </>
  );
}
