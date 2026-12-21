"use client";
import PrintScene from "@/components/home/PrintScene";

/** Dev-only: scene 5, the print, with room above and below to judge its reveals. */
export default function PrintLab() {
  return (
    <>
      <div style={{ height: "40svh" }} />
      <PrintScene />
      <div style={{ height: "80svh" }} />
    </>
  );
}
