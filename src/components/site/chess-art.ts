import * as THREE from "three";

export type PieceKind = "pawn" | "rook" | "knight" | "bishop" | "queen" | "king";

export type PiecePart = {
  geometry: THREE.BufferGeometry;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  tone?: "dark";
};

const TAU = Math.PI * 2;

/*
 * Professional chess piece models built for a one-unit square.
 * Base at y = 0, centred on origin. Scaled by PIECE_SCALE in the scene.
 * Each piece uses lathe geometry for clean, elegant silhouettes
 * with proper crown details rather than blocky primitives.
 */

function lathe(profile: ReadonlyArray<readonly [number, number]>, segments = 48) {
  return new THREE.LatheGeometry(
    profile.map(([radius, height]) => new THREE.Vector2(Math.max(radius, 0), height)),
    segments,
  );
}

function sphere(radius: number, segments = 32) {
  return new THREE.SphereGeometry(radius, segments, segments);
}

function cylinder(radiusTop: number, radiusBottom: number, height: number, segments = 32) {
  return new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
}

function box(width: number, height: number, depth: number) {
  return new THREE.BoxGeometry(width, height, depth);
}

// Pawn: classic profile with clean ball head
function pawn(): PiecePart[] {
  return [
    {
      geometry: lathe([
        [0, 0], [0.27, 0], [0.27, 0.03], [0.24, 0.05], [0.17, 0.07],
        [0.13, 0.10], [0.10, 0.16], [0.095, 0.28], [0.125, 0.39],
        [0.175, 0.42], [0.165, 0.45], [0.12, 0.47], [0, 0.47],
      ]),
      position: [0, 0, 0],
    },
    {
      geometry: sphere(0.135, 32),
      position: [0, 0.515, 0],
    },
    {
      geometry: new THREE.TorusGeometry(0.145, 0.014, 16, 40),
      position: [0, 0.395, 0],
      rotation: [Math.PI / 2, 0, 0],
    },
  ];
}

// Rook: crenellated tower with clean lines
function rook(): PiecePart[] {
  const parts: PiecePart[] = [
    {
      geometry: lathe([
        [0, 0], [0.29, 0], [0.29, 0.04], [0.255, 0.06], [0.19, 0.085],
        [0.165, 0.12], [0.155, 0.28], [0.17, 0.36], [0.195, 0.42],
        [0.22, 0.46], [0.235, 0.5], [0.235, 0.55], [0.205, 0.585], [0, 0.585],
      ]),
      position: [0, 0, 0],
    },
  ];
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * TAU;
    parts.push({
      geometry: box(0.105, 0.10, 0.08),
      position: [Math.cos(angle) * 0.185, 0.635, Math.sin(angle) * 0.185],
      rotation: [0, -angle, 0],
    });
  }
  return parts;
}

// Knight: elegant horse head profile
function knight(): PiecePart[] {
  const outline: Array<[number, number]> = [
    [-0.22, 0], [0.22, 0], [0.24, 0.06], [0.19, 0.14],
    [0.145, 0.25], [0.135, 0.38], [0.175, 0.48], [0.225, 0.59],
    [0.2, 0.65], [0.115, 0.68], [0.05, 0.65], [0.07, 0.72],
    [-0.03, 0.69], [-0.03, 0.76], [-0.09, 0.7], [-0.16, 0.67],
    [-0.27, 0.63], [-0.39, 0.57], [-0.42, 0.5], [-0.34, 0.46],
    [-0.27, 0.47], [-0.22, 0.43], [-0.16, 0.36], [-0.13, 0.26],
    [-0.16, 0.15], [-0.22, 0.07],
  ];
  const shape = new THREE.Shape();
  outline.forEach(([x, y], index) => {
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const head = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  head.translate(0, 0.1, -0.12);

  return [
    {
      geometry: lathe([
        [0, 0], [0.29, 0], [0.29, 0.04], [0.26, 0.065], [0.18, 0.09],
        [0.15, 0.12], [0, 0.13],
      ]),
      position: [0, 0, 0],
    },
    { geometry: head, position: [0, 0.02, 0] },
    { geometry: sphere(0.018), position: [-0.215, 0.61, 0.14], tone: "dark" },
    { geometry: sphere(0.018), position: [-0.215, 0.61, -0.14], tone: "dark" },
  ];
}

// Bishop: mitre with clean curve and cross detail
function bishop(): PiecePart[] {
  return [
    {
      geometry: lathe([
        [0, 0], [0.285, 0], [0.285, 0.04], [0.25, 0.065], [0.175, 0.09],
        [0.145, 0.12], [0.12, 0.24], [0.11, 0.36], [0.14, 0.44],
        [0.195, 0.47], [0.185, 0.51], [0.135, 0.54], [0.105, 0.59],
        [0.1, 0.65], [0.13, 0.7], [0.175, 0.75], [0.165, 0.79],
        [0.115, 0.82], [0.06, 0.84], [0, 0.845],
      ]),
      position: [0, 0, 0],
    },
    { geometry: sphere(0.05, 24), position: [0, 0.895, 0] },
    {
      geometry: box(0.015, 0.14, 0.02),
      position: [0, 0.72, 0.175],
      rotation: [0.1, 0, 0.3],
      tone: "dark",
    },
  ];
}

// Queen: elegant crown with gold-accented points
function queen(): PiecePart[] {
  const parts: PiecePart[] = [
    {
      geometry: lathe([
        [0, 0], [0.295, 0], [0.295, 0.04], [0.255, 0.065], [0.185, 0.09],
        [0.155, 0.13], [0.135, 0.26], [0.115, 0.38], [0.145, 0.44],
        [0.2, 0.47], [0.19, 0.51], [0.14, 0.54], [0.115, 0.59],
        [0.13, 0.65], [0.18, 0.7], [0.225, 0.74], [0.235, 0.77],
        [0.21, 0.8], [0.16, 0.81], [0.1, 0.79], [0, 0.79],
      ]),
      position: [0, 0, 0],
    },
  ];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * TAU;
    parts.push({
      geometry: sphere(0.034, 24),
      position: [Math.cos(angle) * 0.172, 0.837, Math.sin(angle) * 0.172],
    });
  }
  parts.push({ geometry: sphere(0.056, 24), position: [0, 0.885, 0] });
  return parts;
}

// King: tall profile with cross finial
function king(): PiecePart[] {
  return [
    {
      geometry: lathe([
        [0, 0], [0.305, 0], [0.305, 0.045], [0.27, 0.07], [0.185, 0.09],
        [0.155, 0.13], [0.135, 0.28], [0.12, 0.42], [0.15, 0.47],
        [0.205, 0.5], [0.195, 0.54], [0.145, 0.57], [0.125, 0.62],
        [0.14, 0.68], [0.185, 0.74], [0.21, 0.78], [0.195, 0.82],
        [0.145, 0.84], [0.095, 0.83], [0, 0.83],
      ]),
      position: [0, 0, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.13, 0.145, 0.045, 32),
      position: [0, 0.852, 0],
    },
    { geometry: box(0.052, 0.24, 0.052), position: [0, 0.975, 0] },
    { geometry: box(0.175, 0.052, 0.052), position: [0, 1.01, 0] },
  ];
}

export function createPieceParts(kind: PieceKind): PiecePart[] {
  switch (kind) {
    case "pawn": return pawn();
    case "rook": return rook();
    case "knight": return knight();
    case "bishop": return bishop();
    case "queen": return queen();
    case "king": return king();
  }
}
