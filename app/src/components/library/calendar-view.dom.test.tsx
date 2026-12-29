import assert from "node:assert/strict"
import { it } from "node:test"
import React, { act } from "react"
import { createRoot } from "react-dom/client"
import { JSDOM } from "jsdom"
import { ArtifactIndexLoader } from "@/components/artifact-index-loader"

const base = { project: "demo", modifiedAt: "2020-01-01T00:00:00.000Z" }
const artifacts = [
  { ...base, slug: "bench-a", title: "Bench — Accuracy", artifactType: "review", createdAt: "2026-07-30T09:00:00" },
  { ...base, slug: "bench-b", title: "Bench — Summary", artifactType: "report", createdAt: "2026-07-30T08:00:00", publishedAt: "2026-07-30T10:00:00" },
  { ...base, slug: "2026-07-27-setup-notes", title: "2026-07-27-setup-notes", createdAt: "2026-07-27" },
  { ...base, slug: "undated", title: "Undated thing" },
]

it("adds a calendar beside the default list and filters by day and week", async (t) => {
  const dom = new JSDOM("<!DOCTYPE html><html><body><div id='root'></div></body></html>", { url: "http://localhost:9991/" })
  const globals = {
    self: dom.window, window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, Event: dom.window.Event,
    IS_REACT_ACT_ENVIRONMENT: true,
  }
  const previous = new Map(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  t.after(() => {
    dom.window.close()
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  })
  t.mock.method(globalThis, "fetch", async () => Response.json({ projects: [], recent: [], artifacts }))

  const container = document.getElementById("root")!
  const root = createRoot(container)
  const param = (name: string) => new URLSearchParams(window.location.search).get(name)
  const all = (selector: string) => [...container.querySelectorAll<HTMLElement>(selector)]
  const one = (selector: string) => { const el = container.querySelector<HTMLElement>(selector); assert.ok(el, selector); return el }
  const button = (label: string) => { const el = all("button").find((b) => b.textContent === label); assert.ok(el, label); return el }
  const click = (el: HTMLElement) => act(async () => el.click())
  const sections = () => all("[data-section]").map((s) => s.dataset.section)
  try {
    await act(async () => { root.render(<ArtifactIndexLoader />) })

    // The list stays the default, with its grouping controls.
    assert.equal(window.location.search, "")
    assert.equal(button("List").getAttribute("aria-pressed"), "true")
    assert.equal(all("[data-library-row]").length, 4)
    assert.ok(button("Week"))
    assert.equal(all(".cal").length, 0)

    await click(button("Calendar"))
    assert.equal(param("view"), "calendar")
    assert.equal(all("[data-library-row]").length, 0)
    assert.match(container.textContent!, /1 artifact without a recorded date/)

    // An empty period offers the latest dated day.
    await click(button("30 July 2026"))
    assert.equal(param("date"), "2026-07-30")
    assert.deepEqual(sections(), ["created", "published"])
    assert.equal(one('[data-day="2026-07-30"]').getAttribute("aria-pressed"), "true")
    assert.equal(one('[data-day="2026-07-30"] .cal-dots').dataset.level, "4")
    assert.equal(one('[data-day="2026-07-27"] .cal-dots').dataset.level, "2")
    assert.equal(one('[data-day="2026-07-28"] .cal-dots').dataset.level, "0")

    // Bundles start closed and open in place.
    const bundle = one('[data-section="created"] [data-calendar-bundle]')
    const list = document.getElementById(bundle.getAttribute("aria-controls")!)!
    assert.match(bundle.textContent!, /Bench.*Summary and 1 more/)
    assert.equal(list.hidden, true)
    await click(bundle)
    assert.equal(list.hidden, false)
    assert.deepEqual([...list.querySelectorAll(".t")].map((el) => el.textContent), ["Bench — Accuracy", "Bench — Summary"])

    await click(one('[data-day="2026-07-27"]'))
    assert.deepEqual(sections(), ["created"])
    assert.equal(one("[data-calendar-row] .t").textContent, "Setup notes")
    assert.match(one("[data-calendar-row]").getAttribute("href")!, /^\/demo\/2026-07-27-setup-notes\/?\?view=calendar&date=2026-07-27$/)

    await click(one('[data-week="2026-W31"]'))
    assert.equal(param("date"), "2026-W31")
    assert.deepEqual(sections(), ["created", "published"])
    const toggle = one('[data-section="created"] button')
    await click(toggle)
    assert.equal(toggle.getAttribute("aria-expanded"), "false")
    assert.equal(document.getElementById(toggle.getAttribute("aria-controls")!)!.hidden, true)

    // Clicking the selection again returns to its month.
    await click(one('[data-week="2026-W31"]'))
    assert.equal(param("date"), "2026-07")

    await click(button("List"))
    assert.equal(window.location.search, "")
    assert.equal(all("[data-library-row]").length, 4)
  } finally {
    await act(async () => root.unmount())
  }
})
