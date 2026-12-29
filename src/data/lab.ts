import type { SqlDatabase } from '../core/miniSql';
import type { CodeLang } from '../core/syntax';

export const PROFILE = {
  id: 'BENCH-01',
  handle: 'hugo.dev',
  location: 'FR · UTC+1',
  status: 'DISPONIBLE · R&D / PROD',
  email: 'contact@example.com', // Placeholder à remplacer
  githubUrl: 'https://github.com/your-handle', // Placeholder à remplacer
  linkedinUrl: 'https://linkedin.com/in/your-handle', // Placeholder à remplacer
  heroPlate: '/assets/hero-plate.jpg',
} as const;

export interface DossierCodeTab {
  lang: CodeLang;
  label: string;
  filename: string;
  code: string;
}

export interface DossierItem {
  id: string;
  code: string;
  year: string;
  title: string;
  discipline: string;
  stack: string[];
  plate: string;
  plateAlt: string;
  metric: string;
  brief: string;
  decisions: string[];
  pipeline: string[];
  repoUrl: string;
  placeholder: boolean;
  snippets: DossierCodeTab[];
}

export const DOSSIERS: DossierItem[] = [
  {
    id: 'agent-router',
    code: 'D-01',
    year: '2026',
    title: 'Orchestrateur Multi-Agents',
    discipline: 'IA · Automation · Python',
    stack: ['Python', 'FastAPI', 'PostgreSQL', 'SSE'],
    plate: '/assets/plate-agent.jpg',
    plateAlt: 'Module de patchbay noir mat avec câbles tressés et connecteur orange signal',
    metric: 'Retry & Fallback déterministe',
    brief:
      'Routage d’appels LLM encapsulé dans une machine d’états stricte : budgets tokens par exécution, bac à sable d’outils typé, journalisation SQL intégrale et reprise sans perte en cas d’échec réseau.',
    decisions: [
      'Jamais de boucle agent libre sans plafond de coût ni timeout explicite.',
      'Chaque décision d’outil est persistée en JSONB avant exécution pour replay exact.',
      'Streaming SSE vers un cockpit React sans polling ni blocage thread.',
    ],
    pipeline: ['WEBHOOK', 'POLICY GATE', 'LLM ROUTER', 'TOOL SANDBOX', 'SQL TRACE'],
    repoUrl: 'https://github.com/your-handle',
    placeholder: true,
    snippets: [
      {
        lang: 'python',
        label: 'Python',
        filename: 'router.py',
        code: `async def route_task(job: TaskPayload, db: Pool) -> RunResult:
    # Garde-fou coût avant tout appel modèle
    model = pick_model(job.complexity, budget_usd=job.max_cost)
    async with trace_span(db, job.id, model=model) as span:
        try:
            plan = await llm.structured(model, job.prompt, schema=ToolPlan)
            return await execute_sandboxed(plan, span=span)
        except TimeoutError:
            # Bascule propre vers un modèle rapide de secours
            return await fallback_route(job, span=span)`,
      },
      {
        lang: 'sql',
        label: 'SQL',
        filename: 'traces.sql',
        code: `CREATE INDEX idx_runs_status_created
  ON agent_runs (status, created_at DESC);

SELECT model, COUNT(*) AS runs
FROM agent_runs
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY model
ORDER BY runs DESC;`,
      },
    ],
  },
  {
    id: 'rust-ingest',
    code: 'D-02',
    year: '2026',
    title: 'Moteur d’Ingestion Rust',
    discipline: 'Rust · Tokio · SQL',
    stack: ['Rust', 'Tokio', 'PostgreSQL', 'Docker'],
    plate: '/assets/plate-rust.jpg',
    plateAlt: 'Ailettes de refroidissement en acier usiné noir et entretoises cuivre sous lumière ambre',
    metric: 'Batch Upsert Idempotent',
    brief:
      'CLI et démon haute cadence chargé d’absorber, normaliser et dédupliquer des flux hétérogènes avant insertion transactionnelle par lots dans PostgreSQL — conçu pour tourner avec une empreinte mémoire minime.',
    decisions: [
      'Pipeline borné par mpsc channel pour éviter toute explosion mémoire sous rafale.',
      'Clé d’idempotence calculée côté Rust pour rejouer un fichier sans doublon.',
      'Binaire statique unique déployable en conteneur minimal scratch/alpine.',
    ],
    pipeline: ['RAW STREAM', 'TOKIO PARSE', 'DEDUP HASH', 'BATCH TX', 'PG UPSERT'],
    repoUrl: 'https://github.com/your-handle',
    placeholder: true,
    snippets: [
      {
        lang: 'rust',
        label: 'Rust',
        filename: 'ingest.rs',
        code: `pub async fn flush_batch(pool: &PgPool, batch: Vec<Event>) -> Result<u64> {
    if batch.is_empty() { return Ok(0); }
    let mut tx = pool.begin().await?;
    let mut affected = 0u64;
    for chunk in batch.chunks(500) {
        // Insertion atomique idempotente
        let res = sqlx::query("INSERT INTO events (id, kind, payload) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING")
            .execute(&mut *tx).await?;
        affected += res.rows_affected();
    }
    tx.commit().await?;
    Ok(affected)
}`,
      },
      {
        lang: 'sql',
        label: 'SQL',
        filename: 'dedup.sql',
        code: `EXPLAIN ANALYZE
SELECT id, kind
FROM events
WHERE status = 'pending'
ORDER BY created_at ASC
LIMIT 500;`,
      },
    ],
  },
  {
    id: 'hybrid-memory',
    code: 'D-03',
    year: '2025',
    title: 'Mémoire Hybride SQL + Vecteurs',
    discipline: 'IA · SQL · Search',
    stack: ['PostgreSQL', 'pgvector', 'Python', 'React'],
    plate: '/assets/plate-sql.jpg',
    plateAlt: 'Plaques de verre fumé obsidienne alignées et traversées par un faisceau orange',
    metric: 'BM25 + Cosine RRF',
    brief:
      'Moteur de recherche sémantique et lexicale unifié directement dans PostgreSQL (zéro base vectorielle externe à opérer), avec fusion de rangs RRF et citations exactes vers la source.',
    decisions: [
      'Évite la dérive de sync entre deux bases : tout vit dans une seule transaction SQL.',
      'Requête de fusion lexicale + cosinus pondérée pour attraper sigles et synonymes.',
      'Jeu de questions d’évaluation automatisé à chaque changement de chunking.',
    ],
    pipeline: ['DOCUMENTS', 'CHUNKER', 'EMBEDDINGS', 'RRF FUSION', 'CITED UI'],
    repoUrl: 'https://github.com/your-handle',
    placeholder: true,
    snippets: [
      {
        lang: 'sql',
        label: 'SQL',
        filename: 'hybrid.sql',
        code: `WITH lex AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY ts_rank(tsv, q) DESC) AS r
  FROM chunks, websearch_to_tsquery('french', $1) q
  WHERE tsv @@ q LIMIT 30
), vec AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY embedding <=> $2) AS r
  FROM chunks LIMIT 30
)
SELECT c.id, c.source_ref
FROM chunks c
LEFT JOIN lex USING (id)
LEFT JOIN vec USING (id)
ORDER BY COALESCE(1.0 / (60 + lex.r), 0) + COALESCE(1.0 / (60 + vec.r), 0) DESC
LIMIT 8;`,
      },
      {
        lang: 'python',
        label: 'Python',
        filename: 'eval.py',
        code: `def recall_at_k(cases: list[EvalCase], k: int = 5) -> float:
    hits = 0
    for case in cases:
        found = search_hybrid(case.query, limit=k)
        if case.expected_doc_id in [doc.id for doc in found]:
            hits += 1
    return round(hits / max(1, len(cases)), 3)`,
      },
    ],
  },
  {
    id: 'bench-ui',
    code: 'D-04',
    year: '2025',
    title: 'Cockpit Opérateur React',
    discipline: 'React · TypeScript · Telemetry',
    stack: ['React', 'TypeScript', 'Canvas 2D', 'FastAPI'],
    plate: '/assets/hero-plate.jpg',
    plateAlt: 'Instrument aluminium anodisé noir avec molette orange et pistes PCB cuivre',
    metric: '60fps · Keyboard-First',
    brief:
      'Interface d’exploitation pensée comme un pupitre matériel : raccourcis clavier complets, diff visuel de payloads, filtres instantanés et streaming temps réel sans saccade de rendu.',
    decisions: [
      'Séparation stricte entre flux haute fréquence (refs/canvas) et état UI React.',
      'Palette de commandes intégrée pour inspecter et rejouer un job en 2 frappes.',
      'Accessibilité clavier complète et respect strict de prefers-reduced-motion.',
    ],
    pipeline: ['SSE STREAM', 'RING BUFFER', 'DIFF ENGINE', 'COMMAND UI', 'AUDIT LOG'],
    repoUrl: 'https://github.com/your-handle',
    placeholder: true,
    snippets: [
      {
        lang: 'ts',
        label: 'TypeScript',
        filename: 'ringBuffer.ts',
        code: `export function pushBounded<T>(items: T[], next: T, max = 120): T[] {
  const merged = items.length >= max ? items.slice(items.length - max + 1) : items.slice();
  merged.push(next);
  return merged;
}

export function formatLatency(ms: number): string {
  return ms < 1 ? '<1ms' : ms < 1000 ? Math.round(ms) + 'ms' : (ms / 1000).toFixed(2) + 's';
}`,
      },
    ],
  },
];

