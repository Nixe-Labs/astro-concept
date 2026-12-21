"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { asset, type VideoAsset } from "@/lib/media";
import { useTier } from "@/lib/stage";
import { Play } from "./icons";

interface Props {
  asset: VideoAsset;
  loop?: boolean;
  /** play only [start, end] seconds, looping inside it */
  segment?: [number, number];
  autoPlay?: boolean;
  fit?: "cover" | "contain";
  position?: string;
  /** above the fold: load the poster eagerly with high priority */
  priority?: boolean;
  className?: string;
  label?: string;
  onReady?: () => void;
}

/**
 * A muted clip that only loads and plays while it's on screen (full tier). The poster is a real <img> underneath, so a
 * phone that blocks autoplay (Low Power Mode, in-app browsers) still shows a finished frame; light/calm tiers get a
 * tap-to-play button instead of autoplay.
 */
export default function LazyVideo({
  asset: a, loop = true, segment, autoPlay = true, fit = "cover", position, priority = false, className = "", label, onReady,
}: Props) {
  const tier = useTier();
  const wrap = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"idle" | "playing" | "blocked">("idle");
  const [paused, setPaused] = useState(true);
  const auto = autoPlay && tier === "full";

  const start = () => {
    const v = vid.current;
    if (!v) return;
    v.muted = true;
    if (!v.getAttribute("src")) v.src = asset(a.src);
    v.play().catch(() => setState((s) => (s === "playing" ? s : "blocked")));
  };

  useEffect(() => {
    const w = wrap.current, v = vid.current;
    if (!w || !v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && auto) start();
        else if (!e.isIntersecting && !v.paused) v.pause();
      },
      { threshold: 0.2 },
    );
    io.observe(w);
    const onPlaying = () => {
      setState("playing");
      setPaused(false);
      onReady?.();
    };
    const onMeta = () => {
      if (segment) v.currentTime = segment[0];
    };
    const onTime = () => {
      if (segment && (v.currentTime >= segment[1] || v.currentTime < segment[0] - 0.3)) v.currentTime = segment[0];
    };
    // keeps the frame it stopped on; without autoplay (or once the tier drops) a paused clip offers the play button
    const onPause = () => setPaused(true);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("pause", onPause);
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("timeupdate", onTime);
    return () => {
      io.disconnect();
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("timeupdate", onTime);
      v.pause();
    };
    // `start` and `onReady` are stable enough; re-running on them would restart playback
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.src, auto, segment?.[0], segment?.[1]]);

  const showPlay = auto ? state === "blocked" : paused;

  return (
    <div
      ref={wrap}
      className={`ui-video${state === "playing" ? " is-playing" : ""} ${className}`}
      style={{ "--fit": fit, "--pos": position } as CSSProperties}
    >
      <img
        className="ui-video__poster" src={asset(a.poster)} alt={a.alt} width={a.w} height={a.h}
        loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async"
      />
      <video ref={vid} className="ui-video__el" muted playsInline loop={loop && !segment} preload="none" aria-hidden tabIndex={-1} />
      {showPlay && (
        <button type="button" className="ui-video__play" onClick={start} aria-label={`Play: ${label ?? a.alt}`} data-cursor="link">
          <Play />
        </button>
      )}
    </div>
  );
}
