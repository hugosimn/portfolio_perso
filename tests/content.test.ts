import assert from 'node:assert/strict';
import test from 'node:test';
import { PROFILE, PROJECTS, SKILLS } from '../src/data/content.ts';

test('Skills include all 6 core disciplines', () => {
  const names = new Set(SKILLS.map((s) => s.name));
  for (const required of ['IA', 'Automation', 'Python', 'React', 'SQL', 'Rust']) {
    assert.equal(names.has(required), true, `Missing skill: ${required}`);
  }
});

test('Projects have unique IDs and non-empty fields', () => {
  const ids = new Set(PROJECTS.map((p) => p.id));
  assert.equal(ids.size, PROJECTS.length);
  for (const p of PROJECTS) {
    assert.ok(p.title.length > 0);
    assert.ok(p.image.startsWith('/assets/'));
  }
  assert.ok(PROFILE.email.includes('@'));
});
