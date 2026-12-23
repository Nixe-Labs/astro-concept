"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { arrival, flight, layout, ringTurn } from "@/lib/deck";

export interface DeckProps {
  /** every card's image, in deck order (the atlas holds them all) */
  items: { src: string }[];
  /** how many of them are dealt (fewer on a tall screen): changing it never rebuilds the atlas */
  count: number;
  /** how far the section has crossed the screen, 0 … 1 (Moments writes it; deck.ts travel) */
  progress: { current: number };
  /** false while the section is off screen: no frames are drawn */
  active: boolean;
  onPick: (i: number) => void;
  /** a tall screen: a narrower cloud and ring, further away, below the copy */
  tall: boolean;
  className?: string;
}

// The atlas: every photo in one texture, a 4:5 cell each with a gutter so small mipmaps don't bleed between them.
const CELL = { w: 248, h: 310, pad: 4 };
const COLS = 8;

function useAtlas(srcs: string[]) {
  const [atlas, setAtlas] = useState<{ tex: THREE.CanvasTexture; cells: Float32Array } | null>(null);
  useEffect(() => {
    const pw = CELL.w + CELL.pad * 2, ph = CELL.h + CELL.pad * 2;
    const W = pw * COLS, H = ph * Math.ceil(srcs.length / COLS);
    const at = (i: number) => [(i % COLS) * pw + CELL.pad, Math.floor(i / COLS) * ph + CELL.pad];
    let gone = false, tex: THREE.CanvasTexture | null = null;
    // decoded off the main thread, then drawn a few a frame: building the atlas never holds up the scroll
    Promise.all(srcs.map((src) => {
      const img = new Image();
      img.src = src;
      return img.decode().then(() => img, () => null);
    })).then(async (imgs) => {
      if (gone) return;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d")!;
      g.fillStyle = "#dedad1";
      g.fillRect(0, 0, W, H);
      const cells = new Float32Array(srcs.length * 4);
      for (let i = 0; i < imgs.length; i++) {
        if (i % 6 === 5) {
          await new Promise(requestAnimationFrame);
          if (gone) return;
        }
        const img = imgs[i], [x, y] = at(i);
        cells.set([x / W, 1 - (y + CELL.h) / H, CELL.w / W, CELL.h / H], i * 4);
        if (!img) continue;
        // object-fit: cover into the cell
        const r = CELL.w / CELL.h, ir = img.naturalWidth / img.naturalHeight;
        const sw = ir > r ? img.naturalHeight * r : img.naturalWidth, sh = ir > r ? img.naturalHeight : img.naturalWidth / r;
        g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, CELL.w, CELL.h);
      }
      tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      setAtlas({ tex, cells });
    });
    return () => {
      gone = true;
      tex?.dispose();
    };
  }, [srcs]);
  return atlas;
}

const vertexShader = /* glsl */ `
  attribute vec4 aCell;
  attribute float aSpeed;
  varying vec2 vUv;
  varying vec4 vCell;
  varying float vSpeed;
  void main() {
    vUv = uv; vCell = aCell; vSpeed = aSpeed;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }`;

