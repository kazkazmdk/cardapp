import { backup, DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { resolve, dirname } from "node:path";
import {
  mkdir,
  chmod,
  link,
  unlink,
  readdir,
  open,
  stat,
} from "node:fs/promises";
import { day } from "./database.js";

export async function makePrivate(dir) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const info = await stat(dir);
  if ((info.mode & 0o077) !== 0 || info.uid !== process.getuid())
    throw Error("Un répertoire privé appartenant au service est requis.");
}
function validate(db) {
  if (
    db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
    db.prepare("PRAGMA foreign_key_check").get()
  )
    throw Error("Base incohérente.");
  for (const table of ["shops", "sessions", "members", "events"])
    db.prepare("SELECT 1 FROM " + table + " LIMIT 1").get();
}

// A private temporary file, validated before publication. Hard links never replace a destination.
async function copy(db, target, recover = false) {
  const temp = target + "." + randomUUID() + ".partial";
  const handle = await open(temp, "wx", 0o600);
  await handle.close();
  try {
    await backup(db, temp);
    await chmod(temp, 0o600);
    const saved = new DatabaseSync(temp);
    try {
      saved.exec("PRAGMA journal_mode=DELETE");
      validate(saved);
      if (recover) {
        // Older snapshots predate staff invitations and email verification.
        const hasTable = saved.prepare(
          "SELECT 1 FROM sqlite_schema WHERE type='table' AND name=?",
        );
        saved.exec("BEGIN; DELETE FROM sessions;");
        if (hasTable.get("mail_codes")) saved.exec("DELETE FROM mail_codes");
        if (hasTable.get("staff"))
          saved.exec("UPDATE staff SET invitation=NULL");
        saved.exec("COMMIT");
        validate(saved);
      }
    } finally {
      saved.close();
    }
    await link(temp, target);
  } finally {
    await unlink(temp);
  }
}
export async function snapshot(db, dir) {
  await makePrivate(dir);
  const target = resolve(
    dir,
    "cardapp-" + Date.now() + "-" + randomUUID() + ".sqlite",
  );
  await copy(db, target);
  for (const file of await readdir(dir)) {
    const stamp =
      /^cardapp-(\d{13})-[a-f0-9-]{36}\.sqlite(?:\.[a-f0-9-]{36}\.partial)?$/.exec(
        file,
      );
    if (stamp && Number(stamp[1]) < Date.now() - 7 * day)
      await unlink(resolve(dir, file));
  }
  return target;
}
export async function restore(source, target) {
  await makePrivate(dirname(target));
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    await copy(db, target, true);
  } finally {
    db.close();
  }
}
