// Tangga Kata — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into /output and writes
// /output/dossier.json with the vendored make.fun dossier library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { closeSync, lstatSync, openSync, readdirSync, readSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than
// 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB
// of game files, in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with
  // the cap it is over, and exit 1. The grader keeps a run's output from
  // you, so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, "game", caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: this block is the same in every make.fun game and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each, where buildDossier itself stops at the
 * first: a cap (`dossier cap:`) with the path over it and what was measured, a count or bytes, or another rule a file
 * breaks (`dossier:`). `root` is the directory the kit hands in, game or app. It reads only directory listings and
 * each screenshot's first 8 bytes.
 */
function refusalReport(dir: string, root: string, caps: DossierCaps, first: DossierError): string {
  const lines: string[] = [];
  const seen = new Set<string>();
  const add = (line: string) => {
    if (!seen.has(line)) {
      seen.add(line);
      lines.push(line);
    }
  };
  const checkFile = (rel: string, size: number) => {
    if (rel === "dossier.json") return;
    if (size > DOSSIER_MAX_BYTES && rel.endsWith(".json")) {
      add(`dossier cap: ${rel} is ${size} bytes, over ${DOSSIER_MAX_BYTES}`);
    }
  };
  const walk = (path: string, rel: string): void => {
    let entries: string[];
    try {
      entries = readdirSync(path);
    } catch {
      return;
    }
    for (const name of entries) {
      const childRel = rel ? `${rel}/${name}` : name;
      const childPath = join(path, name);
      let st;
      try {
        st = lstatSync(childPath);
      } catch {
        continue;
      }
      if (st.isDirectory()) {
        walk(childPath, childRel);
      } else if (st.isFile()) {
        checkFile(childRel, st.size);
        if (childRel.startsWith("screenshots/")) {
          if (st.size > caps.screenshots.max_bytes) {
            add(`dossier cap: ${childRel} is ${st.size} bytes, over ${caps.screenshots.max_bytes}`);
          }
          const fd = openSync(childPath, "r");
          const buf = Buffer.alloc(8);
          try {
            readSync(fd, buf, 0, 8, 0);
          } finally {
            closeSync(fd);
          }
          const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
          const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
          if (!isPng && !isJpeg) add(`dossier: ${childRel} is not a PNG or JPEG`);
        }
        if (childRel.startsWith("game/")) {
          const bytes = Buffer.byteLength(childRel, "utf8");
          if (bytes > GAME_PATH_MAX_BYTES) {
            add(`dossier cap: ${childRel} path is ${bytes} bytes, over ${GAME_PATH_MAX_BYTES}`);
          }
          if (childRel === "game/index.html" && st.size > INDEX_HTML_MAX_BYTES) {
            add(`dossier cap: game/index.html is ${st.size} bytes, over ${INDEX_HTML_MAX_BYTES}`);
          }
        }
      }
    }
  };
  walk(dir, "");
  const shots = (() => {
    try {
      return readdirSync(join(dir, "screenshots")).filter((n) => !n.startsWith("."));
    } catch {
      return [];
    }
  })();
  if (shots.length > DOSSIER_MAX_IMAGES) {
    add(`dossier cap: ${shots.length} screenshots, over ${DOSSIER_MAX_IMAGES}`);
  }
  if (lines.length === 0) lines.push(`dossier: ${first.message}`);
  return lines.join("\n");
}
