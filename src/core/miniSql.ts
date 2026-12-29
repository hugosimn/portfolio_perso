export type SqlValue = string | number | boolean | null;
export type SqlRow = Record<string, SqlValue>;
export type SqlDatabase = Record<string, { indexed: string[]; rows: SqlRow[] }>;

export interface SqlPlan {
  strategy: string;
  usedIndex: boolean;
  scannedRows: number;
  returnedRows: number;
  simulatedMs: number;
  naiveMs: number;
  steps: { label: string; costPct: number; detail: string }[];
}

export interface SqlResult {
  ok: true;
  columns: string[];
  rows: SqlRow[];
  plan: SqlPlan;
  table: string;
  isSecretQuery: boolean;
}

export interface SqlError {
  ok: false;
  error: string;
}

interface Condition {
  col: string;
  op: '=' | '!=' | '>' | '<' | '>=' | '<=' | 'LIKE';
  val: string | number | boolean;
}

function parseLiteral(raw: string): string | number | boolean {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1);
  }
  if (/^true$/i.test(trimmed)) return true;
  if (/^false$/i.test(trimmed)) return false;
  const num = Number(trimmed);
  if (trimmed !== '' && Number.isFinite(num)) return num;
  return trimmed;
}

function matchCondition(row: SqlRow, cond: Condition): boolean {
  const actual = row[cond.col];
  if (actual === undefined || actual === null) return false;

  if (cond.op === 'LIKE') {
    const pattern = String(cond.val)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/%/g, '.*')
      .replace(/_/g, '.');
    return new RegExp(`^${pattern}$`, 'i').test(String(actual));
  }

  if (typeof actual === 'number' && typeof cond.val === 'number') {
    if (cond.op === '=') return actual === cond.val;
    if (cond.op === '!=') return actual !== cond.val;
    if (cond.op === '>') return actual > cond.val;
    if (cond.op === '<') return actual < cond.val;
    if (cond.op === '>=') return actual >= cond.val;
    if (cond.op === '<=') return actual <= cond.val;
  }

  const a = String(actual).toLowerCase();
  const b = String(cond.val).toLowerCase();
  if (cond.op === '=') return a === b;
  if (cond.op === '!=') return a !== b;
  if (cond.op === '>') return a > b;
  if (cond.op === '<') return a < b;
  if (cond.op === '>=') return a >= b;
  return a <= b;
}

