import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { asset, clips, photos, printSets, reels, reviewPhotos, type ImageAsset, type VideoAsset } from "../../src/lib/media.ts";

const PUBLIC = join(import.meta.dirname, "../../public");
const MB = 1024 * 1024;
const onDisk = (url: string) => join(PUBLIC, url);
const urlsOf = (srcSet: string) => srcSet.split(",").map((c) => c.trim().split(/\s+/)[0]);

const videos: VideoAsset[] = [...Object.values(reels), ...Object.values(clips)];
const images: ImageAsset[] = [...Object.values(photos), ...Object.values(printSets).flat(), ...reviewPhotos];

const sizeOf = (dir: string): number =>
  readdirSync(dir, { withFileTypes: true }).reduce(
    (sum, e) => sum + (e.isDirectory() ? sizeOf(join(dir, e.name)) : statSync(join(dir, e.name)).size),
    0,
  );

test("every manifest src, poster and srcSet candidate exists under public/media", () => {
  const urls = [...videos.flatMap((v) => [v.src, v.poster]), ...images.flatMap((i) => [i.src, ...urlsOf(i.srcSet)])];
  for (const url of urls) {
    assert.match(url, /^\/media\//, url);
    assert.ok(existsSync(onDisk(url)), `missing ${url}`);
  }
  for (const i of images) assert.match(i.srcSet, /^(\/media\/\S+ \d+w)(, \/media\/\S+ \d+w)*$/, i.srcSet);
});

test("public/media stays under 60 MB", () => {
  assert.ok(sizeOf(join(PUBLIC, "media")) < 60 * MB);
});

test("every clip and reel is at most 3.2 MB", () => {
  for (const v of videos) assert.ok(statSync(onDisk(v.src)).size <= 3.2 * MB, `${v.src} is too big`);
});

test("6 review photos (4:5) and 4 images per print set", () => {
  assert.equal(reviewPhotos.length, 6);
  for (const p of reviewPhotos) assert.equal(p.w * 5, p.h * 4, p.src);
  for (const set of Object.values(printSets)) assert.equal(set.length, 4);
  assert.deepEqual(Object.keys(printSets).sort(), ["birthday", "corporate", "gala", "wedding"]);
  for (const a of [...videos, ...images]) assert.ok(a.alt.trim().length > 0, `${a.src} needs alt text`);
});

test("asset() prefixes NEXT_PUBLIC_BASE_PATH", () => {
  process.env.NEXT_PUBLIC_BASE_PATH = "/astro-concept";
  assert.equal(asset("/media/v/a.mp4"), "/astro-concept/media/v/a.mp4");
  delete process.env.NEXT_PUBLIC_BASE_PATH;
  assert.equal(asset("/media/v/a.mp4"), "/media/v/a.mp4");
});

let hasFfprobe = true;
try {
  execFileSync("ffprobe", ["-version"], { stdio: "ignore" });
} catch {
  hasFfprobe = false;
}

const probe = (url: string) => {
  const out = execFileSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration",
    "-of", "json", onDisk(url),
  ]).toString();
  const j = JSON.parse(out);
  return { w: j.streams[0].width as number, h: j.streams[0].height as number, d: Number(j.format.duration) };
};

// Layout reserves w×h boxes and scenes read duration, so the manifest must match the files.
test("manifest w, h and duration match the encoded files", { skip: !hasFfprobe && "ffprobe not installed" }, () => {
  for (const v of videos) {
    const p = probe(v.src);
    assert.deepEqual([p.w, p.h], [v.w, v.h], v.src);
    assert.ok(Math.abs(p.d - v.duration) < 0.05, `${v.src}: ${p.d} vs ${v.duration}`);
    const poster = probe(v.poster);
    assert.equal(poster.w, v.w, `${v.poster} width`);
  }
  for (const i of images) {
    const p = probe(i.src);
    assert.deepEqual([p.w, p.h], [i.w, i.h], i.src);
  }
});
