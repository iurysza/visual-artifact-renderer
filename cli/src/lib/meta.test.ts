import { describe, expect, test } from "bun:test"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { nextBundleMeta, writeArtifactWithMeta } from "./meta.ts"

const first = new Date("2026-07-01T10:00:00Z")
const later = new Date("2026-07-02T10:00:00Z")

describe("bundle meta", () => {
  test("a first write sets both dates", () => {
    expect(nextBundleMeta(undefined, "a", first)).toMatchObject({
      createdAt: first.toISOString(), updatedAt: first.toISOString(),
    })
  })

  test("only a content change moves updatedAt, and createdAt never moves", () => {
    const meta = nextBundleMeta(undefined, "a", first)
    expect(nextBundleMeta({ content: "a", meta }, "a", later)).toEqual(meta)
    expect(nextBundleMeta({ content: "a", meta }, "b", later)).toMatchObject({
      createdAt: first.toISOString(), updatedAt: later.toISOString(),
    })
  })

  test("a bundle that predates the sidecar never gets an invented creation date", () => {
    expect(nextBundleMeta({ content: "a" }, "b", later).createdAt).toBeUndefined()
    expect(nextBundleMeta({ content: "a" }, "a", later).updatedAt).toBeUndefined()
  })

  test("survives a corrupt sidecar", async () => {
    const dir = await mkdtemp(join(tmpdir(), "va-meta-"))
    const [artifact, meta] = [join(dir, "artifact.json"), join(dir, "meta.json")]
    try {
      await writeArtifactWithMeta(artifact, meta, "a", first)
      expect(JSON.parse(await readFile(meta, "utf8")).createdAt).toBe(first.toISOString())
      await writeFile(meta, "{broken")
      await writeArtifactWithMeta(artifact, meta, "b", later)
      const next = JSON.parse(await readFile(meta, "utf8"))
      expect(next.createdAt).toBeUndefined()
      expect(next.updatedAt).toBe(later.toISOString())
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
