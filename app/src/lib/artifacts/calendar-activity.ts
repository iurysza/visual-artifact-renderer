import type { ArtifactType } from "@/lib/contract/artifact-schema"
import type { RecentArtifact } from "./artifact-index"
import { inScope, parseMetadataDate, type CalendarScope } from "./calendar-scope"
import { projectRepo, type LibraryRow } from "./library"

/** Sections in display order. */
export const ACTIVITY_KINDS = ["created", "modified", "published"] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

export interface ActivityEntry {
  key: string
  artifact: RecentArtifact
  kind: ActivityKind
  at: number
  day: string
  hasTime: boolean
}

/** Dated events for one artifact. The first write is not also a modification. */
export function artifactActivity(artifact: RecentArtifact): ActivityEntry[] {
  const created = parseMetadataDate(artifact.createdAt)
  const updated = parseMetadataDate(artifact.updatedAt)
  const dates = {
    created,
    modified: updated && updated.at !== created?.at ? updated : null,
    published: parseMetadataDate(artifact.publishedAt),
  }
  return ACTIVITY_KINDS.flatMap((kind) => {
    const date = dates[kind]
    return date ? [{ key: `${artifact.project}/${artifact.slug}`, artifact, kind, ...date }] : []
  })
}

/** Artifacts behind library rows: earlier versions are real activity, copies are not. */
export function rowArtifacts(rows: LibraryRow[]): RecentArtifact[] {
  return rows.flatMap((row) => [row.artifact, ...row.folded.filter((f) => f.kind === "version").map((f) => f.artifact)])
}

export interface CalendarActivity {
  /** Newest first. */
  entries: ActivityEntry[]
  /** Distinct artifacts per day, so creating and publishing one counts once. */
  counts: ReadonlyMap<string, number>
  /** Busiest day's count, per `yyyy-MM`. */
  peaks: ReadonlyMap<string, number>
  undated: number
}

export function buildCalendarActivity(artifacts: RecentArtifact[]): CalendarActivity {
  const entries: ActivityEntry[] = []
  const days = new Map<string, Set<string>>()
  let undated = 0
  for (const artifact of artifacts) {
    const own = artifactActivity(artifact)
    if (own.length === 0) undated += 1
    for (const entry of own) {
      entries.push(entry)
      const day = days.get(entry.day) ?? new Set<string>()
      day.add(entry.key)
      days.set(entry.day, day)
    }
  }
  const counts = new Map([...days].map(([day, keys]) => [day, keys.size]))
  const peaks = new Map<string, number>()
  for (const [day, count] of counts) peaks.set(day.slice(0, 7), Math.max(peaks.get(day.slice(0, 7)) ?? 0, count))
  return { entries: entries.sort((a, b) => b.at - a.at || a.key.localeCompare(b.key)), counts, peaks, undated }
}

export const MAX_DOTS = 4

/** 0 for a quiet day, else 1 to 4 relative to the month's busiest day. */
export function dotLevel(count: number, peak: number): number {
  if (count <= 0 || peak <= 0) return 0
  return Math.min(MAX_DOTS, Math.max(1, Math.ceil((count / peak) * MAX_DOTS)))
}

const UUID = "[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}"
const DATE_PREFIX = /^\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z?)?(?:\s*(?:--|[-–—·:|_])\s*|\s+)(?=\S)/i
const UUID_PREFIX = new RegExp(`^[[(]?${UUID}[\\])]?[\\s\\-–—·:|_]+(?=\\S)`, "i")
const UUID_SUFFIX = new RegExp(`(?<=\\S)[\\s\\-–—·:|_]+(?:evt-|evd-)?[[(]?${UUID}[\\])]?$`, "i")

/** Display title without date and UUID decorations. Files and slugs keep their names. */
export function cleanTitle(artifact: Pick<RecentArtifact, "title" | "slug">): string {
  const original = (artifact.title || artifact.slug).trim()
  const title = original.replace(UUID_PREFIX, "").replace(DATE_PREFIX, "").replace(UUID_PREFIX, "").replace(UUID_SUFFIX, "").trim()
  if (/\s/.test(title) || !title.includes("-") || /^[\d-]+$/.test(title)) return title
  const words = title.replace(/-+/g, " ")
  return words[0].toUpperCase() + words.slice(1)
}

/** A review checkout appends its commit to the project name. */
function cleanProject(project: string): string {
  return project.replace(/-(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}$/, "")
}

/** Where a row came from: repo, then project. */
export function breadcrumb(project: string): string[] {
  const repo = projectRepo(project)
  const name = cleanProject(project)
  return repo && repo !== name ? [repo, name] : [name]
}

/** Which output speaks for a bundle: conclusions before the material behind them. */
const ROLE_PRIORITY: Record<ArtifactType, number> = {
  report: 0, review: 1, plan: 2, explainer: 3, comparison: 4, dashboard: 5, diagram: 6, idea: 7,
}
const rolePriority = (type?: ArtifactType) => (type ? ROLE_PRIORITY[type] : 8)

export interface ActivityBundle {
  key: string
  title: string
  project: string
  /** Newest first. */
  entries: ActivityEntry[]
  /** Highest-priority role, newest on a tie. */
  lead: ActivityEntry
}

/** `Agent Benchmark — Usability Review` belongs to the "Agent Benchmark" run. */
function runName(artifact: RecentArtifact): string | undefined {
  return /^(\S.{1,58}?)(?:\s+[—–|]|:)\s+\S/.exec(cleanTitle(artifact))?.[1]
}

/**
 * Group entries of one section. Titles sharing a run name within a project form
 * a run; everything else in the project forms one project bundle.
 */
export function bundleEntries(entries: ActivityEntry[]): ActivityBundle[] {
  const runKey = (entry: ActivityEntry) => {
    const run = runName(entry.artifact)
    return run ? `${entry.artifact.project}/${run.toLocaleLowerCase()}` : undefined
  }
  const runSizes = new Map<string, number>()
  for (const entry of entries) {
    const key = runKey(entry)
    if (key) runSizes.set(key, (runSizes.get(key) ?? 0) + 1)
  }
  const groups = new Map<string, { title: string; entries: ActivityEntry[] }>()
  for (const entry of entries) {
    const run = runKey(entry)
    const isRun = run !== undefined && runSizes.get(run)! > 1
    const key = isRun ? run : entry.artifact.project
    const group = groups.get(key) ?? { title: isRun ? runName(entry.artifact)! : cleanProject(entry.artifact.project), entries: [] }
    group.entries.push(entry)
    groups.set(key, group)
  }
  return [...groups].map(([key, group]) => {
    const sorted = [...group.entries].sort((a, b) => b.at - a.at)
    const lead = sorted.reduce((best, entry) =>
      rolePriority(entry.artifact.artifactType) < rolePriority(best.artifact.artifactType) ? entry : best)
    return { key, title: group.title, project: lead.artifact.project, entries: sorted, lead }
  }).sort((a, b) => b.entries[0].at - a.entries[0].at)
}

export interface ActivitySection {
  kind: ActivityKind
  count: number
  bundles: ActivityBundle[]
}

/** Sections for the selected period. Empty ones are left out. */
export function activitySections(entries: ActivityEntry[], scope: CalendarScope): ActivitySection[] {
  const visible = entries.filter((entry) => inScope(entry.day, scope))
  return ACTIVITY_KINDS.flatMap((kind) => {
    const own = visible.filter((entry) => entry.kind === kind)
    return own.length === 0 ? [] : [{ kind, count: own.length, bundles: bundleEntries(own) }]
  })
}
