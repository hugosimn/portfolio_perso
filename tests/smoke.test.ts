import assert from 'node:assert/strict';
import test from 'node:test';
import { createKonamiTracker, KONAMI_SEQUENCE } from '../src/core/secrets.ts';
import { highlightCode } from '../src/core/syntax.ts';
import { DOSSIERS, LAB_DB } from '../src/data/lab.ts';
import { computeScrambleFrame } from '../src/fx/scramble.ts';

test('Konami tracker triggers once when full sequence is entered', () => {
  let hits = 0;
  const push = createKonamiTracker(() => {
    hits += 1;
  });
  for (let i = 0; i < KONAMI_SEQUENCE.length - 1; i += 1) {
    assert.equal(push(KONAMI_SEQUENCE[i]), false);
  }
  assert.equal(push('A'), true);
  assert.equal(hits, 1);
});

test('Scramble frame preserves spaces and resolves completely at progress 1', () => {
  const target = 'BENCH 01';
  assert.equal(computeScrambleFrame(target, 0, 3)[5], ' ');
  assert.equal(computeScrambleFrame(target, 1, 99), target);
});

test('Syntax highlighter escapes raw HTML before wrapping tokens', () => {
  const res = highlightCode('const x = "<script>alert(1)</script>";', 'ts');
  assert.equal(res.includes('<script>'), false);
  assert.equal(res.includes('&lt;script&gt;'), true);
  assert.equal(res.includes('tok-kw'), true);
});

test('Dossiers cover all core disciplines and unique IDs', () => {
  const ids = new Set(DOSSIERS.map((d) => d.id));
  assert.equal(ids.size, DOSSIERS.length);
  const coreNames = new Set(LAB_DB.skills.rows.map((r) => r.name));
  for (const required of ['IA', 'Automation', 'Python', 'React', 'SQL', 'Rust']) {
    assert.equal(coreNames.has(required), true, `Missing skill: ${required}`);
  }
});