// A print: rounded corners, a thin white border, paper on the back; a moving card splits its colours with its speed.
const fragmentShader = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uReady;
  varying vec2 vUv;
  varying vec4 vCell;
  varying float vSpeed;
  void main() {
    vec2 q = abs((vUv - 0.5) * vec2(1.0, 1.25)) - vec2(0.5, 0.625) + 0.03;
    if (length(max(q, 0.0)) > 0.03) discard;
    vec3 paper = vec3(0.955, 0.945, 0.915);
    vec2 b = vec2(0.045, 0.036);
    if (!gl_FrontFacing || any(lessThan(vUv, b)) || any(greaterThan(vUv, 1.0 - b))) {
      gl_FragColor = vec4(paper, 1.0);
    } else {
      vec2 uv = vCell.xy + (vUv - b) / (1.0 - 2.0 * b) * vCell.zw;
      float k = min(vSpeed, 14.0) * 0.0008;
      vec3 c = vec3(texture2D(uAtlas, uv + vec2(k, 0.0)).r, texture2D(uAtlas, uv).g, texture2D(uAtlas, uv - vec2(k, 0.0)).b);
      gl_FragColor = vec4(mix(paper * 0.9, c, uReady), 1.0);
    }
    #include <colorspace_fragment>
  }`;

const Y = new THREE.Vector3(0, 1, 0);

/** In the cloud each card tumbles on its own; the ring turns as a whole (ringTurn). */
function tumble(i: number, time: number, p: THREE.Vector3, q: THREE.Quaternion, spin: THREE.Quaternion, e: THREE.Euler) {
  p.y += Math.sin(time * 0.7 + i) * 0.07;
  q.multiply(spin.setFromEuler(e.set(Math.sin(time * 0.4 + i) * 0.14, Math.cos(time * 0.35 + i * 1.3) * 0.18, 0)));
}

function Deck({ items, count, progress, active, onPick, tall }: Omit<DeckProps, "className">) {
  const n = Math.min(count, items.length);
  const srcs = useMemo(() => items.map((x) => x.src), [items]);
  const atlas = useAtlas(srcs);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const { camera } = useThree();

  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1.25);
    g.setAttribute("aCell", new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute("aSpeed", new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
    return g;
  }, [n]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uAtlas: { value: null }, uReady: { value: 0 } }, vertexShader, fragmentShader, side: THREE.DoubleSide,
  }), []);
  // a new card count replaces only the geometry; the material (and its compiled shader) lives as long as the deck
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => () => mat.dispose(), [mat]);

  useEffect(() => {
    if (!atlas) return;
    const cell = geo.getAttribute("aCell") as THREE.InstancedBufferAttribute;
    (cell.array as Float32Array).set(atlas.cells.subarray(0, n * 4));
    cell.needsUpdate = true;
    mat.uniforms.uAtlas.value = atlas.tex;
  }, [atlas, geo, mat, n]);

  // cards fly anywhere in the frame: picking tests against a sphere that covers all of it (and nothing is culled)
  useEffect(() => {
    if (mesh.current) mesh.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
  }, [n]);

  useEffect(() => {
    camera.position.set(0, 0, tall ? 17 : 11);
    camera.updateProjectionMatrix();
  }, [camera, tall]);

  const forms = useMemo(() => ({ cloud: layout("cloud", n, tall), ring: layout("ring", n, tall) }), [n, tall]);
  // each card leaves a little late of its own: the deck peels off rather than moving as one block
  const delay = useMemo(() => Float32Array.from({ length: n }, (_, i) => ((i * 0.6180339) % 1) * 0.35), [n]);

  const t = useMemo(() => ({
    m: new THREE.Matrix4(), pa: new THREE.Vector3(), pb: new THREE.Vector3(), qa: new THREE.Quaternion(), qb: new THREE.Quaternion(),
    sv: new THREE.Vector3(), spin: new THREE.Quaternion(), turn: new THREE.Quaternion(), e: new THREE.Euler(), prev: new Float32Array(n * 3).fill(NaN), speed: new Float32Array(n),
  }), [n]);
  const smooth = useRef<number | null>(null);
  // waking up (back on screen), start from where the page is now, not where it was when the deck went to sleep: after
  // a jump the cards would otherwise sweep from their old place; and forget their speed, or that would flash too
  useEffect(() => {
    if (!active) return;
    smooth.current = null;
    t.prev.fill(NaN);
    t.speed.fill(0);
  }, [active, t]);
  const ready = useRef(0);

  useFrame(({ clock }, dtRaw) => {
    const m = mesh.current;
    if (!m) return;
    const dt = Math.min(dtRaw, 0.1);
    smooth.current = smooth.current === null ? progress.current : smooth.current + (progress.current - smooth.current) * (1 - Math.exp(-6 * dt));
    const p = smooth.current, time = clock.elapsedTime;
    const arrived = arrival(p);
    t.turn.setFromAxisAngle(Y, ringTurn(p, time));
    const speedAttr = geo.getAttribute("aSpeed") as THREE.InstancedBufferAttribute;
    for (let i = 0; i < n; i++) {
      // from its place in the cloud (tumbling) to its place in the ring (turning with the scroll)
      const a = forms.cloud[i], b = forms.ring[i];
      t.pa.fromArray(a.p);
      t.qa.fromArray(a.q);
      tumble(i, time, t.pa, t.qa, t.spin, t.e);
      t.pb.fromArray(b.p).applyQuaternion(t.turn);
      t.qb.fromArray(b.q).premultiply(t.turn);
      const f = flight(arrived, delay[i]);
      t.pa.lerp(t.pb, f);
      t.pa.z += Math.sin(Math.PI * f) * 1.6; // an arc toward the camera on the way
      t.qa.slerp(t.qb, f);
      // once the photos have loaded the cards pop in, each a moment after the last
      const g = Math.min(1, Math.max(0, ready.current * 1.6 - delay[i] * 1.7));
      const sc = (a.s + (b.s - a.s) * f) * (1 - (1 - g) ** 3);
      // speed (world units a second) drives the colour split, eased so it fades rather than flickers
      const j = i * 3, px = t.prev[j];
      const v = Number.isNaN(px) ? 0 : Math.hypot(t.pa.x - px, t.pa.y - t.prev[j + 1], t.pa.z - t.prev[j + 2]) / Math.max(dt, 1e-3);
      t.speed[i] += (v - t.speed[i]) * 0.2;
      (speedAttr.array as Float32Array)[i] = t.speed[i];
      t.prev[j] = t.pa.x;
      t.prev[j + 1] = t.pa.y;
      t.prev[j + 2] = t.pa.z;
      m.setMatrixAt(i, t.m.compose(t.pa, t.qa, t.sv.setScalar(sc)));
    }
    m.instanceMatrix.needsUpdate = true;
    speedAttr.needsUpdate = true;
    if (atlas && ready.current < 1) mat.uniforms.uReady.value = ready.current = Math.min(1, ready.current + dt * 1.1);
  });

  return (
    <group position={tall ? [0, -1.5, 0] : [2.3, 0, 0]}>
      <instancedMesh
        ref={mesh} args={[geo, mat, n]} frustumCulled={false}
        onClick={(e) => {
          e.stopPropagation();
          if (e.instanceId !== undefined) onPick(e.instanceId);
        }}
        // "link" grows the custom cursor; "frame" would lock its viewfinder onto the whole canvas
        onPointerOver={(e) => ((e.nativeEvent.target as HTMLElement).dataset.cursor = "link")}
        onPointerOut={(e) => delete (e.nativeEvent.target as HTMLElement).dataset.cursor}
      />
    </group>
  );
}

/** Moments' deck of their photos, flying in from a cloud to a ring that turns with the scroll. Browser only. */
export default function DeckScene({ active, className, ...deck }: DeckProps) {
  return (
    <Canvas
      className={className} frameloop={active ? "always" : "never"} dpr={[1, deck.tall ? 1.5 : 1.75]} flat
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0, deck.tall ? 17 : 11], fov: 30, near: 0.1, far: 60 }}
    >
      <Deck {...deck} active={active} />
    </Canvas>
  );
}
