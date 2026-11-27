const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("Prisma deployment graph requires Atlas and JWT only, with no PostgreSQL dependency", async () => {
  const { Load, inputManifest } = await import("@prisma/composer");
  const { default: root } = await import("../module.mjs");
  const { default: service } = await import("../service.mjs");
  const graph = Load(root);
  const binding = inputManifest(graph)[0].binding;
  assert.equal(binding.mongoDbName, "vehicle_finder");
  assert.equal(binding.emailProvider, "disabled");
  assert.deepEqual(Object.keys(service.inputs), []);
  assert.deepEqual(Object.keys(binding).sort(), ["emailProvider", "jwtSecret", "mongoDbName", "mongoUri"]);
  assert.equal(graph.secretSources.length, 2);
  assert.deepEqual(graph.nodes.map((entry) => entry.node.type).filter(Boolean).sort(),
    ["compute", "platform-variable", "platform-variable"]);
  const entry = fs.readFileSync(require("node:path").join(__dirname, "../compute.mjs"), "utf8");
  assert.ok(entry.includes("createDatabase(config)"));
  assert.ok(entry.includes("service.origin()"));
  assert.ok(!entry.includes("createPg"));
  const config = fs.readFileSync(require("node:path").join(__dirname, "../prisma.config.ts"), "utf8");
  assert.ok(!config.includes("ormConfig"));
});
