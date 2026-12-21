"use client";
import { useEffect } from "react";
import { restoreSound, useSound } from "@/lib/sound";

/** Nav toggle for the synthesised sound. Off by default; remembers the choice. */
export default function SoundToggle() {
  const enabled = useSound((s) => s.enabled);
  const toggle = useSound((s) => s.toggle);
  useEffect(() => restoreSound(), []);
  return (
    <button type="button" className="ui-sound" aria-pressed={enabled} aria-label={enabled ? "Sound off" : "Sound on"} onClick={toggle}>
      <i /><i /><i /><i />
    </button>
  );
}
