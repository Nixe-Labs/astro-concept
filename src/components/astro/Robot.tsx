"use client";
import { useEffect, useMemo, useRef, type Ref } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { live, rig } from "@/lib/rig";

const HEAD_Y = 4.56;
const HEAD_R = 0.56;
const FACE_CAP = 1.02; // radians from the face's centre to its rim
const EYE = { x: 0.176, y: 0.08, r: 0.082, tube: 0.019 };
const CYAN = new THREE.Color("#5ff0ff");
const RIM = new THREE.Color("#e6fbff");

/** The body's profile (radius, height), turned on a lathe and squashed front to back. */
const PROFILE: [number, number][] = [
  [0, 0], [0.82, 0], [0.86, 0.06], [0.84, 0.26], [0.74, 0.9], [0.62, 1.6], [0.57, 2.2], [0.6, 2.8],
  [0.68, 3.2], [0.72, 3.45], [0.66, 3.7], [0.48, 3.86], [0.22, 3.94], [0.001, 3.96],
];

/** A point on the face's sphere, as seen from the head's centre. */
const onFace = (x: number, y: number, lift = 0.007) => {
  const r = HEAD_R + lift;
  return new THREE.Vector3(x, y, Math.sqrt(r * r - x * x - y * y));
};
/** Turns +z to face along `n` (rings and discs lie flat on the face). */
const facing = (n: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n.clone().normalize());

function ledMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 }, uT: { value: 0 } },
    toneMapped: false,
    vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    // the screen's LED edge: cool cyan drifting into indigo round the frame
    fragmentShader: `uniform float uI; uniform float uT; varying vec2 vP;
      void main(){ float a = atan(vP.y, vP.x) / 6.2831853 + uT * 0.04;
        vec3 c = mix(vec3(0.12, 0.85, 1.0), vec3(0.32, 0.36, 1.0), 0.5 + 0.5 * sin(a * 12.566));
        gl_FragColor = vec4(c * uI, 1.0); }`,
  });
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** An arm from the shoulder down to the screen's edge: a capsule in a group pivoting at the shoulder (so it can wave). */
function Arm({ from, to, material, pivot }: { from: THREE.Vector3; to: THREE.Vector3; material: THREE.Material; pivot?: Ref<THREE.Group> }) {
  const d = to.clone().sub(from);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <group ref={pivot} position={from}>
      <mesh position={d.multiplyScalar(0.5)} quaternion={q} material={material} castShadow>
        <capsuleGeometry args={[0.125, len, 8, 20]} />
      </mesh>
    </group>
  );
}

const SLOT_Y = 1.02; // the print slot, under the screen
const PRINT = { w: 0.5, h: 0.62 };

/**
 * Astro, from their photos: a white helmet head with a black glass face, ring eyes and ear lights; a white body holding
 * its portrait touchscreen (LED edge, fill light above). Built from primitives, so there is no model file to load.
 * Everything that moves reads `rig`.
 */
