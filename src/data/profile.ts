export type VisualMode = 'lab' | 'webgl';

export interface SkillItem {
  id: string;
  label: string;
  category: 'core' | 'stack';
  detail: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  summary: string;
  stack: string[];
  year: string;
  kind: string;
  highlights: string[];
  architecture: string;
  demoUrl: string;
  repoUrl: string;
  placeholder: boolean;
}

export interface PrincipleItem {
  code: string;
  title: string;
  desc: string;
}

export const PROFILE = {
  handle: 'hugo.dev',
  name: 'Hugo',
  role: 'AI & Systems Automation Engineer',
  availability: 'Disponible · Projets & R&D',
  location: 'France · Remote',
  tagline: 'Je transforme des workflows complexes en systèmes IA rapides, autonomes et fiables.',
  bio: 'De l’orchestration d’agents IA et pipelines Python jusqu’aux moteurs Rust critiques, bases SQL affûtées et interfaces React réactives.',
  email: 'contact@example.com', // Placeholder à remplacer
  githubUrl: 'https://github.com/your-handle', // Placeholder à remplacer
  linkedinUrl: 'https://linkedin.com/in/your-handle', // Placeholder à remplacer
} as const;

export const SKILLS: SkillItem[] = [
  { id: 'ia', label: 'IA', category: 'core', detail: 'Agents, RAG, evals & orchestration LLM' },
  { id: 'automation', label: 'Automation', category: 'core', detail: 'Pipelines autonomes, webhooks, scheduling' },
  { id: 'python', label: 'Python', category: 'core', detail: 'FastAPI, async pipelines, data & ML tooling' },
  { id: 'react', label: 'React', category: 'core', detail: 'Interfaces rapides, TypeScript, état temps réel' },
  { id: 'sql', label: 'SQL', category: 'core', detail: 'PostgreSQL, modélisation, indexation & analytics' },
  { id: 'rust', label: 'Rust', category: 'core', detail: 'Services critiques, CLI, perf & zéro-overhead' },
  { id: 'rag', label: 'LLM / RAG', category: 'stack', detail: 'Chunking sémantique, vecteurs & citations' },
  { id: 'pgvector', label: 'PostgreSQL', category: 'stack', detail: 'pgvector, CTEs, requêtes optimisées' },
  { id: 'fastapi', label: 'FastAPI', category: 'stack', detail: 'APIs typées, streaming SSE & validation' },
  { id: 'ts', label: 'TypeScript', category: 'stack', detail: 'Typage strict end-to-end & DX propre' },
  { id: 'tokio', label: 'Tokio / CLI', category: 'stack', detail: 'Concurrency async & outils système' },
  { id: 'docker', label: 'Docker', category: 'stack', detail: 'Builds reproductibles & déploiements edge' },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'agent-ops',
    index: '01',
    title: 'Orchestrateur Multi-Agents',
    subtitle: 'IA · Automation · Python',
    summary:
      'Moteur d’exécution d’agents IA avec routage par outils, mémoire persistante en SQL, garde-fous de coûts et reprise sur erreur.',
    stack: ['Python', 'FastAPI', 'PostgreSQL', 'LLM'],
    year: '2026',
    kind: 'Exemple · Remplace par ton projet',
    highlights: [
      'Pipeline déterministe autour des appels LLM (retry, timeout, fallback modèle)',
      'Journalisation complète des traces, tokens et décisions d’outils dans PostgreSQL',
      'Interface React de supervision temps réel via streaming SSE',
    ],
    architecture: 'Trigger / Webhook → Queue Async → Router LLM → Tool Sandbox → Postgres Trace',
    demoUrl: '#contact',
    repoUrl: 'https://github.com/your-handle',
    placeholder: true,
  },
  {
    id: 'rust-indexer',
    index: '02',
    title: 'Indexeur & Pipeline Rust',
    subtitle: 'Rust · SQL · Performance',
    summary:
      'CLI et worker haute cadence en Rust pour parser, dédupliquer et ingérer des flux de données structurés dans SQL.',
    stack: ['Rust', 'Tokio', 'SQL', 'Docker'],
    year: '2026',
    kind: 'Exemple · Remplace par ton projet',
    highlights: [
      'Streaming zéro-copie avec contrôle fin de la concurrence via Tokio',
      'Insertion par batch transactionnels avec gestion d’idempotence',
      'Binaire autonome léger prêt à tourner en cron ou conteneur minimal',
    ],
    architecture: 'Source Stream → Tokio Parser → Dedup Ring → SQL Batch Upsert',
    demoUrl: '#contact',
    repoUrl: 'https://github.com/your-handle',
    placeholder: true,
  },
  {
    id: 'cockpit-ui',
    index: '03',
    title: 'Cockpit Automation Temps Réel',
    subtitle: 'React · TypeScript · Python',
    summary:
      'Dashboard de pilotage pour déclencher, inspecter et déboguer des automations métier sans sacrifier la vitesse d’affichage.',
    stack: ['React', 'TypeScript', 'Python', 'SQL'],
    year: '2025',
    kind: 'Exemple · Remplace par ton projet',
    highlights: [
      'Filtrage instantané, raccourcis clavier et vues haute densité lisibles',
      'Replay unitaire d’un run échoué avec diff des payloads d’entrée/sortie',
      'Optimisation des rendus pour garder une navigation fluide à 60 fps',
    ],
    architecture: 'React UI ↔ API FastAPI (SSE) ↔ Scheduler Jobs ↔ Postgres Logs',
    demoUrl: '#contact',
    repoUrl: 'https://github.com/your-handle',
    placeholder: true,
  },
  {
    id: 'rag-engine',
    index: '04',
    title: 'Base de Connaissance Hybride',
    subtitle: 'IA · SQL · Vector Search',
    summary:
      'Système de recherche hybride (plein texte + vecteurs) directement adossé à PostgreSQL pour des réponses sourcées et vérifiables.',
    stack: ['Python', 'PostgreSQL', 'pgvector', 'React'],
    year: '2025',
    kind: 'Exemple · Remplace par ton projet',
    highlights: [
      'Fusion BM25 / plein texte SQL + similarité vectorielle pour un meilleur rappel',
      'Citations systématiques vers le document source et score de pertinence',
      'Jeux d’évaluation automatisés pour détecter toute régression de prompt',
    ],
    architecture: 'Docs → Chunker → Embeddings → SQL Hybrid Rank → Cited Answer',
    demoUrl: '#contact',
    repoUrl: 'https://github.com/your-handle',
    placeholder: true,
  },
];

export const PRINCIPLES: PrincipleItem[] = [
  {
    code: '01',
    title: 'Vitesse & Zéro Bloat',
    desc: 'Ce portfolio tourne sans framework ni librairie 3D : Canvas 2D, shader GLSL pur et audio Web Audio natif.',
  },
  {
    code: '02',
    title: 'Automatiser le répétitif',
    desc: 'Si une action revient trois fois, elle devient un script Python, un binaire Rust ou un agent supervisé.',
  },
  {
    code: '03',
    title: 'Obsession de la clarté',
    desc: 'Des schémas SQL propres, des interfaces lisibles et des effets qui servent la sensation sans cacher le fond.',
  },
];
