import assert from 'node:assert/strict';
import test from 'node:test';
import { PROFILE, PROJECTS, SKILLS } from '../src/data/content.ts';
import { buildCloudPoints } from '../src/dotCloud.ts';

test('Skills include all 6 core disciplines', () => {
  const names = new Set(SKILLS.map((s) => s.name));
  for (const required of ['IA', 'Automation', 'Python', 'React', 'SQL', 'Rust']) {
    assert.equal(names.has(required), true, `Missing skill: ${required}`);
  }
});

test('Projects have unique IDs and valid dot-cloud kinds', () => {
  const ids = new Set(PROJECTS.map((p) => p.id));
  assert.equal(ids.size, PROJECTS.length);
  for (const p of PROJECTS) {
    const pts = buildCloudPoints(p.cloud);
    assert.ok(pts.length >= 100, `Cloud ${p.cloud} too sparse`);
    assert.ok(pts.every((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z)));
  }
  assert.ok(buildCloudPoints('torus').length > 500);
  assert.ok(PROFILE.email.includes('@'));
});
