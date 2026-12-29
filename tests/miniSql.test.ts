import assert from 'node:assert/strict';
import test from 'node:test';
import { executeMiniSql } from '../src/core/miniSql.ts';
import { LAB_DB } from '../src/data/lab.ts';

test('SELECT * and WHERE LIKE filter rows accurately', () => {
  const res = executeMiniSql("SELECT name, layer FROM skills WHERE layer LIKE '%system%';", LAB_DB);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.deepEqual(res.columns, ['name', 'layer']);
  assert.equal(res.rows.length, 2);
  assert.equal(res.plan.usedIndex, true);
});

test('GROUP BY COUNT(*) aggregates and ORDER BY DESC sorts properly', () => {
  const res = executeMiniSql(
    'SELECT layer, COUNT(*) AS total FROM skills GROUP BY layer ORDER BY total DESC;',
    LAB_DB,
  );
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.deepEqual(res.columns, ['layer', 'total']);
  assert.ok(Number(res.rows[0].total) >= Number(res.rows[res.rows.length - 1].total));
});

test('Hidden secrets table resolves and flags isSecretQuery', () => {
  const res = executeMiniSql('SELECT * FROM secrets;', LAB_DB);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.isSecretQuery, true);
  assert.ok(res.rows.length >= 4);
});

test('SHOW TABLES hides secrets table from public catalog', () => {
  const res = executeMiniSql('SHOW TABLES;', LAB_DB);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  const names = res.rows.map((r) => r.table_name);
  assert.equal(names.includes('secrets'), false);
  assert.equal(names.includes('projects'), true);
});

test('Invalid SQL and unknown columns return clear errors', () => {
  assert.equal(executeMiniSql('', LAB_DB).ok, false);
  assert.equal(executeMiniSql('DROP TABLE projects;', LAB_DB).ok, false);
  assert.equal(executeMiniSql('SELECT bogus FROM skills;', LAB_DB).ok, false);
  assert.equal(executeMiniSql('SELECT * FROM nope;', LAB_DB).ok, false);
});
