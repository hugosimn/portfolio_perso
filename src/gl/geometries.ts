import type { ManifoldId } from '../data/content';

export const MANIFOLD_IDS: readonly ManifoldId[] = [
  'knot',
  'horizon',
  'skill-ai',
  'skill-automation',
  'skill-python',
  'skill-react',
  'skill-sql',
  'skill-rust',
  'project-mailgo',
  'project-sap-erp',
  'project-process-hub',
  'project-alerting',
  'project-moon',
] as const;

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

const SEEDS: Record<ManifoldId, number> = {
  knot: 11,
  horizon: 89,
  'skill-ai': 101,
  'skill-automation': 131,
  'skill-python': 157,
  'skill-react': 181,
  'skill-sql': 211,
  'skill-rust': 239,
  'project-mailgo': 271,
  'project-sap-erp': 307,
  'project-process-hub': 337,
  'project-alerting': 367,
  'project-moon': 397,
};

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

function setPt(pos: Float32Array, i: number, x: number, y: number, z: number): void {
  const o = i * 3;
  pos[o] = x;
  pos[o + 1] = y;
  pos[o + 2] = z;
}

function setSpherePt(
  pos: Float32Array,
  i: number,
  idx: number,
  total: number,
  radius: number,
  cx = 0,
  cy = 0,
  cz = 0,
): void {
  const y = 1 - (idx / Math.max(1, total - 1)) * 2;
  const rad = Math.sqrt(Math.max(0, 1 - y * y));
  const th = GOLDEN * idx;
  setPt(pos, i, cx + Math.cos(th) * rad * radius, cy + y * radius, cz + Math.sin(th) * rad * radius);
}

/** Per-particle attribute seeds: [morphDelay, sizeWeight, luminance] */
export function buildParticleSeeds(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  const rand = mulberry32(202601);
  for (let i = 0; i < count; i += 1) {
    const o = i * 3;
    out[o] = rand();
    out[o + 1] = 0.55 + Math.pow(rand(), 1.8) * 1.35;
    out[o + 2] = 0.35 + rand() * 0.65;
  }
  return out;
}

/**
 * Generates normalized 3D positions (Float32Array of length count * 3) for each
 * sculptural manifold. Every skill and project has its own bespoke silhouette.
 */
