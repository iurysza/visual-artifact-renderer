// Mermaid 13 draws labels as SVG text unless the HTML labels plugin is registered. Our map nodes
// are HTML, so every render goes through this loader. The SVG string then holds inert
// placeholders: call `useMountedLabels` where the string is inserted to swap in the HTML.
import { useLayoutEffect, type RefObject } from "react"

type Loaded = {
  mermaid: typeof import("mermaid").default
  mountHtmlLabels: typeof import("@mermaid-js/plugin-html-labels").mountHtmlLabels
}

let loading: Promise<Loaded> | undefined
let loaded: Loaded | undefined

async function load(): Promise<Loaded> {
  const [{ default: mermaid }, { htmlLabels, mountHtmlLabels }] = await Promise.all([
    import("mermaid"),
    import("@mermaid-js/plugin-html-labels"),
  ])
  await mermaid.registerPlugins([htmlLabels])
  loaded = { mermaid, mountHtmlLabels }
  return loaded
}

export async function loadMermaid(): Promise<Loaded["mermaid"]> {
  loading ??= load().catch((error) => {
    loading = undefined // a failed chunk load can be retried by the next render
    throw error
  })
  return (await loading).mermaid
}

/** Swap label placeholders for sanitized HTML. Child layout effects run before the parent's decoration. */
export function useMountedLabels(ref: RefObject<HTMLElement | null>, svg: string) {
  useLayoutEffect(() => {
    if (svg && ref.current) loaded?.mountHtmlLabels(ref.current)
  }, [ref, svg])
}
