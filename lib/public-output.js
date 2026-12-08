import { lstat, realpath, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const workspace = fileURLToPath(new URL("../", import.meta.url));
const assetExtensions = new Set([".css", ".js", ".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg", ".ico", ".mp4", ".webm", ".vtt", ".glb", ".gltf", ".bin", ".woff", ".woff2"]);

export function assertPublicFile(file, { directory = false } = {}) {
  if (/(^|\/)(?:resume[^/]*|private|internal|docs)(?:\/|$)|\.(?:pdf|md|docx?|txt|zip)$/i.test(file))
    throw new Error("Private/resume document is not a portfolio asset: " + file);
  if (!directory && file.startsWith("assets/") && !assetExtensions.has(path.extname(file).toLowerCase()))
    throw new Error("Review this asset type before publication: " + file);
}

async function checkAssets(dir, prefix = "assets/") {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = prefix + entry.name;
    assertPublicFile(file, { directory: entry.isDirectory() });
    if (entry.isSymbolicLink()) throw new Error("Public assets must not be symbolic links: " + file);
    if (entry.isDirectory()) await checkAssets(path.join(dir, entry.name), file + "/");
  }
}

export async function preparePublicOutput(name) {
  // Fixed generated children only. Never accept arbitrary paths or follow redirected folders.
  if (!["dist", "dist-offline"].includes(name)) throw new Error("Unsafe output directory");
  await checkAssets(path.join(workspace, "src/assets"));
  const output = path.join(workspace, name);
  const stat = await lstat(output).catch(error => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (!stat) return;
  if (!stat.isDirectory() || stat.isSymbolicLink() ||
      await realpath(output) !== path.join(await realpath(workspace), name))
    throw new Error("Refusing to clean redirected/non-directory output");
  // Rebuild all generated files so removed public routes/assets cannot survive into release.
  await rm(output, { recursive: true });
}
