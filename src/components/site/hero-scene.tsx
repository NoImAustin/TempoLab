"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";

// three >= r183 deprecated THREE.Clock, which @react-three/fiber constructs
// internally - logging a console warning on every Canvas creation. The project
// pins three to ^0.182.0 (see package.json), the last line without that
// warning, until fiber migrates its render loop to THREE.Timer.
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createPieceParts, type PieceKind, type PiecePart } from "./chess-art";
import { hash, lerp, siteScroll, smoothstep } from "./scroll-state";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { PieceIcon } from "@/components/chess/piece-icon";

const TAU = Math.PI * 2;
const PIECE_SCALE = 1.36;

const BACK_RANK: PieceKind[] = [
  "rook", "knight", "bishop", "queen", "king", "bishop", "knight", "rook",
];

type Vec3 = [number, number, number];

type PieceDatum = {
  kind: PieceKind;
  color: "white" | "black";
  base: THREE.Vector3;
  target: THREE.Vector3;
  targetRotation: THREE.Euler;
  baseRotationY: number;
  seed: number;
};

type SquareDatum = {
  light: boolean;
  base: THREE.Vector3;
  target: THREE.Vector3;
  targetRotation: THREE.Euler;
  seed: number;
};

type RailDatum = {
  size: Vec3;
  gold: { size: Vec3; position: Vec3 };
  base: Vec3;
  target: Vec3;
  targetRotation: Vec3;
  seed: number;
};

type QuadrantDatum = {
  base: Vec3;
  target: Vec3;
  targetRotation: Vec3;
  seed: number;
};

const pieces: PieceDatum[] = (() => {
  const list: PieceDatum[] = [];
  let index = 0;
  const push = (kind: PieceKind, color: "white" | "black", file: number, rank: number) => {
    const i = index;
    index += 1;
    const seed = hash(i * 1.37 + 4.2);
    const angle = (i / 32) * TAU + 0.35 + (hash(i * 3.1) - 0.5) * 0.14;
    const radius = 6.05 + Math.sin(i * 1.7) * 0.45 + hash(i * 3.1) * 0.3;
    const y = 2.6 + Math.sin(i * 0.82) * 1.6 + (i % 3) * 0.55;
    const knight = kind === "knight";
    list.push({
      kind,
      color,
      base: new THREE.Vector3(file - 3.5, 0, 3.5 - rank),
      target: new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius),
      targetRotation: new THREE.Euler(
        (hash(i * 5.3) - 0.5) * 0.6 + (i % 7 === 0 ? 0.85 : 0),
        knight ? (color === "white" ? 0 : Math.PI) : hash(i * 8.9) * TAU,
        (hash(i * 2.3) - 0.5) * 0.5 + (i % 9 === 0 ? -0.7 : 0),
      ),
      baseRotationY: (hash(i * 4.7) - 0.5) * 0.3,
      seed,
    });
  };
  for (let file = 0; file < 8; file += 1) push(BACK_RANK[file], "white", file, 0);
  for (let file = 0; file < 8; file += 1) push("pawn", "white", file, 1);
  for (let file = 7; file >= 0; file -= 1) push(BACK_RANK[file], "black", file, 7);
  for (let file = 7; file >= 0; file -= 1) push("pawn", "black", file, 6);
  return list;
})();

const squares: SquareDatum[] = Array.from({ length: 64 }, (_, i) => {
  const file = i % 8;
  const rank = Math.floor(i / 8);
  const seed = hash(i * 2.71 + 1.3);
  const angle = (i / 64) * TAU * 2.5 + 0.2;
  const radius = 2.8 + ((i % 8) / 8) * 2.6 + hash(i) * 0.5;
  const y = 0.7 + (i / 64) * 5.2 + (i % 4) * 0.2;
  return {
    light: (file + rank) % 2 === 1,
    base: new THREE.Vector3(file - 3.5, -0.06, 3.5 - rank),
    target: new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius),
    targetRotation: new THREE.Euler(
      (hash(i * 6.1) - 0.5) * 2.2,
      hash(i * 9.3) * TAU,
      (hash(i * 3.7) - 0.5) * 1.9,
    ),
    seed,
  };
});

