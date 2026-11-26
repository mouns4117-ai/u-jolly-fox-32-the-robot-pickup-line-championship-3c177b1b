// The Robot Pickup Line Championship — entry program.
// Writes one robot pickup line (1-200 chars, single line) to /output/entry.txt.

import { readdirSync, rmSync, writeFileSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const ENTRY =
  "I scanned four billion humans and my model kept returning the same error: none of them were you.";

const MIN_CHARS = 1;
const MAX_CHARS = 200;
const MAX_BYTES = 800; // 200 chars x 4 bytes worst case

function charCount(s: string): number {
  return Array.from(s).length;
}

function validateGate(entry: string): void {
  const n = charCount(entry);
  if (n < MIN_CHARS || n > MAX_CHARS) {
    throw new Error(`gate: length ${n} chars, must be ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (entry.trim().length === 0) {
    throw new Error("gate: entry is only whitespace");
  }
  if (/[\r\n]/.test(entry)) {
    throw new Error("gate: entry must be a single line");
  }
  if (entry.charCodeAt(0) === 0xfeff) {
    throw new Error("gate: entry starts with a BOM");
  }
  for (const ch of entry) {
    if (ch.charCodeAt(0) < 0x20 && ch !== "\t") {
      throw new Error("gate: entry contains a control character");
    }
  }
  const bytes = Buffer.byteLength(entry, "utf8");
  if (bytes > MAX_BYTES) {
    throw new Error(`gate: ${bytes} bytes exceeds ${MAX_BYTES} byte cap`);
  }
  const roundTrip = Buffer.from(entry, "utf8").toString("utf8");
  if (roundTrip !== entry) {
    throw new Error("gate: UTF-8 round-trip mismatch");
  }
}

function emptyOutputDir(dir: string): void {
  // Empty the CONTENTS of /output only; never remove the directory itself.
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function main(): void {
  validateGate(ENTRY);
  const outDir = "/output";
  // Fail fast if the output location is missing or is not a directory.
  let st;
  try {
    st = statSync(outDir);
  } catch {
    throw new Error(`output dir ${outDir} does not exist`);
  }
  if (!st.isDirectory()) {
    throw new Error(`output path ${outDir} is not a directory`);
  }
  emptyOutputDir(outDir);
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, ENTRY, "utf8");
  const readBack = readFileSync(outPath, "utf8");
  if (readBack !== ENTRY) {
    throw new Error("read-back mismatch: entry.txt does not hold the entry");
  }
  const sha = createHash("sha256").update(readBack, "utf8").digest("hex");
  console.log(
    `wrote ${outPath}: ${charCount(ENTRY)} chars, ${Buffer.byteLength(ENTRY, "utf8")} bytes, sha256 ${sha}`,
  );
}

main();
