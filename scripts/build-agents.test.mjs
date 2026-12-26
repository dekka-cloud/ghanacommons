// Run with node --test scripts/build-agents.test.mjs after npm run build:api.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the graph includes unisex names, alone or alongside other names", () => {
  const naming = JSON.parse(readFileSync("data/naming.json", "utf8"));
  const graph = JSON.parse(readFileSync("public/api/v1/graph.json", "utf8"));
  const labels = new Map(graph.nodes.map((node) => [node.id, node.name]));
  for (const record of naming) {
    if (record.unisex) {
      assert.ok(labels.get(record.id)?.includes(record.unisex), record.id);
    }
  }
});
