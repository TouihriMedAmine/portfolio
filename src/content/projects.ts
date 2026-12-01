export type Metric = { value: string; label: string }
export type Stage = { label: string; note: string }
export type Contribution = { title: string; body: string }

export type Project = {
  slug: string
  index: string
  title: string
  tagline: string
  category: string
  year: string
  role: string
  tone: string
  order: number
  featured: boolean
  summary: string
  metrics: Metric[]
  problem: string
  approach: string[]
  architecture: { caption: string; stages: Stage[] }
  contributions: Contribution[]
  features: string[]
  results: { rows: [string, string][]; caveat?: string }
  challenges: Contribution[]
  future: string[]
  stack: string[]
  links: { repo: string; demo?: string; live?: string }
}