export default function Robot({ screen, print }: { screen: THREE.Texture | null; print?: THREE.Texture | null }) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const waver = useRef<THREE.Group>(null);
  const paper = useRef<THREE.Mesh>(null);
  const eyes = useRef<THREE.Group[]>([]);
  const ring = useRef<THREE.Mesh[]>([]);
  const arc = useRef<THREE.Mesh[]>([]);

  const m = useMemo(() => {
    const white = new THREE.MeshPhysicalMaterial({ color: "#f2f1ed", roughness: 0.34, clearcoat: 0.85, clearcoatRoughness: 0.14 });
    return {
      white,
      grey: new THREE.MeshPhysicalMaterial({ color: "#c9cbcc", roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#040506", roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 }),
      bezel: new THREE.MeshPhysicalMaterial({ color: "#0b0b0d", roughness: 0.32, metalness: 0.3, clearcoat: 0.6 }),
      dark: new THREE.MeshStandardMaterial({ color: "#151517", roughness: 0.6, metalness: 0.2 }),
      lens: new THREE.MeshPhysicalMaterial({ color: "#0d2030", roughness: 0.02, metalness: 0.4, clearcoat: 1 }),
      eye: new THREE.MeshBasicMaterial({ color: "#000000", toneMapped: false }),
      rim: new THREE.MeshBasicMaterial({ color: "#000000", toneMapped: false }),
      ear: new THREE.MeshBasicMaterial({ color: "#000000", toneMapped: false }),
      panel: new THREE.MeshBasicMaterial({ color: "#000000", toneMapped: false }),
      display: new THREE.MeshBasicMaterial({ color: "#000000", toneMapped: false }),
      paper: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.55 }),
      led: ledMaterial(),
    };
  }, []);

  const geo = useMemo(() => {
    const body = new THREE.LatheGeometry(new THREE.SplineCurve(PROFILE.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(90), 110);
    body.scale(1, 1, 0.8);
    body.computeVertexNormals();
    const face = new THREE.SphereGeometry(HEAD_R + 0.004, 72, 36, 0, Math.PI * 2, 0, FACE_CAP);
    face.rotateX(Math.PI / 2); // the cap's pole from +y to +z
    const led = new THREE.ShapeGeometry((() => {
      const s = roundedRect(1.31, 2.23, 0.08);
      s.holes.push(roundedRect(1.245, 2.165, 0.05));
      return s;
    })(), 12);
    return {
      body,
      face,
      led,
      ring: new THREE.TorusGeometry(EYE.r, EYE.tube, 16, 64),
      arc: new THREE.TorusGeometry(EYE.r, EYE.tube, 16, 40, Math.PI), // ∩: the happy eye
    };
  }, []);

  useEffect(() => () => {
    Object.values(m).forEach((x) => x.dispose());
    Object.values(geo).forEach((x) => x.dispose());
  }, [m, geo]);

  useEffect(() => {
    m.display.map = screen;
    m.display.needsUpdate = true;
  }, [screen, m]);
  useEffect(() => {
    m.paper.map = print ?? null;
    m.paper.needsUpdate = true;
  }, [print, m]);

  const rimR = (HEAD_R + 0.004) * Math.sin(FACE_CAP);
  const rimZ = (HEAD_R + 0.004) * Math.cos(FACE_CAP);
  const eyeAt = [-1, 1].map((s) => onFace(s * EYE.x, EYE.y));
  const lensAt = onFace(0, -0.25, 0.003);

  const idle = useRef({ next: 2.5, t: -1, groove: 4, grooveT: -9 });
  const look = useRef({ x: 0, y: 0 });
  const eyeScale = useRef(1);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const p = rig.power;
    // a natural blink every 3–6 s, on top of any the timelines ask for
    const b = idle.current;
    if (t > b.next && p > 0.9) (b.t = t), (b.next = t + 3 + Math.random() * 3);
    const auto = b.t > 0 ? Math.max(0, 1 - Math.abs(t - b.t - 0.07) / 0.07) : 0;
    const shut = Math.max(rig.blink, auto);

    // a little groove every 6–9 s while it's on (the hero): a bounce, a sway, the head bobbing against it
    if (rig.dance && p > 0.9 && t > b.groove) (b.grooveT = t), (b.groove = t + 6 + Math.random() * 3);
    const gp = (t - b.grooveT) / 1.9;
    const g = rig.dance && gp >= 0 && gp <= 1 ? Math.sin(Math.PI * gp) : 0;
    const beat = Math.sin(t * 7.4);

    const k = 1 - Math.exp(-dt * 5);
    look.current.x += (rig.lookX - look.current.x) * k;
    look.current.y += (rig.lookY - look.current.y) * k;
    if (head.current) {
      head.current.rotation.y = look.current.x * 0.42;
      head.current.rotation.x = -look.current.y * 0.2 + Math.sin(t * 0.9) * 0.012;
      head.current.rotation.z = -look.current.x * 0.06 - beat * 0.12 * g;
    }
    if (root.current) {
      root.current.rotation.y = live.turn + Math.sin(t * 0.35) * 0.025;
      root.current.rotation.z = beat * 0.035 * g;
      root.current.position.set(live.glide, Math.abs(beat) * 0.07 * g, 0);
    }
    // the right arm lifts off the screen and waves
    if (waver.current) waver.current.rotation.z = -rig.wave * (2.45 + Math.sin(t * 11) * 0.32);
    if (paper.current) {
      const pr = rig.print;
      paper.current.visible = pr > 0.001;
      paper.current.position.set(0, SLOT_Y + PRINT.h * 0.5 - PRINT.h * pr, 0.42 + 0.24 * pr);
      paper.current.rotation.x = -0.22 * pr + Math.sin(t * 2.1) * 0.02 * pr;
    }

    // eyes: the moment's smile over the scene's resting face (wink: one arc, one shut; wow: wide rings)
    const face = rig.smile >= 0.5 ? "happy" : rig.face;
    eyeScale.current += ((face === "wow" ? 1.34 : 1) - eyeScale.current) * (1 - Math.exp(-dt * 14));
    eyes.current.forEach((e, i) => {
      const arcEye = face === "happy" || (face === "wink" && i === 0);
      const shutEye = face === "wink" && i === 1;
      e.scale.setScalar(eyeScale.current);
      e.scale.y = eyeScale.current * Math.max(0.08, 1 - (shutEye ? 1 : arcEye ? 0 : shut));
      e.position.x = eyeAt[i].x + look.current.x * 0.025;
      e.position.y = eyeAt[i].y + look.current.y * 0.02;
      ring.current[i].visible = !arcEye;
      arc.current[i].visible = arcEye;
    });
    // flicker as it powers on: off/on stutters below 60 %
    const flick = p < 0.6 && p > 0 ? (Math.sin(t * 61) > 0.2 ? 1 : 0.25) : 1;
    m.eye.color.copy(CYAN).multiplyScalar(3.2 * p * flick);
    m.rim.color.copy(RIM).multiplyScalar(1.15 * p * p);
    m.ear.color.copy(CYAN).multiplyScalar(1.8 * p);
    m.panel.color.setScalar(2.6 * rig.screen);
    m.display.color.setScalar(rig.screen);
    m.led.uniforms.uI.value = 1.35 * rig.screen;
    m.led.uniforms.uT.value = t;
  });

  return (
    <group ref={root}>
      {/* body, the drive base under it, neck */}
      <mesh geometry={geo.body} material={m.white} castShadow receiveShadow />
      <mesh position={[0, 0.045, 0]} scale={[1, 1, 0.8]} material={m.dark}>
        <cylinderGeometry args={[0.865, 0.87, 0.09, 96]} />
      </mesh>
      <mesh position={[0, 4.02, 0]} material={m.grey} castShadow>
        <cylinderGeometry args={[0.15, 0.18, 0.24, 48]} />
      </mesh>

      {/* arms, holding the screen's sides (its right one waves) */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.7, 3.42, 0]} material={m.white} castShadow>
            <sphereGeometry args={[0.19, 32, 24]} />
          </mesh>
          <Arm
            from={new THREE.Vector3(s * 0.76, 3.33, 0.04)} to={new THREE.Vector3(s * 0.64, 2.38, 0.72)} material={m.white}
            pivot={s < 0 ? waver : undefined}
          />
        </group>
      ))}

      {/* the print slot, and the print that slides out of it */}
      <mesh position={[0, SLOT_Y, 0.56]} rotation={[-0.2, 0, 0]} material={m.dark}>
        <boxGeometry args={[PRINT.w + 0.08, 0.035, 0.06]} />
      </mesh>
      <mesh ref={paper} material={m.paper} castShadow visible={false}>
        <planeGeometry args={[PRINT.w, PRINT.h]} />
      </mesh>

      {/* head */}
      <group ref={head} position={[0, HEAD_Y, 0]} scale={[1.07, 0.94, 1]}>
        <mesh material={m.white} castShadow>
          <sphereGeometry args={[HEAD_R, 72, 48]} />
        </mesh>
        <mesh geometry={geo.face} material={m.glass} />
        <mesh position={[0, 0, rimZ]} material={m.rim}>
          <torusGeometry args={[rimR, 0.013, 12, 120]} />
        </mesh>
        {eyeAt.map((at, i) => (
          <group key={i} ref={(g) => { if (g) eyes.current[i] = g; }} position={at} quaternion={facing(at)}>
            <mesh ref={(x) => { if (x) ring.current[i] = x; }} geometry={geo.ring} material={m.eye} />
            <mesh ref={(x) => { if (x) arc.current[i] = x; }} geometry={geo.arc} material={m.eye} visible={false} />
          </group>
        ))}
        <group position={lensAt} quaternion={facing(lensAt)}>
          <mesh material={m.lens}>
            <circleGeometry args={[0.03, 40]} />
          </mesh>
        </group>
        {/* ear pods with their ring lights */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.53, -0.02, -0.02]} rotation={[0, (s * Math.PI) / 2, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={m.white} castShadow>
              <cylinderGeometry args={[0.165, 0.175, 0.16, 48]} />
            </mesh>
            <mesh position={[0, 0, 0.081]} material={m.ear}>
              <torusGeometry args={[0.105, 0.013, 10, 64]} />
            </mesh>
            <mesh position={[0, 0, 0.082]} material={m.grey}>
              <circleGeometry args={[0.09, 40]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* the touchscreen: bezel, picture, LED edge, the fill light over its corner, the mount behind */}
      <group position={[0, 2.3, 0.8]} rotation={[-0.08, 0, 0]}>
        <mesh position={[0, 0.1, -0.16]} material={m.dark}>
          <boxGeometry args={[0.34, 0.5, 0.32]} />
        </mesh>
        <RoundedBox args={[1.24, 2.16, 0.07]} radius={0.04} smoothness={4} material={m.bezel} castShadow />
        <mesh position={[0, 0, 0.0365]} material={m.display}>
          <planeGeometry args={[1.14, 2.03]} />
        </mesh>
        <mesh geometry={geo.led} material={m.led} position={[0, 0, 0.012]} />
        <group position={[-0.34, 1.3, -0.02]}>
          <mesh position={[0.1, -0.12, -0.01]} rotation={[0, 0, 0.5]} material={m.dark}>
            <cylinderGeometry args={[0.018, 0.018, 0.2, 12]} />
          </mesh>
          <RoundedBox args={[0.38, 0.2, 0.06]} radius={0.025} smoothness={3} material={m.bezel} />
          <mesh position={[0, 0, 0.031]} material={m.panel}>
            <planeGeometry args={[0.33, 0.15]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
