import { asset, type ImageAsset } from "./media.ts";

/** The manifest's srcSet with the base path applied to every candidate. */
export const srcSetOf = (img: ImageAsset) =>
  img.srcSet
    .split(",")
    .map((c) => {
      const [url, w] = c.trim().split(/\s+/);
      return `${asset(url)} ${w}`;
    })
    .join(", ");