// ---- DAG Router Simulator data ----
export interface DagNodeDef {
  id: string;
  label: string;
  sub: string;
  x: number; // percentage of stage (0..100)
  y: number;
  baseMs: number;
  cost: number;
  role: 'entry' | 'ai' | 'rust' | 'sql' | 'python' | 'out';
  fallback?: string;
}

export interface DagEdgeDef {
  from: string;
  to: string;
  dashed?: boolean;
}

export const DAG_NODES: DagNodeDef[] = [
  { id: 'trigger', label: 'TRIGGER', sub: 'Webhook / Cron', x: 8, y: 50, baseMs: 12, cost: 0, role: 'entry' },
  { id: 'router', label: 'LLM ROUTER', sub: 'Classify & Plan', x: 29, y: 50, baseMs: 185, cost: 0.0024, role: 'ai', fallback: 'python' },
  { id: 'rust', label: 'RUST PARSER', sub: 'Tokio · Validate', x: 53, y: 21, baseMs: 18, cost: 0.0001, role: 'rust' },
  { id: 'sql', label: 'SQL MEMORY', sub: 'pgvector · RRF', x: 53, y: 50, baseMs: 24, cost: 0.0002, role: 'sql' },
  { id: 'python', label: 'PY WORKER', sub: 'Async Sandbox', x: 53, y: 79, baseMs: 92, cost: 0.0008, role: 'python' },
  { id: 'verify', label: 'VERIFIER', sub: 'Schema & Policy', x: 75, y: 50, baseMs: 36, cost: 0.0006, role: 'ai' },
  { id: 'sink', label: 'OUTPUT', sub: 'API / UI Stream', x: 92, y: 50, baseMs: 14, cost: 0, role: 'out' },
];

