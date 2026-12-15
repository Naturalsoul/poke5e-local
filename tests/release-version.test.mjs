import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the newest CHANGELOG entry is the module.json version", () => {
  const [, newest] = read("CHANGELOG.md").match(/^## \[(\d+\.\d+\.\d+)\]/m);
  assert.equal(newest, JSON.parse(read("module.json")).version);
});