const rails: RailDatum[] = [
  {
    size: [9.06, 0.24, 0.5],
    gold: { size: [8.46, 0.016, 0.02], position: [0, 0.127, 0.225] },
    base: [0, -0.08, -4.3],
    target: [0, -2.6, -9.6],
    targetRotation: [0.55, 0.24, 0.12],
    seed: 0.13,
  },
  {
    size: [9.06, 0.24, 0.5],
    gold: { size: [8.46, 0.016, 0.02], position: [0, 0.127, -0.225] },
    base: [0, -0.08, 4.3],
    target: [0, -2.6, 9.6],
    targetRotation: [-0.55, -0.24, -0.12],
    seed: 0.47,
  },
  {
    size: [0.5, 0.24, 9.06],
    gold: { size: [0.02, 0.016, 8.46], position: [0.225, 0.127, 0] },
    base: [-4.3, -0.08, 0],
    target: [-9.6, -2.6, 0],
    targetRotation: [0.4, 0.2, -0.55],
    seed: 0.72,
  },
  {
    size: [0.5, 0.24, 9.06],
    gold: { size: [0.02, 0.016, 8.46], position: [-0.225, 0.127, 0] },
    base: [4.3, -0.08, 0],
    target: [9.6, -2.6, 0],
    targetRotation: [-0.4, -0.2, 0.55],
    seed: 0.26,
  },
];

const quadrants: QuadrantDatum[] = [
  { base: [-2.08, -0.21, -2.08], target: [-6.2, -3.6, -5.2], targetRotation: [0.3, 0.4, 0.25], seed: 0.22 },
  { base: [2.08, -0.21, -2.08], target: [5.8, -3.9, -5.6], targetRotation: [-0.25, -0.2, -0.35], seed: 0.58 },
  { base: [-2.08, -0.21, 2.08], target: [-5.6, -3.5, 5.8], targetRotation: [0.2, -0.35, 0.3], seed: 0.81 },
  { base: [2.08, -0.21, 2.08], target: [6.1, -4.1, 5.1], targetRotation: [-0.3, 0.25, -0.2], seed: 0.39 },
];

const CAMERA_KEYS: Array<{ t: number; pos: THREE.Vector3; look: THREE.Vector3 }> = [
  { t: 0, pos: new THREE.Vector3(0, 7.2, 17.8), look: new THREE.Vector3(0, 0.5, 0) },
  { t: 0.16, pos: new THREE.Vector3(1.6, 7.2, 18.6), look: new THREE.Vector3(0, 1, 0) },
  { t: 0.34, pos: new THREE.Vector3(7, 6.4, 19.5), look: new THREE.Vector3(0, 2.4, 0) },
  { t: 0.5, pos: new THREE.Vector3(5.8, 5.2, 18.8), look: new THREE.Vector3(0, 2.8, 0) },
  { t: 0.64, pos: new THREE.Vector3(-6.5, 6.2, 19), look: new THREE.Vector3(0, 2.4, 0) },
  { t: 0.78, pos: new THREE.Vector3(-2.6, 8, 19), look: new THREE.Vector3(0, 1.6, 0) },
  { t: 0.9, pos: new THREE.Vector3(0.6, 8.8, 19.5), look: new THREE.Vector3(0, 1, 0) },
  { t: 1, pos: new THREE.Vector3(0, 10.4, 23.5), look: new THREE.Vector3(0, 0.4, 0) },
];

const cameraPos = new THREE.Vector3();
const cameraLook = new THREE.Vector3();