export const DAG_EDGES: DagEdgeDef[] = [
  { from: 'trigger', to: 'router' },
  { from: 'trigger', to: 'python', dashed: true },
  { from: 'router', to: 'rust' },
  { from: 'router', to: 'sql' },
  { from: 'router', to: 'python' },
  { from: 'rust', to: 'verify' },
  { from: 'sql', to: 'verify' },
  { from: 'python', to: 'verify' },
  { from: 'verify', to: 'sink' },
];

export const DAG_SCENARIOS = [
  { id: 'triage', label: 'Triage Ticket', payload: '{"src":"support","prio":"p1"}', branch: ['rust', 'sql', 'verify'] },
  { id: 'ingest', label: 'Ingest PDF', payload: '{"pages":42,"ocr":true}', branch: ['rust', 'python', 'verify'] },
  { id: 'anomaly', label: 'Anomaly Alert', payload: '{"metric":"p99_ms","val":812}', branch: ['sql', 'python', 'verify'] },
  { id: 'audit', label: 'Code Audit', payload: '{"lang":"rust","diff":184}', branch: ['rust', 'sql', 'python', 'verify'] },
] as const;

// ---- Mini SQL database ----
export const SQL_PRESETS = [
  { label: 'Tous les projets', query: 'SELECT code, title, discipline, year FROM projects ORDER BY year DESC;' },
  { label: 'Stack Rust + SQL', query: "SELECT name, layer, level FROM skills WHERE layer LIKE '%system%' OR name = 'SQL';" },
  { label: 'GROUP BY couche', query: 'SELECT layer, COUNT(*) AS total FROM skills GROUP BY layer ORDER BY total DESC;' },
  { label: 'Benchmarks', query: 'SELECT task, runtime, latency_ms FROM benchmarks ORDER BY latency_ms ASC LIMIT 5;' },
  { label: 'EXPLAIN indexé', query: "EXPLAIN ANALYZE SELECT name, detail FROM skills WHERE name = 'Rust';" },
] as const;

