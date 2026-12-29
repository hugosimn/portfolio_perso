export interface Skill {
  index: string;
  name: string;
  scope: string;
}

export interface Project {
  id: string;
  index: string;
  title: string;
  category: string;
  year: string;
  image: string;
  alt: string;
  summary: string;
  stack: string[];
  url: string;
}

export const PROFILE = {
  name: 'Hugo',
  line: 'IA, Automation, Python, React, SQL & Rust.',
  email: 'contact@example.com', // À remplacer
  github: 'https://github.com/your-handle', // À remplacer
  linkedin: 'https://linkedin.com/in/your-handle', // À remplacer
} as const;

export const SKILLS: Skill[] = [
  { index: '01', name: 'IA', scope: 'Agents, RAG, évaluation' },
  { index: '02', name: 'Automation', scope: 'Workflows, pipelines, webhooks' },
  { index: '03', name: 'Python', scope: 'FastAPI, async, data' },
  { index: '04', name: 'React', scope: 'TypeScript, interfaces rapides' },
  { index: '05', name: 'SQL', scope: 'PostgreSQL, indexation, pgvector' },
  { index: '06', name: 'Rust', scope: 'Outils système, CLI, perf' },
];

export const PROJECTS: Project[] = [
  {
    id: 'orchestrateur',
    index: '01',
    title: 'Orchestrateur IA',
    category: 'IA · Python',
    year: '2026',
    image: '/assets/plate-agent.jpg',
    alt: 'Module de routage noir mat et connecteur cuivre',
    summary:
      'Routage multi-agents avec budgets de coût, reprise sur erreur et traçabilité complète dans PostgreSQL.',
    stack: ['Python', 'FastAPI', 'PostgreSQL'],
    url: 'https://github.com/your-handle',
  },
  {
    id: 'moteur-rust',
    index: '02',
    title: 'Pipeline Rust',
    category: 'Rust · SQL',
    year: '2026',
    image: '/assets/plate-rust.jpg',
    alt: 'Ailettes en acier usiné noir et entretoises cuivre',
    summary:
      'Ingestion haute cadence, déduplication et insertion transactionnelle par lots avec une empreinte mémoire réduite.',
    stack: ['Rust', 'Tokio', 'SQL'],
    url: 'https://github.com/your-handle',
  },
  {
    id: 'recherche-hybride',
    index: '03',
    title: 'Recherche Hybride',
    category: 'IA · PostgreSQL',
    year: '2025',
    image: '/assets/plate-sql.jpg',
    alt: 'Plaques de verre fumé alignées dans un châssis aluminium',
    summary:
      'Moteur plein texte et vectoriel unifié dans PostgreSQL avec fusion de rangs et citations vérifiables.',
    stack: ['PostgreSQL', 'pgvector', 'Python'],
    url: 'https://github.com/your-handle',
  },
  {
    id: 'interface-temps-reel',
    index: '04',
    title: 'Cockpit React',
    category: 'React · TypeScript',
    year: '2025',
    image: '/assets/hero-plate.jpg',
    alt: 'Instrument aluminium anodisé noir et pistes cuivre',
    summary:
      'Interface de supervision temps réel conçue pour la vitesse de lecture et la navigation au clavier.',
    stack: ['React', 'TypeScript', 'SSE'],
    url: 'https://github.com/your-handle',
  },
];
