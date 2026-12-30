import assert from 'node:assert/strict';
import test from 'node:test';
import { PROFILE, PROJECTS, SKILLS } from '../src/data/content.ts';
import { buildManifold, buildParticleSeeds, MANIFOLD_IDS } from '../src/gl/geometries.ts';

test('All 3D manifolds generate exact, finite, non-degenerate Float32Arrays', () => {
  const count = 1200;
  for (const id of MANIFOLD_IDS) {
    const buf = buildManifold(id, count);
    assert.equal(buf.length, count * 3, `Wrong length for ${id}`);
    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i < buf.length; i += 3) {
      assert.ok(Number.isFinite(buf[i]) && Number.isFinite(buf[i + 1]) && Number.isFinite(buf[i + 2]));
      if (buf[i] < minX) minX = buf[i];
      if (buf[i] > maxX) maxX = buf[i];
    }
    assert.ok(maxX - minX > 1.0, `Manifold ${id} collapsed in X`);
  }
});

test('Every skill and project uses a unique bespoke manifold', () => {
  const assigned = [...SKILLS.map((s) => s.manifold), ...PROJECTS.map((p) => p.manifold)];
  const unique = new Set(assigned);
  assert.equal(unique.size, assigned.length, 'Skills and projects must not share manifolds');
  assert.equal(unique.has('knot'), false, 'Hero knot manifold should stay dedicated to hero');
  assert.equal(unique.has('horizon'), false, 'Horizon manifold should stay dedicated to contact');
  for (const id of assigned) {
    assert.equal(MANIFOLD_IDS.includes(id), true, `Unregistered manifold: ${id}`);
  }
});

test('Particle seeds stay within normalized ranges', () => {
  const seeds = buildParticleSeeds(500);
  assert.equal(seeds.length, 1500);
  for (let i = 0; i < seeds.length; i += 3) {
    assert.ok(seeds[i] >= 0 && seeds[i] <= 1);
    assert.ok(seeds[i + 1] >= 0.5 && seeds[i + 1] <= 2.0);
    assert.ok(seeds[i + 2] >= 0.3 && seeds[i + 2] <= 1.01);
  }
});

test('Content covers all 6 requested skills and unique project IDs', () => {
  const names = new Set(SKILLS.map((s) => s.name));
  for (const req of ['AI', 'Automation', 'Python', 'React', 'SQL', 'Rust']) {
    assert.equal(names.has(req), true, `Missing skill: ${req}`);
  }
  const ids = new Set(PROJECTS.map((p) => p.id));
  assert.equal(ids.size, PROJECTS.length);
  for (const expected of ['mailgo', 'sap-order-erp', 'internal-process-hub', 'proactive-alerting', 'moon']) {
    assert.equal(ids.has(expected), true, `Missing project: ${expected}`);
  }
  assert.ok(PROFILE.email.includes('@'));
});
