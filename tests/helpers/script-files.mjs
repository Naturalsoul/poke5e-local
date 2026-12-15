import { readdirSync } from "node:fs";

const SCRIPTS = new URL("../../scripts/", import.meta.url);

// Coverage registries name engines by file name; the file sits in one of the scripts/ folders.
const byName = new Map();
for (const file of readdirSync(SCRIPTS, { recursive: true })
  .map(path => path.replaceAll("\\", "/"))
  .filter(path => path.endsWith(".mjs"))) {
  const name = file.split("/").pop().slice(0, -4);
  if (byName.has(name)) {
    throw new Error(`scripts/: two files named ${name}.mjs, coverage engines need unique names`);
  }
  byName.set(name, new URL(file, SCRIPTS));
}

export const scriptUrl = name => byName.get(name) ?? null;
