import { DatabaseSync } from "node:sqlite";
import { snapshot, restore } from "../server/snapshots.js";
const [, , action, from, to] = process.argv;
process.umask(0o077);
if (action === "backup" && process.env.DB_FILE && process.env.BACKUP_DIR) {
  const db = new DatabaseSync(process.env.DB_FILE, { readOnly: true });
  try {
    console.log(await snapshot(db, process.env.BACKUP_DIR));
  } finally {
    db.close();
  }
} else if (action === "restore" && from && to) {
  await restore(from, to);
  console.log("Restauration vérifiée. Sessions et invitations invalidées.");
} else
  throw Error(
    "Renseignez DB_FILE et BACKUP_DIR pour backup, ou les chemins source et destination pour restore.",
  );