export const LAB_DB: SqlDatabase = {
  projects: {
    indexed: ['code', 'year'],
    rows: [
      { code: 'D-01', title: 'Orchestrateur Multi-Agents', discipline: 'IA / Python', year: 2026, status: 'template' },
      { code: 'D-02', title: 'Moteur d’Ingestion Rust', discipline: 'Rust / SQL', year: 2026, status: 'template' },
      { code: 'D-03', title: 'Mémoire Hybride pgvector', discipline: 'IA / SQL', year: 2025, status: 'template' },
      { code: 'D-04', title: 'Cockpit Opérateur React', discipline: 'React / TS', year: 2025, status: 'template' },
    ],
  },
  skills: {
    indexed: ['name', 'layer'],
    rows: [
      { name: 'IA', layer: 'intelligence', level: 'core', detail: 'Agents, evals, tool-calling, RAG' },
      { name: 'Automation', layer: 'orchestration', level: 'core', detail: 'Webhooks, crons, workers, garde-fous' },
      { name: 'Python', layer: 'backend', level: 'core', detail: 'FastAPI, async pipelines, data/ML' },
      { name: 'React', layer: 'interface', level: 'core', detail: 'TypeScript, streaming SSE, clavier' },
      { name: 'SQL', layer: 'data-system', level: 'core', detail: 'PostgreSQL, B-Tree, pgvector, RRF' },
      { name: 'Rust', layer: 'data-system', level: 'core', detail: 'Tokio, CLI, zero-overhead parsing' },
      { name: 'Docker', layer: 'orchestration', level: 'stack', detail: 'Builds reproductibles & edge' },
      { name: 'TypeScript', layer: 'interface', level: 'stack', detail: 'Typage strict end-to-end' },
    ],
  },
  benchmarks: {
    indexed: ['runtime'],
    rows: [
      { task: 'JSON dedup 10k rows', runtime: 'rust', latency_ms: 4.2 },
      { task: 'B-Tree indexed lookup', runtime: 'sql', latency_ms: 0.14 },
      { task: 'Hybrid RRF top-8', runtime: 'sql', latency_ms: 11.8 },
      { task: 'Async tool dispatch', runtime: 'python', latency_ms: 28.5 },
      { task: 'UI frame commit', runtime: 'canvas', latency_ms: 1.9 },
      { task: 'Seq scan fallback', runtime: 'sql', latency_ms: 42.3 },
    ],
  },
  secrets: {
    indexed: ['code'],
    rows: [
      { code: 'SEC-01', hint: 'Essaie le Konami code : ↑↑↓↓←→←→BA', effect: 'Mode CRT PROTOTYPE-99' },
      { code: 'SEC-02', hint: 'Presse X n’importe où sur la page', effect: 'Vue éclatée 3D CAD' },
      { code: 'SEC-03', hint: 'Presse L puis déplace la souris', effect: 'Loupe d’inspection optique' },
      { code: 'SEC-04', hint: 'Double-clique LLM ROUTER dans le DAG', effect: 'Panne + bascule fallback' },
    ],
  },
};
