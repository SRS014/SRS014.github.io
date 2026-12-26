// UC12 checklist steps 3 and 4: publisher with an outage, a crash between send and mark,
// and an idempotent consumer that sees the same message twice.
// The queue is a LOCAL STAND-IN (see local-queue.mjs), not Service Bus. Writes evidence/relay-demo.json.
import { rmSync, writeFileSync } from "node:fs";
import { connect } from "../../../tools/dataverse.mjs";
import { LocalQueue } from "./local-queue.mjs";
import { publishPending, STATUS } from "./publisher.mjs";
import { openStore, consume } from "./consumer.mjs";

const state = new URL("./.state/", import.meta.url);
rmSync(state, { recursive: true, force: true });
const queue = new LocalQueue(new URL("queue.jsonl", state));
const db = openStore(new URL("consumer.db", state).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const { api } = await connect();

const c = (await api("GET", "contacts?$select=contactid&$filter=firstname eq 'Mira' and lastname eq 'Castell (fictional)'")).value[0];
const mine = ` and srs_recordid eq '${c.contactid}'`;
const rows = async () => (await api("GET", `srs_outboxes?$select=srs_messageid,srs_status,srs_attempts,srs_lasterror&$filter=srs_recordid eq '${c.contactid}'&$orderby=createdon asc`)).value;
const name = {}; const tag = (id) => (name[id] ??= `m${Object.keys(name).length + 1}`);
const statusName = (v) => Object.keys(STATUS).find((k) => STATUS[k] === v);
const snap = async () => (await rows()).map((r) => ({ id: tag(r.srs_messageid), status: statusName(r.srs_status), attempts: r.srs_attempts, lastError: r.srs_lasterror }));
const steps = [];
const check = (name, expected, observed, ok) => { steps.push({ name, expected, observed, result: ok ? "pass" : "fail" }); console.log(`${ok ? "pass" : "FAIL"} | ${name} | ${JSON.stringify(observed)}`); };

// Clear earlier demo rows so the run starts from a known state, then make three contact updates.
for (const r of (await api("GET", `srs_outboxes?$select=srs_outboxid&$filter=srs_recordid eq '${c.contactid}'`)).value) await api("DELETE", `srs_outboxes(${r.srs_outboxid})`);
const titles = ["Dispatch lead", "Senior dispatch lead", "Operations manager"];
for (const t of titles) await api("PATCH", `contacts(${c.contactid})`, { jobtitle: t });
let s = await snap();
check("Three contact updates create three Pending rows", "3 rows, all Pending, attempts 0", s, s.length === 3 && s.every((r) => r.status === "Pending" && r.attempts === 0));

// Outage: the queue is down. Nothing is lost; rows stay Pending with the error recorded.
queue.down = true;
let rep = await publishPending(api, queue, { filter: mine });
s = await snap();
check("Queue outage: rows stay Pending, attempts 1, error kept", "3 still Pending, attempts 1, lastError set, queue empty", { publisher: rep, rows: s, queueLength: queue.readFrom().length },
  rep.stillPending === 3 && s.every((r) => r.status === "Pending" && r.attempts === 1 && r.lastError) && queue.readFrom().length === 0);

// Queue back, but the relay crashes after sending the first message and before marking it Sent.
queue.down = false;
const firstId = (await rows())[0].srs_messageid;
rep = await publishPending(api, queue, { filter: mine, crashAfterSendOf: firstId });
s = await snap();
check("Crash between send and mark: message on the queue, row still Pending", "queue has 1, first row Pending, attempts 2", { publisher: rep, rows: s, queueLength: queue.readFrom().length },
  rep.crashed === 1 && queue.readFrom().length === 1 && s[0].status === "Pending" && s[0].attempts === 2);

// Relay restarts and sends everything still Pending. The first message goes out a second time.
rep = await publishPending(api, queue, { filter: mine });
s = await snap();
const q = queue.readFrom();
check("Restart: all rows Sent, first message on the queue twice", "3 Sent, queue has 4 messages with 3 unique IDs", { publisher: rep, rows: s, queue: q.map((m) => tag(m.messageId)) },
  s.every((r) => r.status === "Sent") && q.length === 4 && new Set(q.map((m) => m.messageId)).size === 3);

// Consumer reads the whole queue. The duplicate is skipped and logged.
let con = consume(db, q);
const view = db.prepare("SELECT job_title, updates FROM contact_view").all();
check("Consumer applies 3, skips 1 duplicate", "applied 3, duplicates 1 (m1), read model shows the last title, 3 updates",
  { consumer: { ...con, duplicateIds: con.duplicateIds.map(tag) }, readModel: view.map((v) => ({ jobTitle: v.job_title, updates: v.updates })) },
  con.applied === 3 && con.duplicates === 1 && view.length === 1 && view[0].job_title === titles[2] && view[0].updates === 3);

// Replay the whole queue again (for example after a consumer restart). Nothing is applied twice.
con = consume(db, queue.readFrom());
const view2 = db.prepare("SELECT updates FROM contact_view").get();
check("Full replay: nothing applied twice", "applied 0, duplicates 4, read model still 3 updates", { consumer: { ...con, duplicateIds: con.duplicateIds.map(tag) }, readModelUpdates: view2.updates },
  con.applied === 0 && con.duplicates === 4 && view2.updates === 3);

const dupLog = db.prepare("SELECT COUNT(*) n FROM duplicate_log").get().n;
writeFileSync(new URL("../../evidence/relay-demo.json", import.meta.url), JSON.stringify({ ranAt: new Date().toISOString(),
  note: "Queue is a local stand-in (append-only JSON-lines file), not Azure Service Bus or its emulator. Message IDs are shown as m1..m3.",
  steps, duplicateLogRows: dupLog }, null, 2) + "\n");
console.log(`duplicate_log rows: ${dupLog}`);
