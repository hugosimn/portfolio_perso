export type ManifoldId = 'knot' | 'sphere' | 'rings' | 'terrain' | 'lattice' | 'horizon';

export interface Skill {
  index: string;
  name: string;
  scope: string;
  manifold: ManifoldId;
}

export interface Project {
  id: string;
  index: string;
  title: string;
  category: string;
  year: string;
  manifold: ManifoldId;
  summary: string;
  stack: string[];
  url: string;
}

export const PROFILE = {
  name: 'Hugo',
  line: 'AI, Automation, Python, React, SQL & Rust.',
  email: 'hl.smn6@gmail.com',
  github: 'https://github.com/hugosimn?tab=repositories',
  linkedin: 'https://www.linkedin.com/in/hugo-simon-b5b390185/',
} as const;

export const SKILLS: Skill[] = [
  { index: '01', name: 'AI', scope: 'Agents, RAG, evaluation', manifold: 'sphere' },
  { index: '02', name: 'Automation', scope: 'Workflows, pipelines, webhooks', manifold: 'rings' },
  { index: '03', name: 'Python', scope: 'FastAPI, async, data', manifold: 'knot' },
  { index: '04', name: 'React', scope: 'TypeScript, fast interfaces', manifold: 'lattice' },
  { index: '05', name: 'SQL', scope: 'PostgreSQL, indexing, pgvector', manifold: 'terrain' },
  { index: '06', name: 'Rust', scope: 'Systems tools, CLI, performance', manifold: 'rings' },
];

export const PROJECTS: Project[] = [
  {
    id: 'ai-orchestrator',
    index: '01',
    title: 'AI Orchestrator',
    category: 'AI · Python',
    year: '2026',
    manifold: 'sphere',
    summary:
      'Multi-agent routing with cost budgets, error recovery, and full traceability in PostgreSQL.',
    stack: ['Python', 'FastAPI', 'PostgreSQL'],
    url: 'https://github.com/hugosimn?tab=repositories',
  },
  {
    id: 'rust-pipeline',
    index: '02',
    title: 'Rust Pipeline',
    category: 'Rust · SQL',
    year: '2026',
    manifold: 'rings',
    summary:
      'High-throughput ingestion, deduplication, and transactional batch inserts with minimal memory overhead.',
    stack: ['Rust', 'Tokio', 'SQL'],
    url: 'https://github.com/hugosimn?tab=repositories',
  },
  {
    id: 'hybrid-search',
    index: '03',
    title: 'Hybrid Search',
    category: 'AI · PostgreSQL',
    year: '2025',
    manifold: 'terrain',
    summary:
      'Unified full-text and vector search engine inside PostgreSQL with rank fusion and verifiable citations.',
    stack: ['PostgreSQL', 'pgvector', 'Python'],
    url: 'https://github.com/hugosimn?tab=repositories',
  },
  {
    id: 'react-cockpit',
    index: '04',
    title: 'React Cockpit',
    category: 'React · TypeScript',
    year: '2025',
    manifold: 'lattice',
    summary:
      'Real-time monitoring interface engineered for scanning speed and keyboard-first navigation.',
    stack: ['React', 'TypeScript', 'SSE'],
    url: 'https://github.com/hugosimn?tab=repositories',
  },
];
