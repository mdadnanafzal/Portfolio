import { usedIn } from '../data/content.js'

// The knowledge graph drawn by the particles: me → where I've worked/built → the skills used there.
const WORK = [
  { name: 'Capgemini', kind: 'Employer' },
  { name: 'ARGUS SOC', kind: 'Project' },
  { name: 'Talos', kind: 'Project' },
  { name: 'This site', kind: 'Project' },
]

export function buildGraph() {
  const nodes = [{ name: 'Md Adnan Afzal', kind: 'Me', type: 'me' }]
  WORK.forEach((w) => nodes.push({ ...w, type: 'work' }))
  const index = new Map(nodes.map((n, i) => [n.name, i]))
  const edges = WORK.map((w) => [0, index.get(w.name)])
  for (const [skill, places] of Object.entries(usedIn)) {
    const i = nodes.length
    nodes.push({ name: skill, kind: 'Skill', type: 'skill' })
    index.set(skill, i)
    places.forEach((p) => { if (index.has(p)) edges.push([i, index.get(p)]) })
  }
  const neighbours = nodes.map(() => new Set())
  edges.forEach(([a, b]) => { neighbours[a].add(b); neighbours[b].add(a) })
  nodes.forEach((n, i) => {
    n.degree = neighbours[i].size
    if (n.type === 'skill') n.detail = `Skill, used in ${[...neighbours[i]].map((j) => nodes[j].name).join(', ')}`
    else if (n.type === 'work') n.detail = `${n.kind}, ${[...neighbours[i]].filter((j) => j !== 0).length} skills`
    else n.detail = 'Data analyst and AI engineer'
  })
  return { nodes, edges, neighbours, index }
}
