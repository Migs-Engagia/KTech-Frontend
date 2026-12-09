import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, copyFile, writeFile, symlink, rm, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const repo = fileURLToPath(new URL("../", import.meta.url));

async function fixture(run) {
  const dir = await mkdtemp(join(tmpdir(), "bug314-build-"));
  try {
    await mkdir(join(dir, "config"));
    await copyFile(join(repo, "vite.config.js"), join(dir, "vite.config.js"));
    await copyFile(join(repo, "config/buildEnvironment.js"), join(dir, "config/buildEnvironment.js"));
    await symlink(resolve(repo, "node_modules"), join(dir, "node_modules"), "dir");
    await writeFile(join(dir, "package.json"), '{"type":"module"}');
    await writeFile(join(dir, "index.html"), '<script type="module" src="/main.js"></script>');
    await writeFile(join(dir, "main.js"), 'document.body.textContent = import.meta.env.VITE_API_URL;');
    const env = { ...process.env };
    for (const k of Object.keys(env)) if (k.startsWith("VITE_")) delete env[k];
    const build = (overrides = {}, args = []) => spawnSync(process.execPath,
      [join(repo, "node_modules/vite/bin/vite.js"), "build", ...args],
      { cwd: dir, env: { ...env, ...overrides }, encoding: "utf8" });
    await run(dir, build);
  } finally { await rm(dir, { recursive: true, force: true }); }
}

for (const [name, url, client] of [
  ["missing URL", "", "test"], ["malformed URL", "bad", "test"],
  ["HTTP", "http://api.example.com/api", "test"],
  ["localhost", "https://localhost/api", "test"],
  ["IPv4 loopback", "https://127.0.0.1/api", "test"],
  ["IPv6 loopback", "https://[::1]/api", "test"],
  ["missing client ID", "https://api.example.com/api", ""],
]) {
  test(`actual Vite build rejects ${name}`, () => fixture(async (_dir, build) => {
    const result = build({ VITE_API_URL: url, VITE_GOOGLE_CLIENT_ID: client });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Production/);
  }));
}
test("production file overrides local file; shell overrides both and reaches bundle", () => fixture(async (dir, build) => {
  await writeFile(join(dir, ".env.local"), "VITE_API_URL=http://localhost:81/api\nVITE_GOOGLE_CLIENT_ID=test\n");
  assert.notEqual(build().status, 0);
  await writeFile(join(dir, ".env.production.local"), "VITE_API_URL=https://production.example.com/api\n");
  assert.equal(build().status, 0);
  assert.notEqual(build({ VITE_API_URL: "http://localhost:81/api" }).status, 0);
  const result = build({ VITE_API_URL: "https://override.example.com/api" });
  assert.equal(result.status, 0, result.stderr);
  const assets = join(dir, "dist/assets");
  const code = (await Promise.all((await readdir(assets)).filter(x => x.endsWith(".js")).map(x => readFile(join(assets, x), "utf8")))).join("\n");
  assert.ok(code.includes("https://override.example.com/api"));
  assert.ok(!code.includes("localhost:81"));
}));
test("explicit local build uses local API even with a production shell override", () => fixture(async (dir, build) => {
  const result = build({ VITE_API_URL: "https://production.example.com/api", VITE_GOOGLE_CLIENT_ID: "test" }, ["--mode", "local-development"]);
  assert.equal(result.status, 0, result.stderr);
  const assets = join(dir, "dist/assets");
  const code = (await Promise.all((await readdir(assets)).filter(x => x.endsWith(".js")).map(x => readFile(join(assets, x), "utf8")))).join("\n");
  assert.ok(code.includes("http://localhost:81/api"));
  assert.ok(!code.includes("https://production.example.com/api"));
}));
