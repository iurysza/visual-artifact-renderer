import { describe, it, before, after } from "node:test"
import { strict as assert } from "node:assert"
import { JSDOM } from "jsdom"
import { createRoot, type Root } from "react-dom/client"
import { act, type ReactNode } from "react"

import type { ArtifactRenderContext, RenderNodes } from "@/components/artifact-types"
import type { ArtifactNode, VisualArtifactSpec } from "@/lib/contract/artifact-schema"

let container: HTMLDivElement
let root: Root

// Minimal stand-in for the renderer: real registry + plan provider, no annotation/AI providers.
async function render(spec: Pick<VisualArtifactSpec, "title" | "nodes">) {
  const { componentRegistry } = await import("@/components/component-registry")
  const { DecisionAnswersProvider } = await import("@/components/plan/decision-answers")
  const renderNodes: RenderNodes = (nodes, context, prefix = "nodes") =>
    nodes?.map((node, index) => {
      const nodePath = `${prefix}.${index}`
      const Component = componentRegistry[node.type] as (args: unknown) => ReactNode
      const children = "children" in node && node.children ? renderNodes(node.children, context, `${nodePath}.children`) : undefined
      return <div key={nodePath} data-node-path={nodePath}>{Component({ node, context, children, renderNodes, nodePath })}</div>
    })
  const context: ArtifactRenderContext = { project: "p", slug: "t", data: undefined }
  await act(async () => {
    root.render(<DecisionAnswersProvider spec={spec}>{renderNodes(spec.nodes, context)}</DecisionAnswersProvider>)
  })
}

/** Mermaid renders asynchronously, after its chunks load. */
async function waitForDrawing(selector: string): Promise<Element> {
  for (let i = 0; i < 200; i++) {
    const svg = container.querySelector(`${selector} .mm-canvas svg`)
    if (svg) return svg
    await act(async () => new Promise((resolve) => setTimeout(resolve, 25)))
  }
  throw new Error(`No drawing in ${selector}: ${container.querySelector("[role=alert]")?.textContent ?? "still rendering"}`)
}

const decision = (id: string): ArtifactNode =>
  ({
    type: "decision",
    props: { id, question: `Pick ${id}?`, options: [{ id: "a", label: "Option A", suggested: true }, { id: "b", label: "Option B" }] },
  }) as ArtifactNode
const claim = (text: string, children: ArtifactNode[] = []): ArtifactNode => ({ type: "claim", props: { text }, children }) as ArtifactNode

