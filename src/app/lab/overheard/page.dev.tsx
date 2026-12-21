"use client";
import Overheard from "@/components/home/Overheard";

/** Dev-only: the Overheard scene with room above and below to judge the pin and the arrivals. */
export default function Lab() {
  return (
    <>
      <div style={{ height: "40svh" }} />
      <Overheard />
      <div style={{ height: "80svh" }} />
    </>
  );
}
