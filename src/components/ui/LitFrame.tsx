"use client";
import { ViewTransition, type CSSProperties, type ReactNode } from "react";
import { asset, type ImageAsset, type VideoAsset } from "@/lib/media";
import { srcSetOf } from "@/lib/img";
import LazyVideo from "./LazyVideo";

interface Props {
  media: VideoAsset | ImageAsset;
  /** CSS aspect-ratio of the screen, default "9 / 16" (their phone footage) */
  ratio?: string;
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
 * Footage framing rule: their tall phone clips shown at their own shape, in a thin frame. Keeps phone footage sharp on
 * any screen.
 */
export default function LitFrame({
  media, ratio = "9 / 16", vtName, segment, autoPlay = true, priority = false, sizes = "(min-width: 900px) 32vw, 80vw",
  className = "", children,
}: Props) {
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
    <div className={`ui-frame ${className}`}>
      {vtName ? <ViewTransition name={vtName} share="sh-morph">{screen}</ViewTransition> : screen}
    </div>
  );
}
