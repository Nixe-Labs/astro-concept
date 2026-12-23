"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, Noise, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import Robot from "./Robot";
import { flash } from "@/lib/flash";
import { live, rig, studioLit, type Shot } from "@/lib/rig";
import { useStage } from "@/lib/stage";

const BLACK = new THREE.Color("#050505");
// renders as the bone of the pages below (#f2f0eb, after tone mapping): the studio runs straight into them
const STUDIO = new THREE.Color("#fdfbf6").multiplyScalar(1.05);

/**
 * The camera eases toward rig.cam (so scroll and timelines never jolt it), standing rig.back times further off on a
 * tall screen; rig.frameX/Y slide the picture so Astro sits beside the headline, not behind it.
 */
function CameraRig() {
  const { camera, size } = useThree();
  useFrame((_, dt) => {
    if (!live.primed) Object.assign(live, { cam: { ...rig.cam }, frameX: rig.frameX, frameY: rig.frameY, back: rig.back, turn: rig.turn, glide: rig.glide, primed: true });
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 4.5);
    const c = live.cam;
    for (const key of Object.keys(c) as (keyof Shot)[]) c[key] += (rig.cam[key] - c[key]) * k;
    live.frameX += (rig.frameX - live.frameX) * k;
    live.frameY += (rig.frameY - live.frameY) * k;
    live.back += (rig.back - live.back) * k;
    live.turn += (rig.turn - live.turn) * k;
    live.glide += (rig.glide - live.glide) * k;
    live.xray += (rig.xray - live.xray) * k;

    const cam = camera as THREE.PerspectiveCamera;
    const back = live.back;
    cam.position.set(c.tx + (c.x - c.tx) * back, c.ty + (c.y - c.ty) * back, c.tz + (c.z - c.tz) * back);
    cam.lookAt(c.tx, c.ty, c.tz);
    cam.fov = c.fov;
    cam.setViewOffset(size.width, size.height, -live.frameX * size.width, live.frameY * size.height, size.width, size.height);
    cam.updateProjectionMatrix();
  });
  return null;
}

/** The studio lights come up with rig.stage: black → a warm white cyclorama, lit like a product shoot. */
function Lights() {
  const { scene } = useThree();
  const key = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.HemisphereLight>(null);
  const bg = useRef(new THREE.Color());

  useFrame(() => {
    // the X-ray view turns the studio down to near black, all the way by the halfway point where Astro swaps surfaces
    const st = rig.stage * studioLit(live.xray);
    scene.environmentIntensity = 0.05 + 0.95 * st;
    if (key.current) key.current.intensity = 2.2 * st;
    if (fill.current) fill.current.intensity = 1.1 * st;
    bg.current.lerpColors(BLACK, STUDIO, st);
    if (scene.background instanceof THREE.Color) scene.background.copy(bg.current);
  });

  return (
    <>
      <directionalLight
        ref={key} position={[-5, 11, 7]} color="#fffaf2" intensity={0} castShadow
        shadow-mapSize={[512, 512]} shadow-bias={-0.0004} shadow-radius={8}
        shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={8} shadow-camera-bottom={-3}
      />
      <hemisphereLight ref={fill} args={["#ffffff", "#e9e4da", 0]} />
    </>
  );
}

/** Studio reflections for the glossy shell and the black glass face: softboxes round a white room. */
function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#a8a49c"]} />
      <Lightformer form="rect" intensity={2.4} scale={[12, 4, 1]} position={[0, 10, 3]} target={[0, 3, 0]} />
      <Lightformer form="rect" intensity={3.2} scale={[1.5, 11, 1]} position={[-8, 4, 3]} target={[0, 4, 0]} />
      <Lightformer form="rect" intensity={1.3} scale={[1, 11, 1]} position={[8, 4, -1]} target={[0, 4, 0]} />
      <Lightformer form="rect" intensity={0.45} scale={[10, 2.5, 1]} position={[0, 2, 10]} target={[0, 3, 0]} />
      <Lightformer form="ring" intensity={1.6} scale={1.6} position={[3.5, 6, 7]} target={[0, 4.5, 0]} />
    </Environment>
  );
}