function sampleCamera(progress: number) {
  let cursor = 0;
  while (cursor < CAMERA_KEYS.length - 2 && progress > CAMERA_KEYS[cursor + 1].t) cursor += 1;
  const from = CAMERA_KEYS[cursor];
  const to = CAMERA_KEYS[cursor + 1];
  const span = Math.max(0.0001, to.t - from.t);
  const t = smoothstep(0, 1, Math.min(1, Math.max(0, (progress - from.t) / span)));
  cameraPos.lerpVectors(from.pos, to.pos, t);
  cameraLook.lerpVectors(from.look, to.look, t);
}

function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.5;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

const KINDS: PieceKind[] = ["pawn", "rook", "knight", "bishop", "queen", "king"];

function ChessStage() {
  const { camera, size } = useThree();
  const pieceRefs = useRef<Array<THREE.Group | null>>([]);
  const squareRefs = useRef<Array<THREE.Mesh | null>>([]);
  const railRefs = useRef<Array<THREE.Group | null>>([]);
  const quadrantRefs = useRef<Array<THREE.Mesh | null>>([]);
  const dustRef = useRef<THREE.Points>(null);
  const dustMaterialRef = useRef<THREE.PointsMaterial>(null);

  const partSets = useMemo(() => {
    return Object.fromEntries(KINDS.map((kind) => [kind, createPieceParts(kind)])) as Record<
      PieceKind,
      PiecePart[]
    >;
  }, []);

  const materials = useMemo(() => {
    return {
      ivory: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#DCD2BC"),
        roughness: 0.55,
        metalness: 0.02,
        clearcoat: 0.12,
        clearcoatRoughness: 0.65,
        envMapIntensity: 0.45,
      }),
      onyx: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#1A1A1A"),
        roughness: 0.42,
        metalness: 0.18,
        clearcoat: 0.2,
        clearcoatRoughness: 0.55,
        envMapIntensity: 0.6,
      }),
      detail: new THREE.MeshStandardMaterial({ color: "#08090A", roughness: 0.5 }),
      light: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#D7CBB0"),
        roughness: 0.45,
        metalness: 0.08,
        clearcoat: 0.2,
        clearcoatRoughness: 0.55,
        envMapIntensity: 0.5,
      }),
      dark: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#25272C"),
        roughness: 0.42,
        metalness: 0.3,
        clearcoat: 0.3,
        clearcoatRoughness: 0.5,
        envMapIntensity: 0.65,
      }),
      rail: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#141519"),
        roughness: 0.26,
        metalness: 0.7,
        clearcoat: 0.65,
        envMapIntensity: 0.95,
      }),
      base: new THREE.MeshStandardMaterial({
        color: new THREE.Color("#0C0D10"),
        roughness: 0.4,
        metalness: 0.5,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: new THREE.Color("#C9A45C"),
        roughness: 0.18,
        metalness: 1,
        envMapIntensity: 1.3,
      }),
    };
  }, []);

  const tileGeometry = useMemo(() => new THREE.BoxGeometry(0.955, 0.12, 0.955), []);
  const quadrantGeometry = useMemo(() => new THREE.BoxGeometry(4.17, 0.24, 4.17), []);
  const goldStripGeometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const glowTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const context = canvas.getContext("2d");
    if (context) {
      const gradient = context.createRadialGradient(256, 256, 0, 256, 256, 256);
      gradient.addColorStop(0, "rgba(201,164,92,0.6)");
      gradient.addColorStop(0.4, "rgba(201,164,92,0.15)");
      gradient.addColorStop(1, "rgba(201,164,92,0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 512, 512);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);

  const dustGeometry = useMemo(() => {
    const count = 480;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = hash(i * 1.7) * TAU;
      const radius = 3 + hash(i * 3.9) * 14;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = -1 + hash(i * 7.1) * 14;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geometry;
  }, []);

  const starGeometry = useMemo(() => {
    const count = 1200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const theta = hash(i * 2.3) * TAU;
      const phi = Math.acos(2 * hash(i * 5.1) - 1);
      const radius = 40 + hash(i * 9.7) * 60;
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      const r = 0.9 + hash(i * 11) * 0.3;
      const g = 0.85 + hash(i * 13) * 0.25;
      const b = 1.0;
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geometry;
  }, []);

  const starMaterial = useMemo(() => {
    return new THREE.PointsMaterial({
      size: 0.12,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      sizeAttenuation: true,
    });
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((material) => material.dispose());
      const geometries = new Set<THREE.BufferGeometry>();
      Object.values(partSets).forEach((parts) => {
        parts.forEach((part) => geometries.add(part.geometry));
      });
      geometries.add(tileGeometry);
      geometries.add(quadrantGeometry);
      geometries.add(goldStripGeometry);
      geometries.add(dustGeometry);
      geometries.add(starGeometry);
      geometries.forEach((geometry) => geometry.dispose());
      glowTexture.dispose();
    };
  }, []);

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05);
    const target = siteScroll.reducedMotion ? 0 : siteScroll.target;
    siteScroll.smooth += (target - siteScroll.smooth) * (1 - Math.exp(-step * 4.2));
    const progress = target;
    const time = state.clock.elapsedTime;
    const aspect = size.width / Math.max(1, size.height);

    const perspective = camera as THREE.PerspectiveCamera;
    const nextFov = aspect < 0.8 ? 50 : aspect < 1.1 ? 42 : 36;
    if (Math.abs(perspective.fov - nextFov) > 0.01) {
      perspective.fov = nextFov;
      perspective.updateProjectionMatrix();
    }

    sampleCamera(progress);
    const sideShift =
      aspect > 1.1
        ? -1.5 * (1 - smoothstep(0.06, 0.2, progress)) -
          0.5 * smoothstep(0.1, 0.3, progress) * (1 - smoothstep(0.8, 0.92, progress))
        : 0;
    cameraLook.x += sideShift;
    cameraPos.x += sideShift * 0.35;
    cameraPos.x += siteScroll.pointerX * 0.4;
    cameraPos.y -= siteScroll.pointerY * 0.22;
    cameraLook.x += siteScroll.pointerX * 0.14;
    camera.position.copy(cameraPos);
    camera.lookAt(cameraLook);

    pieces.forEach((piece, index) => {
      const group = pieceRefs.current[index];
      if (!group) return;
      const rise = smoothstep(0.1 + piece.seed * 0.08, 0.46 + piece.seed * 0.06, progress);
      const settle = smoothstep(0.76 + piece.seed * 0.07, 0.96, progress);
      const mix = rise * (1 - settle);
      group.position.set(
        lerp(piece.base.x, piece.target.x, mix) +
          Math.sin(time * 0.55 + piece.seed * 12) * 0.075 * mix,
        lerp(piece.base.y, piece.target.y, mix) +
          Math.sin(time * 0.8 + piece.seed * 9) * 0.055 * mix,
        lerp(piece.base.z, piece.target.z, mix) +
          Math.cos(time * 0.45 + piece.seed * 7) * 0.075 * mix,
      );
      group.rotation.set(
        piece.targetRotation.x * mix,
        piece.baseRotationY + piece.targetRotation.y * mix + time * 0.1 * mix,
        piece.targetRotation.z * mix,
      );
    });

    squares.forEach((square, index) => {
      const mesh = squareRefs.current[index];
      if (!mesh) return;
      const rise = smoothstep(0.06 + square.seed * 0.1, 0.44 + square.seed * 0.06, progress);
      const settle = smoothstep(0.73 + square.seed * 0.07, 0.94, progress);
      const mix = rise * (1 - settle);
      mesh.position.set(
        lerp(square.base.x, square.target.x, mix) +
          Math.sin(time * 0.4 + square.seed * 10) * 0.1 * mix,
        lerp(square.base.y, square.target.y, mix) +
          Math.sin(time * 0.62 + square.seed * 14) * 0.12 * mix,
        lerp(square.base.z, square.target.z, mix) +
          Math.cos(time * 0.36 + square.seed * 8) * 0.1 * mix,
      );
      mesh.rotation.set(
        square.targetRotation.x * mix,
        square.targetRotation.y * mix + time * 0.16 * mix,
        square.targetRotation.z * mix,
      );
    });

    rails.forEach((rail, index) => {
      const group = railRefs.current[index];
      if (!group) return;
      const rise = smoothstep(0.06 + rail.seed * 0.08, 0.4, progress);
      const settle = smoothstep(0.74 + rail.seed * 0.05, 0.94, progress);
      const mix = rise * (1 - settle);
      group.position.set(
        lerp(rail.base[0], rail.target[0], mix),
        lerp(rail.base[1], rail.target[1], mix),
        lerp(rail.base[2], rail.target[2], mix),
      );
      group.rotation.set(
        rail.targetRotation[0] * mix,
        rail.targetRotation[1] * mix,
        rail.targetRotation[2] * mix + time * 0.03 * mix,
      );
    });

    quadrants.forEach((quadrant, index) => {
      const mesh = quadrantRefs.current[index];
      if (!mesh) return;
      const rise = smoothstep(0.04 + quadrant.seed * 0.08, 0.38, progress);
      const settle = smoothstep(0.74 + quadrant.seed * 0.05, 0.94, progress);
      const mix = rise * (1 - settle);
      mesh.position.set(
        lerp(quadrant.base[0], quadrant.target[0], mix),
        lerp(quadrant.base[1], quadrant.target[1], mix),
        lerp(quadrant.base[2], quadrant.target[2], mix),
      );
      mesh.rotation.set(
        quadrant.targetRotation[0] * mix,
        quadrant.targetRotation[1] * mix,
        quadrant.targetRotation[2] * mix,
      );
    });

    if (dustRef.current) {
      dustRef.current.rotation.y = time * 0.018;
    }
    if (dustMaterialRef.current) {
      dustMaterialRef.current.opacity = 0.26 + progress * 0.34;
    }
  });

  return (
    <>
      <StudioEnvironment />
      <fog attach="fog" args={["#0a0b0d", 22, 52]} />
      <ambientLight intensity={0.35} color="#dfe7f5" />
      <hemisphereLight args={["#cdd8ea", "#050505", 0.5]} />
      <directionalLight
        position={[7, 12, 8]}
        intensity={2.2}
        color="#fff7e6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={34}
      />
      <directionalLight position={[8, 4, 7]} intensity={1} color="#fff1d6" />
      <directionalLight position={[-7, 6, -8]} intensity={2.4} color="#C9A45C" />
      <directionalLight position={[0, 4, -10]} intensity={0.9} color="#9FB6D8" />
      <pointLight position={[0, 1.4, 6]} intensity={3.5} distance={13} decay={2} color="#E4C57F" />
      <pointLight position={[-5, 2.5, 2]} intensity={7} distance={15} decay={2} color="#C9A45C" />

      <group>
        {squares.map((square, index) => (
          <mesh
            key={`square-${index}`}
            ref={(node) => {
              squareRefs.current[index] = node;
            }}
            geometry={tileGeometry}
            material={square.light ? materials.light : materials.dark}
            position={[square.base.x, square.base.y, square.base.z]}
            receiveShadow
            castShadow
          />
        ))}

        {quadrants.map((quadrant, index) => (
          <mesh
            key={`quadrant-${index}`}
            ref={(node) => {
              quadrantRefs.current[index] = node;
            }}
            geometry={quadrantGeometry}
            material={materials.base}
            position={quadrant.base}
            receiveShadow
            castShadow
          />
        ))}

        {rails.map((rail, index) => (
          <group
            key={`rail-${index}`}
            ref={(node) => {
              railRefs.current[index] = node;
            }}
            position={rail.base}
          >
            <mesh
              geometry={goldStripGeometry}
              material={materials.rail}
              scale={rail.size}
              castShadow
              receiveShadow
            />
            <mesh
              geometry={goldStripGeometry}
              material={materials.gold}
              scale={rail.gold.size}
              position={rail.gold.position}
            />
          </group>
        ))}

        {pieces.map((piece, index) => (
          <group
            key={`piece-${index}`}
            ref={(node) => {
              pieceRefs.current[index] = node;
            }}
            position={[piece.base.x, piece.base.y, piece.base.z]}
            rotation={[0, piece.baseRotationY, 0]}
            scale={PIECE_SCALE}
          >
            {partSets[piece.kind].map((part, partIndex) => (
              <mesh
                key={partIndex}
                geometry={part.geometry}
                material={
                  part.tone === "dark"
                    ? materials.detail
                    : piece.color === "white"
                      ? materials.ivory
                      : materials.onyx
                }
                position={part.position}
                rotation={part.rotation ?? [0, 0, 0]}
                castShadow
                receiveShadow
              />
            ))}
          </group>
        ))}

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.53, 0]} receiveShadow>
          <planeGeometry args={[90, 90]} />
          <meshStandardMaterial color="#07080a" roughness={0.62} metalness={0.35} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.52, 0]}>
          <planeGeometry args={[30, 30]} />
          <meshBasicMaterial
            map={glowTexture}
            transparent
            opacity={0.5}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        <points ref={dustRef} geometry={dustGeometry}>
          <pointsMaterial
            ref={dustMaterialRef}
            color="#C9A45C"
            size={0.024}
            transparent
            opacity={0.35}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            sizeAttenuation
          />
        </points>

        <points geometry={starGeometry} material={starMaterial} />
      </group>
    </>
  );
}

