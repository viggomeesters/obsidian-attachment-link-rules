#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

const PLUGIN_ID = "attachment-link-rules";
const TEST_VAULT_NAME = "obsidian-test-vault";
const PLUGIN_FOLDER = `${TEST_VAULT_NAME}/.obsidian/plugins/${PLUGIN_ID}`;
const ARTIFACTS = ["main.js", "manifest.json", "styles.css"];
const args = parseArgs(process.argv.slice(2));
if (!args.target) {
  console.error(
    `No target given. Pass the plugin folder of your test vault:\n  npm run sync:test-vault -- --target /path/to/${PLUGIN_FOLDER}`,
  );
  process.exit(1);
}
const target = path.resolve(String(args.target));
const dryRun = Boolean(args["dry-run"]);

await assertSafeTarget(target);
const build = spawnSync("npm", ["run", "build"], { stdio: "inherit", shell: process.platform === "win32" });
if (build.status !== 0) throw new Error(`npm run build failed with exit code ${build.status ?? "unknown"}`);
await fs.mkdir(target, { recursive: true });
const copied = [];
for (const artifact of ARTIFACTS) {
  const source = path.resolve(artifact);
  const destination = path.join(target, artifact);
  const stat = await fs.stat(source);
  if (!dryRun) await fs.copyFile(source, destination);
  copied.push({ artifact, destination, bytes: stat.size });
}
console.log(JSON.stringify({ ok: true, dryRun, pluginId: PLUGIN_ID, target, copied }, null, 2));

function parseArgs(values) {
  const parsed = {};
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (value === "--dry-run") parsed["dry-run"] = true;
    else if (value === "--target") parsed.target = values[++index];
    else throw new Error(`Unknown argument: ${value}`);
  }
  return parsed;
}

async function assertSafeTarget(targetPath) {
  const normalized = targetPath.replaceAll("\\", "/").toLowerCase();
  if (!normalized.endsWith(`/${PLUGIN_FOLDER}`)) {
    throw new Error(`Refusing unsafe target. Expected a path ending in ${PLUGIN_FOLDER}, got: ${targetPath}`);
  }
  const vaultRoot = path.resolve(targetPath, "../../..");
  if (path.basename(vaultRoot).toLowerCase() !== TEST_VAULT_NAME) {
    throw new Error(`Refusing unsafe target. Expected a path ending in ${PLUGIN_FOLDER}, got: ${targetPath}`);
  }
  await assertNotInsideAnotherVault(vaultRoot, targetPath);
  if (!(await fs.stat(vaultRoot).catch(() => null))?.isDirectory()) throw new Error(`Test vault not found: ${vaultRoot}`);
}

async function assertNotInsideAnotherVault(vaultRoot, targetPath) {
  let dir = path.dirname(vaultRoot);
  for (;;) {
    const config = await fs.stat(path.join(dir, ".obsidian")).catch(() => null);
    if (config?.isDirectory()) {
      throw new Error(`Refusing a target inside another vault (${dir}): ${targetPath}`);
    }
    const parent = path.dirname(dir);
    if (parent === dir) return;
    dir = parent;
  }
}
