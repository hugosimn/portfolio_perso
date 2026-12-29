import assert from 'node:assert/strict';
import test from 'node:test';
import { PROJECTS, SKILLS } from '../src/data/profile.ts';
import { computeScrambleFrame, createKonamiTracker, KONAMI_SEQUENCE } from '../src/fx/scramble.ts';

test('Konami tracker triggers once when full sequence is entered', () => {
  let hits = 0;
  const push = createKonamiTracker(() => {
    hits += 1;
  });

  for (let i = 0; i < KONAMI_SEQUENCE.length - 1; i += 1) {
    assert.equal(push(KONAMI_SEQUENCE[i]), false);
  }
  assert.equal(push('a'), true);
  assert.equal(hits, 1);

  // Handles uppercase B/A and wrong key reset gracefully.
  assert.equal(push('ArrowUp'), false);
  assert.equal(push('x'), false);
  assert.equal(push('ArrowUp'), false);
  assert.equal(push('ArrowUp'), false);
  assert.equal(push('ArrowDown'), false);
  assert.equal(push('ArrowDown'), false);
  assert.equal(push('ArrowLeft'), false);
  assert.equal(push('ArrowRight'), false);
  assert.equal(push('ArrowLeft'), false);
  assert.equal(push('ArrowRight'), false);
  assert.equal(push('B'), false);
  assert.equal(push('A'), true);
  assert.equal(hits, 2);
});

test('Scramble frame preserves spaces and resolves completely at progress 1', () => {
  const target = 'AI SYSTEMS';
  const start = computeScrambleFrame(target, 0, 3);
  assert.equal(start.length, target.length);
  assert.equal(start[2], ' ');

  const mid = computeScrambleFrame(target, 0.5, 9);
  assert.equal(mid.slice(0, 5), 'AI SY');

  assert.equal(computeScrambleFrame(target, 1, 99), target);
  assert.equal(computeScrambleFrame(target, 1.5, 99), target);
});

test('Profile core skills include all requested disciplines', () => {
  const labels = new Set(SKILLS.filter((s) => s.category === 'core').map((s) => s.label));
  for (const required of ['IA', 'Automation', 'Python', 'React', 'SQL', 'Rust']) {
    assert.equal(labels.has(required), true, `Missing core skill: ${required}`);
  }
  assert.ok(PROJECTS.length >= 4);
  const ids = new Set(PROJECTS.map((p) => p.id));
  assert.equal(ids.size, PROJECTS.length, 'Project IDs must be unique');
});
