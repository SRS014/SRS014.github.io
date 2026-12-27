// LOCAL STAND-IN QUEUE. This is not Azure Service Bus and not the Service Bus emulator.
// It is an append-only JSON-lines file, used because the emulator needs Docker, and Docker on the
// build machine can't start without WSL, which needs admin rights to install. It keeps the one property that matters here:
// a message that was sent stays sent, and the same message can arrive more than once.
import { appendFileSync, existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";

export class LocalQueue {
  constructor(file) { this.file = file; mkdirSync(new URL(".", file), { recursive: true }); if (!existsSync(file)) writeFileSync(file, ""); this.down = false; }
  send(message) {
    if (this.down) throw new Error("queue unavailable (simulated outage)");
    appendFileSync(this.file, JSON.stringify({ messageId: message.messageId, body: message.body, enqueuedAt: new Date().toISOString() }) + "\n");
  }
  readFrom(offset = 0) { return readFileSync(this.file, "utf8").split("\n").filter(Boolean).slice(offset).map((l) => JSON.parse(l)); }
}