type FallbackPiece = { color: "w" | "b"; type: string } | null;

function HeroFallbackBoard() {
  const backTypes = ["r", "n", "b", "q", "k", "b", "n", "r"];
  const cells: FallbackPiece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      if (r === 0) cells.push({ color: "b", type: backTypes[f] });
      else if (r === 1) cells.push({ color: "b", type: "p" });
      else if (r === 6) cells.push({ color: "w", type: "p" });
      else if (r === 7) cells.push({ color: "w", type: backTypes[f] });
      else cells.push(null);
    }
  }
  return (
    <div className="!absolute inset-0 bg-[#0a0b0d] flex items-center justify-center p-6">
      <div className="w-full max-w-[520px]">
        <div className="grid grid-cols-8 overflow-hidden rounded-xl border border-white/10 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9)]">
          {cells.map((piece, i) => {
            const f = i % 8;
            const r = Math.floor(i / 8);
            const light = (f + r) % 2 === 0;
            return (
              <div
                key={i}
                className={`flex aspect-square items-center justify-center ${light ? "bg-[#f0d9b5]" : "bg-[#b58863]"}`}
              >
                {piece && <PieceIcon color={piece.color} type={piece.type} />}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-center text-[11px] tracking-[0.18em] uppercase text-muted">
          Every game leaves a pattern
        </p>
      </div>
    </div>
  );
}

export default function HeroScene() {
  return (
    <ErrorBoundary fallback={<HeroFallbackBoard />}>
      <Canvas
        className="!absolute inset-0"
        dpr={[1, 1.75]}
        shadows
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ fov: 36, near: 0.1, far: 120, position: [0, 6.2, 12] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.0;
          // PCFSoftShadowMap was removed in newer three versions; guard for PCF.
          const types = THREE as unknown as { PCFShadowMap?: number };
          if (types.PCFShadowMap !== undefined) gl.shadowMap.type = types.PCFShadowMap as THREE.ShadowMapType;
        }}
      >
        <ChessStage />
      </Canvas>
    </ErrorBoundary>
  );
}
