import { createHash } from "node:crypto"
import { readFile, writeFile } from "node:fs/promises"

/**
 * CLI-written sidecar with facts about the write. File timestamps change on
 * copy, sync and restore; these do not. A missing date means "unknown".
 */
export interface BundleMeta {
  /** First write. Absent when the bundle predates the sidecar. */
  createdAt?: string
  /** Last write that changed the content. */
  updatedAt?: string
  contentHash: string
}

export function contentHash(content: string): string {
  return `sha256:${createHash("sha256").update(content).digest("hex")}`
}

/** Pure transition from the bundle on disk to the sidecar for the next write. */
export function nextBundleMeta(
  previous: { content: string; meta?: Partial<BundleMeta> } | undefined,
  content: string,
  now: Date,
): BundleMeta {
  const hash = contentHash(content)
  const stamp = now.toISOString()
  if (!previous) return { createdAt: stamp, updatedAt: stamp, contentHash: hash }
  const unchanged = contentHash(previous.content) === hash
  return {
    createdAt: previous.meta?.createdAt,
    updatedAt: unchanged ? previous.meta?.updatedAt : stamp,
    contentHash: hash,
  }
}

async function readOptional(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, "utf8")
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined
    throw error
  }
}

function parseMeta(raw: string | undefined): Partial<BundleMeta> | undefined {
  if (raw === undefined) return undefined
  try {
    const value = JSON.parse(raw) as Record<string, unknown> | null
    const text = (field: unknown) => (typeof field === "string" && field.length > 0 ? field : undefined)
    return { createdAt: text(value?.createdAt), updatedAt: text(value?.updatedAt) }
  } catch {
    return undefined
  }
}

/** Write artifact.json and its meta.json sidecar. */
export async function writeArtifactWithMeta(
  artifactPath: string,
  metaPath: string,
  content: string,
  now = new Date(),
): Promise<void> {
  const existing = await readOptional(artifactPath)
  const previous = existing === undefined
    ? undefined
    : { content: existing, meta: parseMeta(await readOptional(metaPath)) }
  await writeFile(artifactPath, content, "utf8")
  await writeFile(metaPath, `${JSON.stringify(nextBundleMeta(previous, content, now), null, 2)}\n`, "utf8")
}