function splitTopLevel(clause: string, sep: RegExp): string[] {
  const parts: string[] = [];
  let quote: string | null = null;
  let buf = '';
  let i = 0;

  while (i < clause.length) {
    const ch = clause[i];
    if ((ch === "'" || ch === '"') && clause[i - 1] !== '\\') {
      quote = quote === ch ? null : quote ?? ch;
      buf += ch;
      i += 1;
      continue;
    }
    if (!quote) {
      const rest = clause.slice(i);
      const match = rest.match(sep);
      if (match && match.index === 0) {
        parts.push(buf.trim());
        buf = '';
        i += match[0].length;
        continue;
      }
    }
    buf += ch;
    i += 1;
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}

function parseCondition(raw: string): Condition | null {
  const m = raw.match(/^\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(!=|>=|<=|=|>|<|LIKE)\s*(.+?)\s*$/i);
  if (!m) return null;
  return {
    col: m[1].toLowerCase(),
    op: m[2].toUpperCase() as Condition['op'],
    val: parseLiteral(m[3]),
  };
}

function evaluateWhere(rows: SqlRow[], whereClause: string): { rows: SqlRow[]; cols: string[] } | SqlError {
  const orGroups = splitTopLevel(whereClause, /\bOR\b/i);
  const parsedGroups: Condition[][] = [];
  const referencedCols: string[] = [];

  for (const group of orGroups) {
    const andParts = splitTopLevel(group, /\bAND\b/i);
    const conds: Condition[] = [];
    for (const part of andParts) {
      const cond = parseCondition(part);
      if (!cond) {
        return { ok: false, error: `Condition WHERE invalide : « ${part} ».` };
      }
      conds.push(cond);
      referencedCols.push(cond.col);
    }
    parsedGroups.push(conds);
  }

  const matched = rows.filter((row) =>
    parsedGroups.some((group) => group.every((cond) => matchCondition(row, cond))),
  );
  return { rows: matched, cols: referencedCols };
}

/** Pure in-browser SQL engine over static portfolio tables. */
export function executeMiniSql(rawQuery: string, db: SqlDatabase): SqlResult | SqlError {
  const cleaned = rawQuery.trim().replace(/;+\s*$/, '').trim();
  if (!cleaned) {
    return { ok: false, error: 'Requête vide. Essaie : SELECT * FROM projects;' };
  }

  // SHOW TABLES utility
  if (/^SHOW\s+TABLES$/i.test(cleaned)) {
    const rows: SqlRow[] = Object.entries(db)
      .filter(([name]) => name !== 'secrets')
      .map(([name, t]) => ({
        table_name: name,
        rows: t.rows.length,
        indexed_cols: t.indexed.join(', '),
      }));
    return {
      ok: true,
      columns: ['table_name', 'rows', 'indexed_cols'],
      rows,
      table: 'information_schema',
      isSecretQuery: false,
      plan: {
        strategy: 'Catalog Lookup (pg_class)',
        usedIndex: true,
        scannedRows: rows.length,
        returnedRows: rows.length,
        simulatedMs: 0.08,
        naiveMs: 0.42,
        steps: [
          { label: 'Metadata Catalog', costPct: 72, detail: 'Read table registry' },
          { label: 'Projection', costPct: 28, detail: `${rows.length} tables visible` },
        ],
      },
    };
  }

  const stripped = cleaned.replace(/^EXPLAIN(\s+ANALYZE)?\s+/i, '');
  const m = stripped.match(
    /^SELECT\s+(DISTINCT\s+)?(.+?)\s+FROM\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+WHERE\s+(.+?))?(?:\s+GROUP\s+BY\s+([a-zA-Z_][a-zA-Z0-9_]*))?(?:\s+ORDER\s+BY\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i,
  );

  if (!m) {
    return {
      ok: false,
      error:
        'Syntaxe supportée : SELECT [DISTINCT] cols FROM table [WHERE ...] [GROUP BY col] [ORDER BY col ASC|DESC] [LIMIT n] ; ou SHOW TABLES;',
    };
  }

  const isDistinct = Boolean(m[1]);
  const selectRaw = m[2].trim();
  const tableName = m[3].toLowerCase();
  const whereClause = m[4]?.trim();
  const groupCol = m[5]?.toLowerCase();
  const orderCol = m[6]?.toLowerCase();
  const orderDir = (m[7] ?? 'ASC').toUpperCase();
  const limitNum = m[8] ? Number(m[8]) : undefined;

  const tableDef = db[tableName];
  if (!tableDef) {
    const visible = Object.keys(db)
      .filter((k) => k !== 'secrets')
      .join(', ');
    return { ok: false, error: `Table inconnue : « ${tableName} ». Disponibles : ${visible}.` };
  }

  let working = tableDef.rows.map((r) => ({ ...r }));
  let whereCols: string[] = [];

  if (whereClause) {
    const filtered = evaluateWhere(working, whereClause);
    if ('ok' in filtered) return filtered;
    working = filtered.rows;
    whereCols = filtered.cols;
  }

  // GROUP BY support (supports `col, COUNT(*) [AS alias]`)
  let columns: string[] = [];
  if (groupCol) {
    const counts = new Map<string, { key: SqlValue; count: number }>();
    for (const r of working) {
      const k = r[groupCol] ?? null;
      const sk = String(k);
      const entry = counts.get(sk);
      if (entry) entry.count += 1;
      else counts.set(sk, { key: k, count: 1 });
    }
    const countCol = selectRaw.match(/COUNT\(\*\)(?:\s+AS\s+([a-zA-Z_][a-zA-Z0-9_]*))?/i)?.[1] ?? 'count';
    working = Array.from(counts.values()).map((entry) => ({
      [groupCol]: entry.key,
      [countCol]: entry.count,
    }));
    columns = [groupCol, countCol];
  } else if (/^COUNT\(\*\)(?:\s+AS\s+([a-zA-Z_][a-zA-Z0-9_]*))?$/i.test(selectRaw)) {
    const alias = selectRaw.match(/AS\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i)?.[1] ?? 'count';
    working = [{ [alias]: working.length }];
    columns = [alias];
  } else if (selectRaw === '*') {
    columns = tableDef.rows.length > 0 ? Object.keys(tableDef.rows[0]) : [];
  } else {
    columns = splitTopLevel(selectRaw, /,/).map((c) => c.toLowerCase());
    if (tableDef.rows.length > 0) {
      const valid = new Set(Object.keys(tableDef.rows[0]));
      const bad = columns.find((c) => !valid.has(c));
      if (bad) {
        return {
          ok: false,
          error: `Colonne inconnue « ${bad} » dans ${tableName}. Colonnes : ${[...valid].join(', ')}.`,
        };
      }
    }
    working = working.map((r) => {
      const next: SqlRow = {};
      for (const c of columns) next[c] = r[c] ?? null;
      return next;
    });
  }

  if (isDistinct) {
    const seen = new Set<string>();
    working = working.filter((r) => {
      const key = JSON.stringify(r);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  if (orderCol) {
    working.sort((a, b) => {
      const va = a[orderCol];
      const vb = b[orderCol];
      if (typeof va === 'number' && typeof vb === 'number') {
        return orderDir === 'DESC' ? vb - va : va - vb;
      }
      const sa = String(va ?? '');
      const sb = String(vb ?? '');
      return orderDir === 'DESC' ? sb.localeCompare(sa) : sa.localeCompare(sb);
    });
  }

  if (limitNum !== undefined && Number.isFinite(limitNum)) {
    working = working.slice(0, Math.max(0, limitNum));
  }

  const usedIndex = whereCols.some((c) => tableDef.indexed.includes(c));
  const totalRows = tableDef.rows.length;
  const scannedRows = usedIndex ? Math.max(1, working.length) : totalRows;
  const simulatedMs = Number((usedIndex ? 0.14 + working.length * 0.03 : 0.62 + totalRows * 0.09).toFixed(2));
  const naiveMs = Number((1.15 + totalRows * 0.34).toFixed(2));

  const steps = [
    {
      label: usedIndex ? `B-Tree Index Scan (${whereCols.find((c) => tableDef.indexed.includes(c))})` : `Seq Scan on ${tableName}`,
      costPct: usedIndex ? 28 : 66,
      detail: `${scannedRows}/${totalRows} rows read`,
    },
    ...(groupCol
      ? [{ label: `HashAggregate (${groupCol})`, costPct: 24, detail: `${working.length} buckets` }]
      : []),
    ...(orderCol
      ? [{ label: `Sort (${orderCol} ${orderDir})`, costPct: 22, detail: 'quicksort in-memory' }]
      : []),
    {
      label: 'Project & Serialize',
      costPct: 18,
      detail: `${working.length} row${working.length > 1 ? 's' : ''} emitted`,
    },
  ];

  return {
    ok: true,
    columns,
    rows: working,
    table: tableName,
    isSecretQuery: tableName === 'secrets',
    plan: {
      strategy: usedIndex ? 'Index Scan (B-Tree)' : 'Sequential Scan',
      usedIndex,
      scannedRows,
      returnedRows: working.length,
      simulatedMs,
      naiveMs,
      steps,
    },
  };
}
