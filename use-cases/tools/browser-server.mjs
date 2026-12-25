// Keeps one Chromium open on the saved profile, with CDP on a port, so short scripts can drive it step by step.
//   PW_MODULE=<path to playwright> PW_PROFILE=<profile dir> node browser-server.mjs [port]
const { chromium } = await import(process.env.PW_MODULE ?? "playwright");
const port = process.argv[2] ?? "9334";
const ctx = await chromium.launchPersistentContext(process.env.PW_PROFILE, {
  headless: true, viewport: { width: 1440, height: 900 }, args: [`--remote-debugging-port=${port}`],
});
console.log(`CDP on ${port}, pages: ${ctx.pages().length}`);
process.on("SIGTERM", async () => { await ctx.close(); process.exit(0); });
setInterval(() => {}, 1 << 30);
