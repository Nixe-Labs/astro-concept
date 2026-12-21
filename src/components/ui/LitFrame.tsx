"use client";
import { ViewTransition, type CSSProperties, type ReactNode } from "react";
import { asset, type ImageAsset, type VideoAsset } from "@/lib/media";
import { srcSetOf } from "@/lib/img";
import LazyVideo from "./LazyVideo";

interface Props {
  media: VideoAsset | ImageAsset;
  /** CSS aspect-ratio of the screen, default "9 / 16" (their phone footage) */
  ratio?: string;
  /** glow colour, default the current cue */
  glow?: string;
  /** shared-element name for the page morph (React ViewTransition), e.g. "occ-weddings" */
  vtName?: string;
  segment?: [number, number];
  autoPlay?: boolean;
  priority?: boolean;
  sizes?: string;
  className?: string;
  children?: ReactNode;
}

const isVideo = (m: VideoAsset | ImageAsset): m is VideoAsset => "poster" in m;

/**
 * Footage framing rule (spec §5): a tall clip lit like a screen in a dark room, with a soft blurred glow of itself
 * behind it. Keeps phone footage sharp on any screen.
 */
export default function LitFrame({
  media, ratio = "9 / 16", glow, vtName, segment, autoPlay = true, priority = false, sizes = "(min-width: 900px) 32vw, 80vw",
  className = "", children,
}: Props) {
  const poster = isVideo(media) ? media.poster : media.src;
  const screen = (
    <div className="ui-frame__screen" style={{ "--ratio": ratio } as CSSProperties} data-cursor="frame">
      {isVideo(media) ? (
        <LazyVideo asset={media} segment={segment} autoPlay={autoPlay} priority={priority} />
      ) : (
        <img
          src={asset(media.src)} srcSet={srcSetOf(media)} sizes={sizes} alt={media.alt} width={media.w} height={media.h}
          loading={priority ? "eager" : "lazy"} decoding="async"
        />
      )}
      <span className="ui-frame__glare" aria-hidden />
      {children}
    </div>
  );
  return (
    <div className={`ui-frame ${className}`} style={glow ? ({ "--glow": glow } as CSSProperties) : undefined}>
      <div className="ui-frame__glow" aria-hidden>
        <img src={asset(poster)} alt="" loading="lazy" decoding="async" />
      </div>
      {vtName ? <ViewTransition name={vtName} share="sh-morph">{screen}</ViewTransition> : screen}
    </div>
  );
}
