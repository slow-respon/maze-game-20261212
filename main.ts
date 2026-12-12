// Lumen Labyrinth entry program.
//
// Copies the static game and its screenshots into the output directory and
// writes dossier.json with the kit's buildDossier, so the sealed scorer and
// the judge see exactly what is in this repository.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DOSSIER_MAX_BYTES, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// Caps mirror the scorer's own limits: at most 4 screenshots of 256 KiB,
// at most 993 entries and 48 MiB under game/, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  if (new TextEncoder().encode(dossier).length > DOSSIER_MAX_BYTES) {
    console.error("dossier.json exceeds the scorer cap; trim game source text.");
    process.exit(1);
  }
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log("Lumen Labyrinth handed in: game/, screenshots/, dossier.json written to " + out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error("dossier refused: " + err.message);
    process.exit(1);
  }
  throw err;
}
