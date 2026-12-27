// Idempotent consumer. Keeps the IDs of processed messages in SQLite, and applies each message
// at most once inside the same SQLite transaction as the "processed" insert.
// Here "apply" means upserting the contact's latest job title into a local read model, standing in
// for the downstream system (for example a dispatch board).
import { DatabaseSync } from "node:sqlite";

export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`CREATE TABLE IF NOT EXISTS processed (message_id TEXT PRIMARY KEY, processed_at TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS contact_view (record_id TEXT PRIMARY KEY, job_title TEXT, updates INTEGER NOT NULL DEFAULT 0);
           CREATE TABLE IF NOT EXISTS duplicate_log (message_id TEXT, seen_at TEXT);`);
  return db;
}

export function consume(db, messages) {
  const report = { received: messages.length, applied: 0, duplicates: 0, duplicateIds: [] };
  const seen = db.prepare("SELECT 1 FROM processed WHERE message_id = ?");
  for (const m of messages) {
    if (seen.get(m.messageId)) {
      db.prepare("INSERT INTO duplicate_log VALUES (?, ?)").run(m.messageId, new Date().toISOString());
      report.duplicates++; report.duplicateIds.push(m.messageId);
      continue;
    }
    const body = JSON.parse(m.body);
    db.exec("BEGIN");
    try {
      db.prepare("INSERT INTO processed VALUES (?, ?)").run(m.messageId, new Date().toISOString());
      db.prepare(`INSERT INTO contact_view (record_id, job_title, updates) VALUES (?, ?, 1)
                  ON CONFLICT(record_id) DO UPDATE SET job_title = excluded.job_title, updates = updates + 1`).run(body.recordId, body.changed?.jobtitle ?? null);
      db.exec("COMMIT");
      report.applied++;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  }
  return report;
}
