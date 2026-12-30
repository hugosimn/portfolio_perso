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
  line: 'IA, Automation, Python, React, SQL & Rust.',
  email: 'hl.smn6@gmail.com',
  github: 'https://github.com/hugosimn?tab=repositories',
  linkedin: 'https://www.linkedin.com/in/hugo-simon-b5b390185/',
} as const;

export const SKILLS: Skill[] = [
  { index: '01', name: 'IA', scope: 'Agents, RAG, évaluation', manifold: 'sphere' },
  { index: '02', name: 'Automation', scope: 'Workflows, pipelines, webhooks', manifold: 'rings' },
  { index: '03', name: 'Python', scope: 'FastAPI, async, data', manifold: 'knot' },
  { index: '04', name: 'React', scope: 'TypeScript, interfaces rapides', manifold: 'lattice' },
  { index: '05', name: 'SQL', scope: 'PostgreSQL, indexation, pgvector', manifold: 'terrain' },
  { index: '06', name: 'Rust', scope: 'Outils système, CLI, perf', manifold: 'rings' },
];

export const PROJECTS: Project[] = [
  {
    id: 'orchestrateur',
    index: '01',
    title: 'Orchestrateur IA',
    category: 'IA · Python',
    year: '2026',
    manifold: 'sphere',
    summary:
      'Routage multi-agents avec budgets de coût, reprise sur erreur et traçabilité complète dans PostgreSQL.',
    stack: ['Python', 'FastAPI', 'PostgreSQL'],
    url: 'https://github.com/hugosimn?tab=repositories',
  },
  {
    id: 'moteur-rust',
    index: '02',
    title: 'Pipeline Rust',
    category: 'Rust · SQL',
    year: '2026',
    manifold: 'rings',
    summary:
      'Ingestion haute cadence, déduplication et insertion transactionnelle par lots avec une empreinte mémoire réduite.',
    stack: ['Rust', 'Tokio', 'SQL'],
    url: 'https://github.com/hugosimn?tab=repositories',
  },
  {
    id: 'recherche-hybride',
    index: '03',
    title: 'Recherche Hybride',
    category: 'IA · PostgreSQL',
    year: '2025',
    manifold: 'terrain',
    summary:
      'Moteur plein texte et vectoriel unifié dans PostgreSQL avec fusion de rangs et citations vérifiables.',
    stack: ['PostgreSQL', 'pgvector', 'Python'],
    url: 'https://github.com/hugosimn?tab=repositories',
  },
  {
    id: 'interface-temps-reel',
    index: '04',
    title: 'Cockpit React',
    category: 'React · TypeScript',
    year: '2025',
    manifold: 'lattice',
    summary:
      'Interface de supervision temps réel conçue pour la vitesse de lecture et la navigation au clavier.',
    stack: ['React', 'TypeScript', 'SSE'],
    url: 'https://github.com/hugosimn?tab=repositories',
  },
];
