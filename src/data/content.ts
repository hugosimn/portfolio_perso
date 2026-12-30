export type ManifoldId =
  | 'knot'
  | 'horizon'
  | 'skill-ai'
  | 'skill-automation'
  | 'skill-python'
  | 'skill-react'
  | 'skill-sql'
  | 'skill-rust'
  | 'project-mailgo'
  | 'project-sap-erp'
  | 'project-process-hub'
  | 'project-alerting'
  | 'project-moon';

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
  url?: string;
}

export const PROFILE = {
  name: 'Hugo',
  line: 'AI, Automation, Python, React, SQL & Rust.',
  email: 'hl.smn6@gmail.com',
  github: 'https://github.com/hugosimn?tab=repositories',
  linkedin: 'https://www.linkedin.com/in/hugo-simon-b5b390185/',
} as const;

export const SKILLS: Skill[] = [
  { index: '01', name: 'AI', scope: 'Agents, RAG, evaluation', manifold: 'skill-ai' },
  { index: '02', name: 'Automation', scope: 'Workflows, pipelines, webhooks', manifold: 'skill-automation' },
  { index: '03', name: 'Python', scope: 'FastAPI, async, data', manifold: 'skill-python' },
  { index: '04', name: 'React', scope: 'TypeScript, fast interfaces', manifold: 'skill-react' },
  { index: '05', name: 'SQL', scope: 'PostgreSQL, indexing, pgvector', manifold: 'skill-sql' },
  { index: '06', name: 'Rust', scope: 'Systems tools, CLI, performance', manifold: 'skill-rust' },
];

export const PROJECTS: Project[] = [
  {
    id: 'mailgo',
    index: '01',
    title: 'Mailgo',
    category: 'Rust · Desktop',
    year: '2026',
    manifold: 'project-mailgo',
    summary:
      'High-volume multi-account desktop mail client for macOS and Windows built for 100k–1M messages across IMAP, Microsoft, and Google, powered by a decoupled Rust engine.',
    stack: ['Rust', 'Tauri 2', 'Svelte 5', 'TypeScript', 'Tokio'],
    url: 'https://github.com/hugosimn/mailgo',
  },
  {
    id: 'sap-order-erp',
    index: '02',
    title: 'AI Order-to-SAP ERP',
    category: 'AI · Automation',
    year: '2026',
    manifold: 'project-sap-erp',
    summary:
      'In-house AI ERP system ingesting customer purchase orders in any format, extracting structured data, and converting them into SAP orders with automated correction loops and result tracking.',
    stack: ['AI', 'Python', 'Automation', 'SAP', 'SQL'],
  },
  {
    id: 'internal-process-hub',
    index: '03',
    title: 'Internal Process Hub',
    category: 'Python · React · SQL',
    year: '2026',
    manifold: 'project-process-hub',
    summary:
      'Internal web platform hosting ~60 operational apps integrated with external APIs to streamline workflows and save significant time across multiple teams.',
    stack: ['Python', 'React', 'SQL', 'External APIs'],
  },
  {
    id: 'proactive-alerting',
    index: '04',
    title: 'Proactive Alerting Engine',
    category: 'Python · SQL',
    year: '2025',
    manifold: 'project-alerting',
    summary:
      'Automated daily alerting system querying SQL operational data so employees stay proactive and receive their prioritized tasks every morning.',
    stack: ['Python', 'SQL', 'Automation'],
  },
  {
    id: 'moon',
    index: '05',
    title: 'Moon',
    category: 'React Native · Mobile',
    year: '2026',
    manifold: 'project-moon',
    summary:
      'Offline-first, zero-network cycle and wellness tracking app for iOS and Android featuring daily symptom correlations, pregnancy and pill modes, medical PDF reports, and AES-256-GCM encrypted .moon backups.',
    stack: ['React Native', 'Expo', 'TypeScript', 'AES-256-GCM'],
    url: 'https://github.com/hugosimn/moon_app',
  },
];
