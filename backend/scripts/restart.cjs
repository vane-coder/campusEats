// Checks that orders survive a server restart. Run after `npm run build`:
//   node scripts/restart.cjs
// Uses a temporary SQLite file, or DATABASE_URL if set (that database must
// already be loaded, and the test orders stay in it).

const { spawn } = require("node:child_process");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

const PORT = process.env.PORT ?? "4099";
const BASE = `http://localhost:${PORT}/api`;
const tempDir = process.env.DATABASE_URL ? null : mkdtempSync(join(tmpdir(), "campuseats-"));
const DATABASE_URL = process.env.DATABASE_URL ?? `sqlite:${join(tempDir, "test.sqlite")}`;

let server;

async function start() {
  server = spawn(process.execPath, [join(__dirname, "..", "dist", "server.js")], {
    env: { ...process.env, PORT, DATABASE_URL },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let i = 0; i < 50; i++) {
    if (server.exitCode !== null) throw new Error("server exited during startup");
    try {
      if ((await fetch(`${BASE}/health`)).ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("server did not start");
}

async function stop() {
  if (!server || server.exitCode !== null) return;
  const exited = new Promise((r) => server.once("exit", r));
  server.kill();
  await exited;
}

async function getJson(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`GET ${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

// One order per vendor, all sent at once so they compete for order numbers.
async function orderFromEveryVendor() {
  const vendors = await getJson("/vendors");
  if (vendors.length === 0) throw new Error("no vendors: is the database seeded?");
  return Promise.all(
    vendors.map(async (v) => {
      const [item] = await getJson(`/vendors/${v.id}/menu`);
      if (!item) throw new Error(`${v.id} has an empty menu`);
      const res = await fetch(`${BASE}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendorId: v.id, items: [{ menuItemId: item.id, quantity: 1 }] }),
      });
      if (res.status !== 201) throw new Error(`order from ${v.id}: ${res.status} ${await res.text()}`);
      return (await res.json()).id;
    })
  );
}

(async () => {
  try {
    await start();
    const before = await orderFromEveryVendor();
    await stop();
    await start();
    const after = await orderFromEveryVendor();

    const placed = [...before, ...after];
    // Fails with a 404 if an order was lost.
    const stored = new Set((await Promise.all(placed.map((id) => getJson(`/orders/${id}`)))).map((o) => o.id));
    if (new Set(placed).size !== placed.length) throw new Error(`duplicate order ids: ${placed}`);
    if (!placed.every((id) => stored.has(id))) throw new Error(`orders missing after restart: ${placed}`);
    console.log(`ok: before restart ${before.join(", ")}; after restart ${after.join(", ")}`);
  } catch (e) {
    console.error(`FAIL ${e.message}`);
    process.exitCode = 1;
  } finally {
    await stop();
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  }
})();
