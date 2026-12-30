import type { ManifoldId } from '../data/content';

export const MANIFOLD_IDS: readonly ManifoldId[] = [
  'knot',
  'sphere',
  'rings',
  'terrain',
  'lattice',
  'horizon',
] as const;

/** Deterministic PRNG (Mulberry32) so particle distributions are crisp and repeatable. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Per-particle attribute seeds: [morphDelay, sizeWeight, luminance] */
export function buildParticleSeeds(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  const rand = mulberry32(202601);
  for (let i = 0; i < count; i += 1) {
    const o = i * 3;
    out[o] = rand(); // stagger delay [0..1]
    out[o + 1] = 0.55 + Math.pow(rand(), 1.8) * 1.35; // particle radius bias
    out[o + 2] = 0.35 + rand() * 0.65; // luminance variance
  }
  return out;
}

/**
 * Generates normalized 3D positions (Float32Array of length count * 3) for each
 * sculptural manifold. Pure math, zero allocations beyond the output typed array.
 */
export function buildManifold(id: ManifoldId, count: number): Float32Array {
  const pos = new Float32Array(count * 3);
  const rand = mulberry32(
    id === 'knot'
      ? 11
      : id === 'sphere'
        ? 23
        : id === 'rings'
          ? 37
          : id === 'terrain'
            ? 53
            : id === 'lattice'
              ? 71
              : 89,
  );
  const golden = Math.PI * (3 - Math.sqrt(5));

  if (id === 'knot') {
    // Sculptural (2, 3) trefoil torus-knot volumetric tube + subtle outer stardust halo
    const mainCount = Math.floor(count * 0.88);
    for (let i = 0; i < count; i += 1) {
      const o = i * 3;
      if (i < mainCount) {
        const u = (i / mainCount) * Math.PI * 2;
        const v = rand() * Math.PI * 2;
        const p = 2;
        const q = 3;
        const cu = Math.cos(u * p);
        const su = Math.sin(u * p);
        const rCenter = 0.92 + 0.34 * Math.cos(u * q);
        const cx = rCenter * cu;
        const cy = rCenter * su;
        const cz = 0.44 * Math.sin(u * q);

        // Local tube cross-section thickness with hollow shell concentration
        const tubeR = (0.21 + 0.06 * Math.sin(u * 6)) * (0.72 + 0.28 * Math.sqrt(rand()));
        const radial = Math.cos(v) * tubeR;
        const binorm = Math.sin(v) * tubeR;
        pos[o] = (cx + radial * cu) * 1.02;
        pos[o + 1] = (cy + radial * su) * 1.02;
        pos[o + 2] = (cz + binorm) * 1.08;
      } else {
        // Faint atmospheric dust envelope
        const theta = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const r = 1.6 + rand() * 1.1;
        pos[o] = r * Math.sin(phi) * Math.cos(theta);
        pos[o + 1] = r * Math.cos(phi) * 0.85;
        pos[o + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
    }
    return pos;
  }

  if (id === 'sphere') {
    // Multi-shell Fibonacci neural sphere + equatorial meridian + dense core
    const outer = Math.floor(count * 0.62);
    const core = Math.floor(count * 0.22);
    for (let i = 0; i < count; i += 1) {
      const o = i * 3;
      if (i < outer) {
        const y = 1 - (i / Math.max(1, outer - 1)) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const th = golden * i;
        const shell = 1.24 + (rand() - 0.5) * 0.04;
        pos[o] = Math.cos(th) * rad * shell;
        pos[o + 1] = y * shell;
        pos[o + 2] = Math.sin(th) * rad * shell;
      } else if (i < outer + core) {
        const idx = i - outer;
        const y = 1 - (idx / Math.max(1, core - 1)) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const th = golden * idx * 1.618;
        const shell = 0.52 + (rand() - 0.5) * 0.06;
        pos[o] = Math.cos(th) * rad * shell;
        pos[o + 1] = y * shell;
        pos[o + 2] = Math.sin(th) * rad * shell;
      } else {
        // Two tilted orbital rings
        const ring = i % 2 === 0 ? 0.42 : -0.48;
        const a = rand() * Math.PI * 2;
        const r = 1.58 + (rand() - 0.5) * 0.08;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const y = Math.sin(a) * r * Math.sin(ring);
        pos[o] = x;
        pos[o + 1] = y;
        pos[o + 2] = z * Math.cos(ring);
      }
    }
    return pos;
  }

  if (id === 'rings') {
    // Machined gyroscopic turbine: 12 precision rings + axial spine ribs
    const ringLayers = 12;
    const ringPts = Math.floor(count * 0.84);
    const perRing = Math.max(1, Math.floor(ringPts / ringLayers));
    for (let i = 0; i < count; i += 1) {
      const o = i * 3;
      if (i < ringPts) {
        const layer = Math.min(ringLayers - 1, Math.floor(i / perRing));
        const t = layer / (ringLayers - 1);
        const y = (t - 0.5) * 1.9;
        const baseR = 0.72 + Math.sin(t * Math.PI) * 0.62;
        const a = ((i % perRing) / perRing) * Math.PI * 2 + layer * 0.22;
        const jitter = (rand() - 0.5) * 0.025;
        pos[o] = Math.cos(a) * (baseR + jitter);
        pos[o + 1] = y + (rand() - 0.5) * 0.015;
        pos[o + 2] = Math.sin(a) * (baseR + jitter);
      } else {
        // 8 crisp vertical structural ribs
        const rib = i % 8;
        const a = (rib / 8) * Math.PI * 2;
        const t = rand();
        const y = (t - 0.5) * 1.9;
        const r = 0.72 + Math.sin(t * Math.PI) * 0.62;
        pos[o] = Math.cos(a) * r;
        pos[o + 1] = y;
        pos[o + 2] = Math.sin(a) * r;
      }
    }
    return pos;
  }

  if (id === 'terrain') {
    // Stratified 3D topographic elevation field (SQL/vector strata aesthetic)
    const cols = Math.round(Math.sqrt(count * 1.35));
    const rows = Math.max(1, Math.ceil(count / cols));
    for (let i = 0; i < count; i += 1) {
      const o = i * 3;
      const c = i % cols;
      const r = Math.floor(i / cols);
      const u = c / Math.max(1, cols - 1) - 0.5;
      const v = r / Math.max(1, rows - 1) - 0.5;
      const x = u * 3.1;
      const z = v * 2.5;
      const dist = Math.hypot(x * 0.85, z);
      const peak = Math.exp(-dist * dist * 1.1) * 0.92;
      const waves = Math.sin(x * 2.6) * Math.cos(z * 2.4) * 0.22 + Math.sin(dist * 5.2) * 0.1;
      // Subtle quantization terrace for architectural strata look
      const rawY = peak + waves - 0.34;
      const terraced = Math.round(rawY * 14) / 14 * 0.35 + rawY * 0.65;
      pos[o] = x;
      pos[o + 1] = terraced;
      pos[o + 2] = z;
    }
    return pos;
  }

  if (id === 'lattice') {
    // Architectural nested cube pavilion: 12 crisp outer edges + internal orthogonal grid
    const edgeBudget = Math.floor(count * 0.38);
    const edges: [number, number, number, number, number, number][] = [
      [-1, -1, -1, 1, -1, -1],
      [-1, 1, -1, 1, 1, -1],
      [-1, -1, 1, 1, -1, 1],
      [-1, 1, 1, 1, 1, 1],
      [-1, -1, -1, -1, 1, -1],
      [1, -1, -1, 1, 1, -1],
      [-1, -1, 1, -1, 1, 1],
      [1, -1, 1, 1, 1, 1],
      [-1, -1, -1, -1, -1, 1],
      [1, -1, -1, 1, -1, 1],
      [-1, 1, -1, -1, 1, 1],
      [1, 1, -1, 1, 1, 1],
    ];
    const scale = 1.04;
    for (let i = 0; i < count; i += 1) {
      const o = i * 3;
      if (i < edgeBudget) {
        const e = edges[i % edges.length];
        const t = rand();
        const s = i % 3 === 0 ? scale * 0.56 : scale;
        pos[o] = (e[0] + (e[3] - e[0]) * t) * s + (rand() - 0.5) * 0.015;
        pos[o + 1] = (e[1] + (e[4] - e[1]) * t) * s + (rand() - 0.5) * 0.015;
        pos[o + 2] = (e[2] + (e[5] - e[2]) * t) * s + (rand() - 0.5) * 0.015;
      } else {
        // 3 orthogonal architectural slice planes
        const plane = i % 3;
        const a = (rand() - 0.5) * 2 * scale;
        const b = (rand() - 0.5) * 2 * scale;
        const step = (Math.floor(rand() * 5) - 2) * 0.44;
        if (plane === 0) {
          pos[o] = a;
          pos[o + 1] = step;
          pos[o + 2] = b;
        } else if (plane === 1) {
          pos[o] = step;
          pos[o + 1] = a;
          pos[o + 2] = b;
        } else {
          pos[o] = a;
          pos[o + 1] = b;
          pos[o + 2] = step;
        }
      }
    }
    return pos;
  }

  // horizon: serene infinite curved plane for Contact
  for (let i = 0; i < count; i += 1) {
    const o = i * 3;
    const x = (rand() - 0.5) * 5.2;
    const z = (rand() - 0.5) * 3.8;
    const y = -0.78 + Math.sin(x * 0.9) * Math.cos(z * 1.1) * 0.14 - (x * x + z * z) * 0.025;
    pos[o] = x;
    pos[o + 1] = y;
    pos[o + 2] = z;
  }
  return pos;
}