/**
 * ContactShadows draws into its own target counting on the renderer to clear it first, to transparent (no shadow). The
 * effect composer turns clearing off, so everything Astro rolled over stayed printed on the floor, and this opaque
 * canvas clears to black (all shadow). So clearing, to transparent, is on just for that pass: placed either side of it,
 * since frame callbacks run in mount order.
 */
const clearAlpha = { was: 1 };
function ShadowClear({ on }: { on: boolean }) {
  useFrame(({ gl }) => {
    if (on) clearAlpha.was = gl.getClearAlpha();
    gl.autoClear = on;
    gl.setClearAlpha(on ? 0 : clearAlpha.was);
  });
  return null;
}

/** The studio floor: invisible but for the shadows on it, so it runs seamlessly into the white wall. */
function Floor({ rich }: { rich: boolean }) {
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[40, 72]} />
        <shadowMaterial transparent opacity={0.13} />
      </mesh>
      <ShadowClear on />
      <ContactShadows position={[0, 0.005, 0]} scale={9} blur={2.4} far={3} opacity={rich ? 0.8 : 0.6} resolution={rich ? 512 : 256} color="#3a352c" />
      <ShadowClear on={false} />
    </>
  );
}

/**
 * The screen's clips: each gets its own muted, looping <video> and texture the first time it's asked for, and the
 * screen switches to it only once it has a frame (a texture whose video is still loading must never be uploaded).
 * The others pause.
 */
function Astro({ clips, clip, print, active }: { clips: string[]; clip: { current: number }; print?: string[]; active: boolean }) {
  const [tex, setTex] = useState<THREE.VideoTexture | null>(null);
  const printTex = usePrint(print);
  const cache = useRef(new Map<number, { v: HTMLVideoElement; t: THREE.VideoTexture }>());
  const want = useRef(-1);

  const show = (i: number) => {
    want.current = i;
    let e = cache.current.get(i);
    if (!e) {
      const v = document.createElement("video");
      Object.assign(v, { muted: true, playsInline: true, loop: true, crossOrigin: "anonymous", preload: "auto" });
      v.setAttribute("playsinline", "");
      v.src = clips[i];
      const t = new THREE.VideoTexture(v);
      t.colorSpace = THREE.SRGBColorSpace;
      e = { v, t };
      cache.current.set(i, e);
    }
    const { v, t } = e;
    cache.current.forEach((x, k) => k !== i && x.v.pause());
    v.play().catch(() => {});
    if (v.readyState >= v.HAVE_CURRENT_DATA) setTex(t);
    else v.addEventListener("loadeddata", () => want.current === i && setTex(t), { once: true });
  };

  useEffect(() => {
    show(clip.current);
    const all = cache.current;
    return () => {
      all.forEach(({ v, t }) => {
        v.pause();
        v.removeAttribute("src");
        v.load();
        t.dispose();
      });
      all.clear();
    };
    // the clip list is fixed for the scene's life
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame(() => {
    if (want.current !== clip.current) show(clip.current);
  });
  // off screen, the screen's clip stops decoding too
  useEffect(() => {
    const e = cache.current.get(want.current);
    if (active) e?.v.play().catch(() => {});
    else e?.v.pause();
  }, [active]);
  // a tap on Astro takes your picture: it smiles, the flash fires
  const snap = () => {
    if (rig.smile) return;
    rig.smile = 1;
    void flash({ strength: 0.85 }).then(() => setTimeout(() => (rig.smile = 0), 900));
  };
  return (
    <group
      onClick={(e) => (e.stopPropagation(), snap())}
      // the canvas says "link" while over Astro: the custom cursor grows, a plain one turns to a hand
      onPointerOver={(e) => ((e.nativeEvent.target as HTMLElement).dataset.cursor = "link")}
      onPointerOut={(e) => delete (e.nativeEvent.target as HTMLElement).dataset.cursor}
    >
      <Robot screen={tex} print={printTex} />
    </group>
  );
}

/** The print Astro hands out: four cells of one burst on white paper, drawn once its photos have loaded. */
function usePrint(cells: string[] | undefined) {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    if (!cells?.length) return;
    let t: THREE.CanvasTexture | null = null;
    let gone = false;
    Promise.all(cells.map((src) => new Promise<HTMLImageElement>((ok, no) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => ok(img);
      img.onerror = no;
      img.src = src;
    }))).then((imgs) => {
      if (gone) return;
      const W = 500, H = 620, pad = 22, gap = 12;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d")!;
      g.fillStyle = "#fbfaf7";
      g.fillRect(0, 0, W, H);
      const cw = (W - pad * 2 - gap) / 2, ch = cw * 1.25;
      imgs.forEach((img, i) => g.drawImage(img, pad + (i % 2) * (cw + gap), pad + Math.floor(i / 2) * (ch + gap), cw, ch));
      g.fillStyle = "#121212";
      g.font = "700 15px system-ui, sans-serif";
      g.fillText("ASTRO PHOTOBOT", pad, H - 24);
      t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      setTex(t);
    }, () => {});
    return () => {
      gone = true;
      t?.dispose();
    };
  }, [cells]);
  return tex;
}

