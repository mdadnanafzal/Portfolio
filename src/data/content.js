import resumeUrl from '../assets/Md-Adnan-Afzal-Resume.pdf?url'

export const profile = {
  name: 'Md Adnan Afzal',
  first: 'Adnan',
  role: 'Data Analyst at Capgemini',
  location: 'Bangalore, India',
  email: 'mdadnanafzal6@gmail.com',
  phone: '+91 7205387401',
  links: {
    github: 'https://github.com/mdadnanafzal',
    linkedin: 'https://www.linkedin.com/in/md-adnan-afzal-108a54229/',
    leetcode: 'https://leetcode.com/u/lYcOoDbbki/',
    // change this to the repo you push this site to
    source: 'https://github.com/mdadnanafzal',
  },
  // the single-file preview build can't embed a PDF, so it skips the file
  resume: import.meta.env.MODE === 'single' ? '#contact' : resumeUrl,
  intro:
    'I turn messy enterprise data into dashboards people act on, and build AI agents that reason over graphs.',
  summary: [
    'Microsoft-certified data analyst (PL-300, DP-600) with a year at Capgemini building Power BI and Tableau dashboards, print-ready paginated reports and Databricks datasets with SQL, DAX and Python.',
    'Outside the BI stack I build agentic systems: multi-agent security platforms on graph databases, MCP servers, and LLM workflows that stay deterministic where it matters.',
  ],
}

export const stats = [
  { value: 40, suffix: '%', label: 'faster reporting from tuned SQL pipelines' },
  { value: 25, suffix: '%', label: 'less manual data processing via automation' },
  { value: 27, suffix: '/30', label: 'hackathon score for ARGUS SOC' },
  { value: 15, suffix: '', label: 'developers led as frontend lead' },
]

export const experience = {
  company: 'Capgemini',
  period: 'Jul 2025 – present',
  place: 'Bangalore',
  roles: [
    {
      title: 'Power BI Consultant',
      points: [
        ['Data pipeline optimization', 'Wrote and tuned complex SQL queries and Python scripts to clean and process enterprise data.'],
        ['Dataflow automation', 'Built a Power Automate flow that monitors Power BI workspaces and sends Teams and email failure alerts.'],
        ['Workforce optimization', 'Automated manual system tracking, freeing about 20% of team capacity for core development.'],
        ['Platform migration', 'Developed a custom tool that migrates complex visualizations from Tableau to Power BI.'],
        ['Frontend leadership', 'Frontend lead for a 15-developer team, directing the architecture of enterprise interfaces.'],
        ['Performance engineering', 'Optimized large-dataset rendering with virtualization, lazy loading and pagination.'],
      ],
    },
    {
      title: 'Power BI Developer',
      points: [
        ['Paginated reporting', 'Built print-ready paginated reports in Power BI Report Builder with parameters, grouping and totals.'],
        ['Report design', 'Designed report layouts to business needs, with applied-filter summaries repeated on every page.'],
        ['Data engineering', 'Prepared and transformed source data in Databricks to client requirements for Power BI.'],
        ['Cascading filter fix', 'Fixed cascading-parameter issues so reports load default data with no mandatory filters.'],
        ['Enhancement & optimization', 'Owned critical enhancements and optimizations across Power BI and paginated reports.'],
      ],
    },
  ],
}

export const projects = [
  {
    id: 'argus',
    name: 'ARGUS SOC',
    kicker: 'WeMakeDevs × FalkorDB Graph Hacks',
    date: 'Oct 2026',
    blurb:
      'A multi-agent security operations center that turns raw attack detections into actioned cases. Built by a team of three in four days.',
    points: [
      'Designed the per-tenant FalkorDB graph schema linking alerts to hosts, users, IOCs and MITRE ATT&CK.',
      'Wrote the Cypher queries behind case correlation, blast-radius and attack-path analysis.',
      'Built the MCP server that exposes read-only graph tools for LLM-driven investigations.',
    ],
    stack: ['Python', 'FalkorDB', 'Cypher', 'MCP', 'FastAPI', 'React', 'Docker', 'Anthropic', 'OpenAI'],
    link: 'https://github.com/anandharshit712/Argus-SOC',
    scores: [
      { label: 'Agent effectiveness', got: 5, of: 5 },
      { label: 'Potential impact', got: 5, of: 5 },
      { label: 'Use of FalkorDB', got: 9, of: 10 },
      { label: 'Explainability', got: 4, of: 5 },
      { label: 'Presentation', got: 4, of: 5 },
    ],
    total: '27/30',
  },
  {
    id: 'talos',
    name: 'Talos',
    kicker: 'Multi-agent attack detection engine',
    date: 'Open source',
    blurb:
      'Detects attacks and maps them to MITRE ATT&CK and OWASP through a hierarchy of domain agents, classifiers and eight detectors.',
    points: [
      '1.00 precision on SQLi and XSS, with zero false positives across 459 captured attack events.',
      'Detection stays deterministic; LLMs only explain borderline cases, so it runs fully offline.',
      'Every report is evidence-backed, so analysts can trace each verdict to raw events.',
    ],
    stack: ['Python', 'FastAPI', 'PostgreSQL', 'Pydantic', 'React', 'TypeScript', 'Docker', 'pytest'],
    link: 'https://github.com/anandharshit712/Talos',
    metric: { value: '1.00', label: 'precision on SQLi & XSS' },
  },
]

