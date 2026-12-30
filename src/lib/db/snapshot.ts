import "server-only";
import fs from "node:fs";
import path from "node:path";
import { nanoid } from "nanoid";
import { getSqlite } from "@/lib/db";

const KEPT = 10;

/** `2026-12-30T04-43-40-123Z-x7Kq.db`: sorts by time, and only ours match. */
const SNAPSHOT = /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z-[\w-]{4}\.db$/;

/**
 * Copies the whole database into `snapshots/` beside it and returns the copy's
 * file name. The ten newest are kept.
 *
 * `VACUUM INTO` and not a file copy: in WAL mode the newest writes may not be
 * in the main file yet. It cannot run inside a transaction. The copy gets its
 * final name only once it is complete, so a file with that name can be trusted.
 */
export function saveSnapshot(): string {
  const sqlite = getSqlite();
  const directory = path.join(path.dirname(sqlite.name), "snapshots");
  fs.mkdirSync(directory, { recursive: true });

  const time = new Date().toISOString().replace(/[:.]/g, "-");
  const name = `${time}-${nanoid(4)}.db`;
  const partial = path.join(directory, `${name}.partial`);
  try {
    sqlite.prepare("VACUUM INTO ?").run(partial);
    fs.renameSync(partial, path.join(directory, name));
  } catch (error) {
    fs.rmSync(partial, { force: true });
    throw error;
  }

  const saved = fs.readdirSync(directory).filter((file) => SNAPSHOT.test(file));
  for (const old of saved.sort().slice(0, -KEPT)) {
    fs.rmSync(path.join(directory, old));
  }
  return name;
}
