import assert from "node:assert/strict"
import { describe, test } from "node:test"
import type { RecentArtifact } from "./artifact-index"
import { activitySections, artifactActivity, breadcrumb, buildCalendarActivity, bundleEntries, cleanTitle, dotLevel, rowArtifacts } from "./calendar-activity"
import { parseCalendarScope } from "./calendar-scope"
import { foldArtifacts } from "./library"

const MTIME = "2020-01-01T00:00:00.000Z"
function artifact(slug: string, extra: Partial<RecentArtifact> = {}): RecentArtifact {
  return { slug, title: slug, project: "demo", modifiedAt: MTIME, ...extra }
}
const entriesOf = (...artifacts: RecentArtifact[]) => buildCalendarActivity(artifacts).entries

describe("activity", () => {
  test("never uses the file timestamp", () => {
    const activity = buildCalendarActivity([artifact("a"), artifact("b", { createdAt: "not a date" })])
    assert.deepEqual([activity.entries.length, activity.counts.size, activity.undated], [0, 0, 2])
  })

  test("emits one entry per recorded date and drops an update equal to creation", () => {
    const at = "2026-07-01T10:00:00Z"
    assert.deepEqual(artifactActivity(artifact("a", { createdAt: at, updatedAt: at })).map((e) => e.kind), ["created"])
    assert.deepEqual(
      artifactActivity(artifact("a", { createdAt: at, updatedAt: "2026-07-02T10:00:00Z", publishedAt: "2026-07-03T10:00:00Z" })).map((e) => e.kind),
      ["created", "modified", "published"],
    )
  })

  test("counts an artifact once per day and keeps peaks per month", () => {
    const { counts, peaks } = buildCalendarActivity([
      artifact("a", { createdAt: "2026-07-01T09:00:00", publishedAt: "2026-07-01T10:00:00" }),
      artifact("b", { createdAt: "2026-07-01" }),
      artifact("c", { createdAt: "2026-08-01" }),
    ])
    assert.equal(counts.get("2026-07-01"), 2)
    assert.deepEqual([...peaks].sort(), [["2026-07", 2], ["2026-08", 1]])
  })

  test("keeps earlier versions but not copies", () => {
    const rows = foldArtifacts([
      artifact("x", { title: "X" }), artifact("x-v2", { title: "X" }),
      artifact("y", { title: "Y" }), artifact("demo-y", { title: "Y", project: "ui-v2-samples" }),
    ])
    assert.deepEqual(rowArtifacts(rows).map((a) => a.slug).sort(), ["x", "x-v2", "y"])
  })
})

test("dots scale from 1 to 4 against the busiest day", () => {
  assert.deepEqual([0, 1, 5, 6, 10, 11, 15, 16, 20].map((n) => dotLevel(n, 20)), [0, 1, 1, 2, 2, 3, 3, 4, 4])
  assert.equal(dotLevel(1, 1), 4)
  assert.equal(dotLevel(1, 500), 1)
  assert.equal(dotLevel(3, 0), 0)
})

describe("display", () => {
  const id = "3f2b8c1e-9d4a-4e7b-8a61-0c5d2e7f9b13"
  const clean = (title: string, slug = "slug") => cleanTitle({ title, slug })

  test("strips date prefixes and UUIDs", () => {
    assert.equal(clean("2026-07-14 Repo audit"), "Repo audit")
    assert.equal(clean("2026-07-14--repo-audit"), "Repo audit")
    assert.equal(clean(`Repo audit ${id}`), "Repo audit")
    assert.equal(clean(`${id} — Repo audit`), "Repo audit")
    assert.equal(clean(`2026-07-14-repo-audit--evt-${id}`), "Repo audit")
    assert.equal(clean("", "2026-07-14-repo-audit"), "Repo audit")
  })

  test("keeps meaningful dates and never empties a title", () => {
    assert.equal(clean("Pi Workweek: July 6–14, 2026"), "Pi Workweek: July 6–14, 2026")
    assert.equal(clean("2026-07-14"), "2026-07-14")
    assert.equal(clean(id), id.replace(/-/g, " "))
    assert.equal(clean("pi-ext: how it connects"), "pi-ext: how it connects")
  })

  test("breadcrumbs show repo and project without checkout hashes", () => {
    assert.deepEqual(breadcrumb("var"), ["visual-artifact-renderer", "var"])
    assert.deepEqual(breadcrumb("review-pr-6-90c898f"), ["herdr-tab-smart-rename", "review-pr-6"])
    assert.deepEqual(breadcrumb("dotfiles"), ["dotfiles"])
    assert.deepEqual(breadcrumb("app-defaced"), ["app-defaced"])
  })
})

describe("bundles", () => {
  test("groups a run by shared title prefix and the rest by project", () => {
    const bundles = bundleEntries(entriesOf(
      artifact("u", { title: "Agent Benchmark — Usability", createdAt: "2026-07-06T10:00:00" }),
      artifact("a", { title: "Agent Benchmark — Accuracy", createdAt: "2026-07-06T11:00:00" }),
      artifact("l", { title: "Flue landscape", createdAt: "2026-07-06T12:00:00" }),
      artifact("s", { title: "Setup: one of one", createdAt: "2026-07-06T09:00:00" }),
      artifact("o", { title: "Agent Benchmark — Other", project: "other", createdAt: "2026-07-06T08:00:00" }),
    ))
    assert.deepEqual(bundles.map((b) => [b.title, b.entries.map((e) => e.artifact.slug)]), [
      ["demo", ["l", "s"]],
      ["Agent Benchmark", ["a", "u"]],
      ["other", ["o"]],
    ])
  })

  test("the highest-priority role leads, newest on a tie", () => {
    const [bundle] = bundleEntries(entriesOf(
      artifact("d", { artifactType: "diagram", createdAt: "2026-07-06T12:00:00" }),
      artifact("old", { artifactType: "report", createdAt: "2026-07-06T08:00:00" }),
      artifact("new", { artifactType: "report", createdAt: "2026-07-06T09:00:00" }),
    ))
    assert.equal(bundle.lead.artifact.slug, "new")
    assert.deepEqual(bundle.entries.map((e) => e.artifact.slug), ["d", "new", "old"])
  })
})

test("sections follow the selected period and leave out empty ones", () => {
  const entries = entriesOf(
    artifact("a", { createdAt: "2026-07-27" }),
    artifact("b", { createdAt: "2026-07-30T08:00:00", publishedAt: "2026-07-30T09:00:00" }),
  )
  const kinds = (key: string) => activitySections(entries, parseCalendarScope(key)!).map((s) => [s.kind, s.count])
  assert.deepEqual(kinds("2026-07-27"), [["created", 1]])
  assert.deepEqual(kinds("2026-W31"), [["created", 2], ["published", 1]])
  assert.deepEqual(kinds("2026-08"), [])
})