export const skills = [
  { group: 'Languages & libraries', items: ['Python', 'SQL', 'DAX', 'VB.NET', 'Pandas', 'NumPy', 'Pydantic', 'scikit-learn'] },
  { group: 'Visualization', items: ['Power BI', 'Paginated Reports', 'Tableau', 'Qlik', 'Excel'] },
  { group: 'Data & storage', items: ['SQL Server', 'PostgreSQL', 'Databricks', 'FalkorDB', 'MongoDB'] },
  { group: 'Agentic AI', items: ['LangChain', 'LangGraph', 'Multi-agent systems', 'MCP', 'OpenAI', 'Anthropic', 'NVIDIA NIMs', 'Prompt engineering'] },
  { group: 'Automation', items: ['n8n', 'Power Automate'] },
  { group: 'Web & tools', items: ['React', 'Node.js', 'FastAPI', 'Three.js', 'TypeScript', 'Figma', 'Git', 'Docker'] },
]

// which work each skill shows up in (powers the skill → work highlighting)
export const usedIn = {
  Python: ['ARGUS SOC', 'Talos', 'Capgemini'],
  SQL: ['Capgemini'],
  DAX: ['Capgemini'],
  Pydantic: ['Talos'],
  'Power BI': ['Capgemini'],
  'Paginated Reports': ['Capgemini'],
  Tableau: ['Capgemini'],
  Databricks: ['Capgemini'],
  FalkorDB: ['ARGUS SOC'],
  PostgreSQL: ['Talos'],
  MCP: ['ARGUS SOC'],
  'Multi-agent systems': ['ARGUS SOC', 'Talos'],
  OpenAI: ['ARGUS SOC'],
  Anthropic: ['ARGUS SOC'],
  'Power Automate': ['Capgemini'],
  React: ['ARGUS SOC', 'Talos', 'Capgemini'],
  FastAPI: ['ARGUS SOC', 'Talos'],
  TypeScript: ['Talos'],
  Docker: ['ARGUS SOC', 'Talos'],
  'Three.js': ['This site'],
}

export const certs = [
  { name: 'Power BI Data Analyst Associate', code: 'PL-300', issuer: 'Microsoft', link: 'https://drive.google.com/file/d/1qAwfqnvxjHyb2aTGLcLJRGOQpsi_qJce/view?usp=sharing' },
  { name: 'Fabric Analytics Engineer Associate', code: 'DP-600', issuer: 'Microsoft', link: 'https://drive.google.com/file/d/1uJx4VjVLkd_k2JcmVeLiMQ9Tc6LdT9MB/view?usp=sharing' },
  { name: 'Azure Fundamentals', code: 'AZ-900', issuer: 'Microsoft', link: 'https://drive.google.com/file/d/1aAoky4hFI-VDCfoJNhkzYrIfCoNHs6iX/view?usp=sharing' },
  { name: 'Claude Certified Developer, Foundations', code: 'CCD-F', issuer: 'Anthropic', link: 'https://drive.google.com/file/d/1pCk6FSQi1rVrPG7yJY1EeRgn4Av2SJai/view?usp=sharing' },
  { name: 'OCI 2025 Generative AI Professional', code: 'OCI', issuer: 'Oracle' },
  { name: 'Google Data Analytics', code: 'Coursera', issuer: 'Google' },
]

export const education = {
  school: 'Kalinga Institute of Industrial Technology',
  degree: 'B.Tech, Computer Science and Systems Engineering',
  period: 'Aug 2021 – Aug 2025',
  place: 'Bhubaneswar, Odisha',
}
