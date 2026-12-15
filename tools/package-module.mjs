// Builds module.zip for a GitHub Release from the committed tree (HEAD), leaving out dev-only files.
import { execFileSync } from "node:child_process";

const EXCLUDED = [
  ".github",
  ".gitignore",
  ".git-blame-ignore-revs",
  ".prettierrc.json",
  ".impeccable",
  "tests",
  "tools",
  "tasks",
  "assets/screenshots",
  "data/normalized/pokemon.zip",
  "data/normalized/validation",
  "data/pikachu.actor-source.json",
  "eslint.config.mjs",
  "package.json",
  "package-lock.json",
  "CLAUDE.md",
  "PRODUCT.md",
  "SPEC-move-coverage.md",
  "SPEC-stat-modifiers.md",
  "CAPABILITY-MAP-moves.md",
  "ITEM_DESCRIPTION_ADAPTATIONS.md",
  "HELD_ITEMS.md",
];

execFileSync(
  "git",
  [
    "archive",
    "--format=zip",
    "--output=module.zip",
    "HEAD",
    "--",
    ".",
    ...EXCLUDED.map(path => `:(exclude)${path}`),
  ],
  { stdio: "inherit" },
);

process.stdout.write("module.zip listo. Súbelo al Release junto con module.json.\n");