/** Calls onReady once the first frames have drawn (shaders compiled, environment baked). */
function Ready({ onReady }: { onReady?: () => void }) {
  const n = useRef(0);
  useFrame(() => {
    if (++n.current === 3) onReady?.();
  });
  return null;
}

/** Pointer → rig.look (fine pointers); touch screens get a slow idle glance instead. */
function Gaze() {
  const moved = useRef(0);
  useEffect(() => {
    const on = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      moved.current = performance.now();
      const cx = innerWidth * (0.5 + rig.frameX), cy = innerHeight * 0.3;
      rig.lookX = Math.max(-1, Math.min(1, (e.clientX - cx) / (innerWidth * 0.45)));
      rig.lookY = Math.max(-1, Math.min(1, -(e.clientY - cy) / (innerHeight * 0.5)));
    };
    addEventListener("pointermove", on, { passive: true });
    return () => removeEventListener("pointermove", on);
  }, []);
  useFrame(({ clock }) => {
    if (performance.now() - moved.current < 4000) return;
    const t = clock.elapsedTime;
    rig.lookX = Math.sin(t * 0.31) * 0.35 + Math.sin(t * 0.13) * 0.15;
    rig.lookY = Math.sin(t * 0.23) * 0.12;
  });
  return null;
}

export interface SceneProps {
  /** full: reflections, bloom, grain; light: the same scene, plainer */
  quality: "full" | "light";
  clips: string[];
  clip: { current: number };
  /** the print's four photos */
  print?: string[];
  /** false while the stage is off screen: no frames are drawn */
  active?: boolean;
  onReady?: () => void;
  className?: string;
}

/** Astro in a white studio. Loaded only in the browser (next/dynamic, ssr: false). */
export default function AstroScene({ quality, clips, clip, print, onReady, className, active = true }: SceneProps) {
  const full = quality === "full";
  // a capped pixel ratio with 2× multisampling holds 60 fps on a Retina laptop and looks the same (measured: ratio
  // 1.75 with 4× dropped frames; 1.5 with none stair-stepped the glass rim)
  const [dpr, setDpr] = useState<number>(() => Math.min(devicePixelRatio, 1.5));

  return (
    <Canvas
      className={className}
      shadows="percentage"
      frameloop={active ? "always" : "never"}
      dpr={dpr}
      flat={full}
      gl={{ antialias: !full, powerPreference: "high-performance", alpha: false }}
      camera={{ fov: 30, near: 0.1, far: 90, position: [rig.cam.x, rig.cam.y, rig.cam.z] }}
      onCreated={({ gl }) => {
        if (!full) gl.toneMapping = THREE.NeutralToneMapping;
      }}
    >
      <color attach="background" args={[BLACK]} />
      {/* never mid-opening: a pixel-ratio change re-allocates every buffer, a visible hitch */}
      <PerformanceMonitor onDecline={() => useStage.getState().intro === "done" && setDpr(1)} />
      <CameraRig />
      <Gaze />
      <Lights />
      <Studio />
      <Astro clips={clips} clip={clip} print={print} active={active} />
      <Floor rich={full} />
      <Ready onReady={onReady} />
      {full && (
        <EffectComposer multisampling={innerWidth < 700 ? 0 : 2} enableNormalPass={false}>
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.85} radius={0.68} />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          <Noise premultiply opacity={0.035} blendFunction={BlendFunction.SOFT_LIGHT} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