export function buildManifold(id: ManifoldId, count: number): Float32Array {
  const pos = new Float32Array(count * 3);
  const rand = mulberry32(SEEDS[id]);

  // Hero: Sculptural (2, 3) trefoil torus-knot volumetric tube + subtle dust halo
  if (id === 'knot') {
    const mainCount = Math.floor(count * 0.88);
    for (let i = 0; i < count; i += 1) {
      if (i < mainCount) {
        const u = (i / mainCount) * Math.PI * 2;
        const v = rand() * Math.PI * 2;
        const cu = Math.cos(u * 2);
        const su = Math.sin(u * 2);
        const rCenter = 0.92 + 0.34 * Math.cos(u * 3);
        const tubeR = (0.21 + 0.06 * Math.sin(u * 6)) * (0.72 + 0.28 * Math.sqrt(rand()));
        const radial = Math.cos(v) * tubeR;
        const binorm = Math.sin(v) * tubeR;
        setPt(
          pos,
          i,
          (rCenter * cu + radial * cu) * 1.02,
          (rCenter * su + radial * su) * 1.02,
          (0.44 * Math.sin(u * 3) + binorm) * 1.08,
        );
      } else {
        const th = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const r = 1.6 + rand() * 1.1;
        setPt(pos, i, r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi) * 0.85, r * Math.sin(phi) * Math.sin(th));
      }
    }
    return pos;
  }

  // Contact: Serene infinite curved horizon plane
  if (id === 'horizon') {
    for (let i = 0; i < count; i += 1) {
      const x = (rand() - 0.5) * 5.2;
      const z = (rand() - 0.5) * 3.8;
      const y = -0.78 + Math.sin(x * 0.9) * Math.cos(z * 1.1) * 0.14 - (x * x + z * z) * 0.025;
      setPt(pos, i, x, y, z);
    }
    return pos;
  }

  // Skill 01 — AI: Multi-shell neural cortex + dense core + synaptic rays + attention rings
  if (id === 'skill-ai') {
    const outer = Math.floor(count * 0.44);
    const core = Math.floor(count * 0.18);
    const rays = Math.floor(count * 0.24);
    const synapseNodes = 18;
    const nodes: [number, number, number][] = [];
    for (let n = 0; n < synapseNodes; n += 1) {
      const y = 1 - (n / (synapseNodes - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const th = GOLDEN * n * 1.3;
      nodes.push([Math.cos(th) * rad * 1.28, y * 1.28, Math.sin(th) * rad * 1.28]);
    }
    for (let i = 0; i < count; i += 1) {
      if (i < outer) {
        setSpherePt(pos, i, i, outer, 1.24 + (rand() - 0.5) * 0.05);
      } else if (i < outer + core) {
        setSpherePt(pos, i, i - outer, core, 0.42 + (rand() - 0.5) * 0.08);
      } else if (i < outer + core + rays) {
        const node = nodes[i % synapseNodes];
        const t = 0.28 + rand() * 0.72;
        const jitter = (rand() - 0.5) * 0.025;
        setPt(pos, i, node[0] * t + jitter, node[1] * t + jitter, node[2] * t + jitter);
      } else {
        const ring = i % 2 === 0 ? 0.46 : -0.5;
        const a = rand() * Math.PI * 2;
        const r = 1.56 + (rand() - 0.5) * 0.05;
        setPt(pos, i, Math.cos(a) * r, Math.sin(a) * r * Math.sin(ring), Math.sin(a) * r * Math.cos(ring));
      }
    }
    return pos;
  }

  // Skill 02 — Automation: 3 interlocking pipeline loops with waypoint trigger nodes
  if (id === 'skill-automation') {
    const loopBudget = Math.floor(count * 0.72);
    const nodeBudget = Math.floor(count * 0.2);
    const waypoints: [number, number, number][] = [
      [-1.08, 0.42, 0.0],
      [-0.36, 0.78, 0.24],
      [0.36, 0.14, -0.2],
      [1.08, 0.46, 0.1],
      [0.62, -0.62, 0.28],
      [-0.56, -0.58, -0.25],
    ];
    for (let i = 0; i < count; i += 1) {
      if (i < loopBudget) {
        const track = i % 3;
        const a = ((i / loopBudget) * Math.PI * 2 * 3) + track * 0.5;
        const rx = track === 0 ? 1.28 : track === 1 ? 0.92 : 0.62;
        const ry = track === 0 ? 0.66 : track === 1 ? 0.98 : 0.62;
        const tube = 0.045 * (rand() - 0.5);
        const angle = rand() * Math.PI * 2;
        let x = Math.cos(a) * rx + Math.cos(angle) * tube;
        let y = Math.sin(a) * ry + Math.sin(angle) * tube;
        let z = Math.sin(a * 2) * 0.24 + (rand() - 0.5) * 0.04;
        if (track === 1) {
          const ty = y;
          y = ty * Math.cos(0.65) - z * Math.sin(0.65);
          z = ty * Math.sin(0.65) + z * Math.cos(0.65);
        } else if (track === 2) {
          const tx = x;
          x = tx * Math.cos(0.95) - z * Math.sin(0.95);
          z = tx * Math.sin(0.95) + z * Math.cos(0.95);
        }
        setPt(pos, i, x, y, z);
      } else if (i < loopBudget + nodeBudget) {
        const wp = waypoints[i % waypoints.length];
        const th = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const r = 0.14 * Math.cbrt(rand());
        setPt(
          pos,
          i,
          wp[0] + r * Math.sin(phi) * Math.cos(th),
          wp[1] + r * Math.cos(phi),
          wp[2] + r * Math.sin(phi) * Math.sin(th),
        );
      } else {
        // Horizontal flow dashes linking input -> output
        const t = rand();
        const lane = (i % 2 === 0 ? 1 : -1) * 0.08;
        setPt(pos, i, -1.52 + t * 3.04, Math.sin(t * Math.PI * 4) * 0.16 + lane, (rand() - 0.5) * 0.08);
      }
    }
    return pos;
  }

  // Skill 03 — Python: Sculptural double helix with crisp cross-bridge rungs
  if (id === 'skill-python') {
    const strandBudget = Math.floor(count * 0.72);
    const rungBudget = Math.floor(count * 0.22);
    const turns = 2.15;
    const height = 2.65;
    const radius = 0.84;
    for (let i = 0; i < count; i += 1) {
      if (i < strandBudget) {
        const strand = i % 2 === 0 ? 0 : Math.PI;
        const t = rand();
        const a = t * turns * Math.PI * 2 + strand;
        const y = (t - 0.5) * height;
        const ribbon = (rand() - 0.5) * 0.14;
        const r = radius + (rand() - 0.5) * 0.11;
        setPt(pos, i, Math.cos(a) * r, y + ribbon, Math.sin(a) * r);
      } else if (i < strandBudget + rungBudget) {
        const rungIdx = i % 15;
        const t = (rungIdx + 0.5) / 15;
        const a = t * turns * Math.PI * 2;
        const y = (t - 0.5) * height;
        const s = rand() * 2 - 1;
        setPt(
          pos,
          i,
          Math.cos(a) * radius * s + (rand() - 0.5) * 0.02,
          y + (rand() - 0.5) * 0.02,
          Math.sin(a) * radius * s + (rand() - 0.5) * 0.02,
        );
      } else {
        // Subtle data stream aura orbiting the helix
        const a = rand() * Math.PI * 2;
        const r = 1.2 + rand() * 0.45;
        setPt(pos, i, Math.cos(a) * r, (rand() - 0.5) * height * 0.9, Math.sin(a) * r);
      }
    }
    return pos;
  }

  // Skill 04 — React: Iconic 3D atomic orbital (nucleus + 3 tilted elliptical rings + electron nodes)
  if (id === 'skill-react') {
    const coreBudget = Math.floor(count * 0.16);
    const orbitBudget = Math.floor(count * 0.72);
    const tilts = [0, Math.PI / 3, -Math.PI / 3];
    const rx = 1.48;
    const ry = 0.56;
    for (let i = 0; i < count; i += 1) {
      if (i < coreBudget) {
        setSpherePt(pos, i, i, coreBudget, 0.24 + (rand() - 0.5) * 0.05);
      } else if (i < coreBudget + orbitBudget) {
        const ringIdx = i % 3;
        const tilt = tilts[ringIdx];
        const a = rand() * Math.PI * 2;
        const tubeA = rand() * Math.PI * 2;
        const tubeR = 0.042 * Math.sqrt(rand());
        const lx = Math.cos(a) * rx + Math.cos(tubeA) * tubeR;
        const ly = Math.sin(a) * ry + Math.sin(tubeA) * tubeR;
        const lz = Math.sin(a * 1.0) * 0.14 * (ringIdx - 1) + Math.sin(tubeA) * tubeR;
        const x = lx * Math.cos(tilt) - ly * Math.sin(tilt);
        const y = lx * Math.sin(tilt) + ly * Math.cos(tilt);
        setPt(pos, i, x, y, lz);
      } else {
        // 3 bright electron spheres riding each orbit
        const ringIdx = i % 3;
        const tilt = tilts[ringIdx];
        const phase = ringIdx * 2.1 + 0.55;
        const ex = Math.cos(phase) * rx;
        const ey = Math.sin(phase) * ry;
        const ez = Math.sin(phase) * 0.14 * (ringIdx - 1);
        const ox = ex * Math.cos(tilt) - ey * Math.sin(tilt);
        const oy = ex * Math.sin(tilt) + ey * Math.cos(tilt);
        const th = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const r = 0.1 * Math.cbrt(rand());
        setPt(
          pos,
          i,
          ox + r * Math.sin(phi) * Math.cos(th),
          oy + r * Math.cos(phi),
          ez + r * Math.sin(phi) * Math.sin(th),
        );
      }
    }
    return pos;
  }

  // Skill 05 — SQL: Stacked relational database cylinder (5 crisp disc strata + index pillars)
  if (id === 'skill-sql') {
    const layers = 5;
    const discBudget = Math.floor(count * 0.58);
    const wallBudget = Math.floor(count * 0.28);
    const radius = 1.24;
    const h = 1.62;
    for (let i = 0; i < count; i += 1) {
      if (i < discBudget) {
        const layer = i % layers;
        const y = (layer / (layers - 1) - 0.5) * h;
        const isRim = rand() > 0.48;
        const r = isRim ? radius * (0.94 + rand() * 0.06) : radius * Math.sqrt(rand()) * 0.92;
        const a = rand() * Math.PI * 2;
        setPt(pos, i, Math.cos(a) * r, y + (rand() - 0.5) * 0.025, Math.sin(a) * r);
      } else if (i < discBudget + wallBudget) {
        // Cylindrical outer shell walls + subtle concentric index ring
        const a = rand() * Math.PI * 2;
        const y = (rand() - 0.5) * h;
        const r = i % 4 === 0 ? radius * 0.48 : radius;
        setPt(pos, i, Math.cos(a) * r, y, Math.sin(a) * r);
      } else {
        // 8 crisp vertical B-tree index pillars
        const pillar = i % 8;
        const a = (pillar / 8) * Math.PI * 2;
        const y = (rand() - 0.5) * (h + 0.14);
        const r = radius + 0.06;
        setPt(pos, i, Math.cos(a) * r, y, Math.sin(a) * r);
      }
    }
    return pos;
  }

  // Skill 06 — Rust: Machined 12-tooth precision gear with spokes & beveled inner hub
  if (id === 'skill-rust') {
    const teeth = 12;
    const outerR = 1.38;
    const rootR = 1.06;
    const innerR = 0.72;
    const depth = 0.34;
    const gearBudget = Math.floor(count * 0.68);
    const spokeBudget = Math.floor(count * 0.2);
    for (let i = 0; i < count; i += 1) {
      if (i < gearBudget) {
        const a = rand() * Math.PI * 2;
        const phase = ((a / (Math.PI * 2)) * teeth) % 1;
        const onTooth = phase < 0.42;
        const profileR = onTooth ? outerR : rootR;
        const face = rand() < 0.38 ? (rand() < 0.5 ? -depth / 2 : depth / 2) : (rand() - 0.5) * depth;
        const r = rand() < 0.55 ? profileR + (rand() - 0.5) * 0.03 : innerR + rand() * (profileR - innerR);
        setPt(pos, i, Math.cos(a) * r, Math.sin(a) * r, face);
      } else if (i < gearBudget + spokeBudget) {
        // 5 thick structural spokes connecting hub to rim
        const spoke = i % 5;
        const baseA = (spoke / 5) * Math.PI * 2;
        const r = 0.32 + rand() * (innerR - 0.32);
        const width = (rand() - 0.5) * 0.14;
        const x = Math.cos(baseA) * r - Math.sin(baseA) * width;
        const y = Math.sin(baseA) * r + Math.cos(baseA) * width;
        setPt(pos, i, x, y, (rand() - 0.5) * (depth * 0.9));
      } else {
        // Central machined axle ring
        const a = rand() * Math.PI * 2;
        const r = 0.22 + rand() * 0.12;
        setPt(pos, i, Math.cos(a) * r, Math.sin(a) * r, (rand() - 0.5) * (depth * 1.45));
      }
    }
    return pos;
  }

  // Project 01 — Mailgo: 3D sculptural envelope + receding stream of queued message layers
  if (id === 'project-mailgo') {
    const w = 1.42;
    const h = 0.92;
    const frameBudget = Math.floor(count * 0.42);
    const flapBudget = Math.floor(count * 0.34);
    for (let i = 0; i < count; i += 1) {
      if (i < frameBudget) {
        const edge = i % 4;
        const t = rand() * 2 - 1;
        const jitter = (rand() - 0.5) * 0.03;
        const z = 0.18 + (rand() - 0.5) * 0.14;
        if (edge === 0) setPt(pos, i, t * w, h + jitter, z);
        else if (edge === 1) setPt(pos, i, t * w, -h + jitter, z);
        else if (edge === 2) setPt(pos, i, -w + jitter, t * h, z);
        else setPt(pos, i, w + jitter, t * h, z);
      } else if (i < frameBudget + flapBudget) {
        // Crisp V-shaped top envelope flap + subtle bottom fold diagonals
        const t = rand();
        const side = i % 2 === 0 ? -1 : 1;
        const isTopFlap = rand() < 0.72;
        if (isTopFlap) {
          const x = side * w * (1 - t);
          const y = h - t * (h * 1.08);
          const z = 0.26 + Math.sin(t * Math.PI) * 0.06 + (rand() - 0.5) * 0.025;
          setPt(pos, i, x, y, z);
        } else {
          const x = side * w * (1 - t * 0.68);
          const y = -h + t * (h * 0.9);
          setPt(pos, i, x, y, 0.14 + (rand() - 0.5) * 0.025);
        }
      } else {
        // Stacked receding mail layers in Z evoking 100k-1M indexed messages
        const layer = (i % 7) + 1;
        const z = 0.1 - layer * 0.24;
        const scale = 1 - layer * 0.06;
        const edge = i % 4;
        const t = rand() * 2 - 1;
        if (edge === 0) setPt(pos, i, t * w * scale, h * scale, z);
        else if (edge === 1) setPt(pos, i, t * w * scale, -h * scale, z);
        else if (edge === 2) setPt(pos, i, -w * scale, t * h * scale, z);
        else setPt(pos, i, w * scale, t * h * scale, z);
      }
    }
    return pos;
  }

  // Project 02 — AI Order-to-SAP ERP: Document sheets -> neural funnel -> ordered ERP blocks + feedback arc
  if (id === 'project-sap-erp') {
    const docBudget = Math.floor(count * 0.34);
    const funnelBudget = Math.floor(count * 0.26);
    const blockBudget = Math.floor(count * 0.28);
    for (let i = 0; i < count; i += 1) {
      if (i < docBudget) {
        // Unstructured stacked document sheets on the left
        const sheet = i % 4;
        const u = (rand() - 0.5) * 0.68;
        const v = (rand() - 0.5) * 0.88;
        const x = -1.24 + sheet * 0.14 + u * 0.28;
        const y = 0.22 + v + (sheet - 1.5) * 0.06;
        const z = (sheet - 1.5) * 0.22 + u * 0.62;
        setPt(pos, i, x, y, z);
      } else if (i < docBudget + funnelBudget) {
        // Converging AI extraction stream through the center throat
        const t = rand();
        const x = -0.68 + t * 1.36;
        const pinch = 0.18 + Math.abs(t - 0.5) * 0.85;
        const a = rand() * Math.PI * 2;
        const r = pinch * (0.65 + 0.35 * rand());
        setPt(pos, i, x, Math.cos(a) * r, Math.sin(a) * r);
      } else if (i < docBudget + funnelBudget + blockBudget) {
        // Structured ordered SAP cube grid on the right
        const col = i % 3;
        const row = Math.floor(i / 3) % 3;
        const dep = Math.floor(i / 9) % 2;
        const bx = 0.88 + col * 0.34 + (rand() - 0.5) * 0.22;
        const by = -0.34 + row * 0.34 + (rand() - 0.5) * 0.22;
        const bz = (dep - 0.5) * 0.36 + (rand() - 0.5) * 0.22;
        setPt(pos, i, bx, by, bz);
      } else {
        // Automated correction feedback arc looping back over the top
        const a = rand() * Math.PI;
        const r = 1.24 + (rand() - 0.5) * 0.04;
        setPt(pos, i, Math.cos(a) * r, 0.38 + Math.sin(a) * 0.82, Math.sin(a * 2) * 0.18);
      }
    }
    return pos;
  }

  // Project 03 — Internal Process Hub: Central core hub + radial API spokes + ~24 modular app clusters
  if (id === 'project-process-hub') {
    const coreBudget = Math.floor(count * 0.2);
    const satCount = 24;
    const satBudget = Math.floor(count * 0.48);
    const sats: [number, number, number][] = [];
    for (let s = 0; s < satCount; s += 1) {
      const y = 1 - (s / (satCount - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const th = GOLDEN * s;
      const dist = 1.18 + (s % 3) * 0.18;
      sats.push([Math.cos(th) * rad * dist, y * dist * 0.92, Math.sin(th) * rad * dist]);
    }
    for (let i = 0; i < count; i += 1) {
      if (i < coreBudget) {
        setSpherePt(pos, i, i, coreBudget, 0.38 + (rand() - 0.5) * 0.04);
      } else if (i < coreBudget + satBudget) {
        const sat = sats[i % satCount];
        // Tiny cube-like micro-app module around each satellite coordinate
        setPt(
          pos,
          i,
          sat[0] + (rand() - 0.5) * 0.18,
          sat[1] + (rand() - 0.5) * 0.18,
          sat[2] + (rand() - 0.5) * 0.18,
        );
      } else {
        // Radial API connection spokes from center hub to satellites
        const sat = sats[i % satCount];
        const t = 0.28 + rand() * 0.68;
        setPt(pos, i, sat[0] * t, sat[1] * t, sat[2] * t);
      }
    }
    return pos;
  }

  // Project 04 — Proactive Alerting Engine: 3D radar beacon + concentric sweep rings + priority ping spires
  if (id === 'project-alerting') {
    const ringBudget = Math.floor(count * 0.48);
    const spireBudget = Math.floor(count * 0.2);
    const beamBudget = Math.floor(count * 0.18);
    const pings: [number, number, number][] = [
      [0.62, 0.52, -0.34],
      [-0.78, 0.36, 0.42],
      [0.24, 0.68, 0.72],
      [-0.42, 0.28, -0.82],
      [1.04, 0.24, 0.26],
    ];
    for (let i = 0; i < count; i += 1) {
      if (i < ringBudget) {
        // 5 concentric elevation radar rings
        const ring = i % 5;
        const r = 0.32 + ring * 0.3;
        const a = rand() * Math.PI * 2;
        setPt(pos, i, Math.cos(a) * r, -0.45 + (rand() - 0.5) * 0.025, Math.sin(a) * r);
      } else if (i < ringBudget + spireBudget) {
        // Central vertical beacon spire
        const t = rand();
        const r = (1 - t) * 0.1 + 0.02;
        const a = rand() * Math.PI * 2;
        setPt(pos, i, Math.cos(a) * r, -0.48 + t * 1.62, Math.sin(a) * r);
      } else if (i < ringBudget + spireBudget + beamBudget) {
        // Angled radar sweep fan
        const t = rand();
        const sweepA = 0.55 + (rand() - 0.5) * 0.55;
        const r = t * 1.56;
        setPt(pos, i, Math.cos(sweepA) * r, -0.45 + (rand() - 0.5) * 0.02, Math.sin(sweepA) * r);
      } else {
        // Floating prioritized task pings rising above the radar plane
        const ping = pings[i % pings.length];
        if (rand() < 0.35) {
          // Vertical stem connecting ping to base ring
          setPt(pos, i, ping[0], -0.45 + rand() * (ping[1] + 0.45), ping[2]);
        } else {
          const th = rand() * Math.PI * 2;
          const phi = Math.acos(2 * rand() - 1);
          const r = 0.12 * Math.cbrt(rand());
          setPt(
            pos,
            i,
            ping[0] + r * Math.sin(phi) * Math.cos(th),
            ping[1] + r * Math.cos(phi),
            ping[2] + r * Math.sin(phi) * Math.sin(th),
          );
        }
      }
    }
    return pos;
  }

  // Project 05 — Moon: Sculptural 3D crescent moon + delicate wellness cycle ring + star dust
  const crescentBudget = Math.floor(count * 0.72);
  const ringBudget = Math.floor(count * 0.18);
  let placed = 0;
  let attempts = 0;
  while (placed < crescentBudget && attempts < crescentBudget * 8) {
    attempts += 1;
    const u = rand() * 2 - 1;
    const th = rand() * Math.PI * 2;
    const rad = Math.sqrt(Math.max(0, 1 - u * u));
    const r = 1.18 * (0.9 + rand() * 0.1);
    const x = rad * Math.cos(th) * r;
    const y = u * r;
    const z = rad * Math.sin(th) * r;
    // Carve an offset shadow sphere out of the front-right to reveal a crisp 3D crescent
    const dx = x - 0.56;
    const dy = y - 0.12;
    const dz = z - 0.18;
    if (dx * dx + dy * dy + dz * dz > 0.94 * 0.94) {
      setPt(pos, placed, x + 0.12, y, z);
      placed += 1;
    }
  }
  for (let i = placed; i < count; i += 1) {
    if (i < placed + ringBudget) {
      // Tilted lunar cycle ring orbiting the crescent
      const a = rand() * Math.PI * 2;
      const r = 1.56 + (rand() - 0.5) * 0.04;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      setPt(pos, i, x, Math.sin(a) * r * 0.34, z * 0.92);
    } else {
      // Sparse calm starlight halo
      const th = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 1.65 + rand() * 0.95;
      setPt(pos, i, r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
    }
  }
  return pos;
}