describe("plan adapters (DOM)", () => {
  before(() => {
    const dom = new JSDOM(`<!DOCTYPE html><html><body></body></html>`, { url: "http://localhost:9412/p/t/" })
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    global.window = dom.window as unknown as Window & typeof globalThis
    global.document = dom.window.document
    Object.defineProperty(global, "navigator", { value: dom.window.navigator, configurable: true, writable: true })
    for (const key of ["HTMLElement", "Node", "MutationObserver", "getComputedStyle", "KeyboardEvent", "Event", "SVGElement", "CSS"] as const) {
      ;(globalThis as Record<string, unknown>)[key] = (dom.window as unknown as Record<string, unknown>)[key]
    }
    if (!("CSS" in globalThis) || !globalThis.CSS) (globalThis as Record<string, unknown>).CSS = { escape: (s: string) => s }
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
    // jsdom has no layout. Mermaid draws real SVG here, so give the code that measures it a box.
    Object.assign(dom.window.SVGElement.prototype, { getBBox: () => ({ x: 0, y: 0, width: 100, height: 60 }) })
    Object.assign(globalThis, { ResizeObserver: class { observe() {} unobserve() {} disconnect() {} } })
    globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0) as unknown as number
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  after(() => act(() => root.unmount()))

  it("open: needs expands exactly claims 1, 2 and 2.1 (D10)", async () => {
    await render({
      title: "Needs",
      nodes: [
        {
          type: "claim-tree",
          props: { open: "needs", contents: false },
          children: [claim("One", [decision("first"), claim("One one")]), claim("Two", [claim("Two one", [decision("second")])]), claim("Three")],
        } as ArtifactNode,
      ],
    })
    const expanded = [...container.querySelectorAll("section[data-claim]")]
      .filter((section) => section.querySelector(":scope > div > button[aria-expanded]")?.getAttribute("aria-expanded") === "true")
      .map((section) => section.getAttribute("data-claim"))
    assert.deepEqual(expanded, ["1", "2", "2.1"])
    assert.equal(container.querySelector("#claim-1-1-body")?.hasAttribute("hidden"), true)
  })

  it("toggles a claim, and [ / ] collapse and expand all", async () => {
    const toggle = container.querySelector<HTMLButtonElement>("#claim-3-toggle")!
    await act(async () => toggle.click())
    assert.equal(toggle.getAttribute("aria-expanded"), "true")
    const press = (key: string) => toggle.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true }))
    await act(async () => press("["))
    assert.equal(container.querySelectorAll('button[aria-expanded="true"][id$="-toggle"]').length, 0)
    await act(async () => press("]"))
    assert.equal(container.querySelectorAll('button[aria-expanded="true"][id$="-toggle"]').length, 5)
  })

  it("numbers decisions and records reader changes", async () => {
    const cards = container.querySelectorAll("fieldset[data-decision]")
    assert.equal(cards.length, 2)
    assert.match(cards[1].textContent ?? "", /Decision 2 of 2/)
    assert.equal(cards[1].getAttribute("data-source"), "suggested")
    const optionB = cards[1].querySelector<HTMLInputElement>('input[value="b"]')!
    await act(async () => optionB.click())
    assert.equal(container.querySelectorAll("fieldset[data-decision]")[1].getAttribute("data-source"), "reader")
    assert.ok(container.querySelector("[data-plan-copy]"), "one copy button at the end of the tree")
  })

  it("state machine selects states and steps traces", async () => {
    await render({
      title: "Machine",
      nodes: [
        {
          type: "state-machine",
          props: {
            initial: "idle",
            states: [{ id: "idle", screen: "s-idle" }, { id: "busy", screen: "s-busy" }, { id: "done", final: true }],
            events: ["idle -start-> busy", "busy -finish-> done"],
            traces: [{ name: "happy", events: ["start", "finish"] }],
          },
          children: [
            { type: "prose", props: { content: "idle screen" }, metadata: { id: "s-idle" } },
            { type: "prose", props: { content: "busy screen" }, metadata: { id: "s-busy" } },
          ],
        } as ArtifactNode,
      ],
    })
    const drawing = await waitForDrawing("[data-state-machine]")
    assert.deepEqual([...drawing.querySelectorAll<SVGGElement>("g.node[data-state]")].map((el) => [el.dataset.state, el.textContent]), [["idle", "idle"], ["busy", "busy"], ["done", "done"]])
    assert.deepEqual([...drawing.querySelectorAll<SVGPathElement>("path[data-sm-event]")].map((el) => el.dataset.smEvent), ["start", "finish"])
    const screens = container.querySelectorAll<HTMLElement>("[data-screen]")
    assert.deepEqual([...screens].map((s) => s.hidden), [false, true])
    const busy = drawing.querySelector<SVGGElement>('g.node[data-state="busy"]')!
    await act(async () => busy.dispatchEvent(new window.MouseEvent("click", { bubbles: true })))
    assert.equal(container.querySelector('button[data-state="busy"]')?.getAttribute("aria-pressed"), "true", "click selects busy")
    assert.equal(container.querySelector(".sm-selected")?.textContent, "busy", "drawing keeps its labels and marks busy")
    assert.deepEqual([...container.querySelectorAll<HTMLElement>("[data-screen]")].map((s) => s.hidden), [true, false])
    const trace = container.querySelector<HTMLButtonElement>('button[aria-label="Step trace happy"]')!
    await act(async () => trace.click())
    await act(async () => trace.click())
    assert.equal(container.querySelector('button[data-state="busy"]')?.getAttribute("aria-pressed"), "true", "trace step 2 is busy")
  })

  it("map draws HTML labels and tags nodes, edges and edge labels", async () => {
    const props = { caption: "Cycle", nodes: [{ id: "a", label: "A <T>" }, { id: "b", label: "B" }, { id: "c", label: "C" }], edges: ["a -> b", "b -> c : go", "c -> a : back"] }
    await render({ title: "Map", nodes: [{ type: "map", props } as unknown as ArtifactNode] })
    const drawing = await waitForDrawing("[data-map]")
    assert.deepEqual([...drawing.querySelectorAll(".mm-t")].map((el) => el.textContent), ["A <T>", "B", "C"])
    assert.deepEqual([...drawing.querySelectorAll<SVGGElement>("[data-mm-node]")].map((el) => el.dataset.mmNode), ["n0", "n1", "n2"])
    const edges = [...drawing.querySelectorAll<SVGGElement>(".edgePaths > [data-mm-edge]")]
    assert.deepEqual(edges.map((el) => el.querySelectorAll(".marker").length), [1, 1, 1], "the reversed edge keeps one arrowhead")
  })

  it("sequence renders bare without the discontinued DIAGRAM frame", async () => {
    const props = {
      title: "Flow",
      caption: "Flow from A to B",
      participants: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      steps: [{ kind: "message", from: "a", to: "b", text: "hi" }],
    }
    await render({ title: "t", nodes: [{ type: "sequence", props } as unknown as ArtifactNode] })
    const drawing = await waitForDrawing("[data-sequence-diagram]")
    assert.equal(drawing.querySelector(".messageText")?.textContent, "hi")
    assert.equal(drawing.querySelector<SVGElement>(".messageLine0")?.dataset.step, "0")
    const bare = container.querySelector("[data-sequence-diagram]")!
    assert.ok(!bare.className.includes("border") && !bare.className.includes("rounded"), "editorial node has no frame")
    assert.ok(!/diagram/i.test(bare.firstElementChild?.textContent ?? ""), "no DIAGRAM header chip")
  })
})
