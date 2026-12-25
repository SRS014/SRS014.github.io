// UC6: the allocation logic as an Azure Function (Node.js v4 programming model), run locally with Core Tools.
// POST /api/allocate  body: { resources:[{id,skill}], tasks:[{id,location,skill,hours}] }
// Returns the same assignments the canvas ForAll would make: first resource with the matching skill.
function allocate({ resources = [], tasks = [] }) {
  const bySkill = new Map();
  for (const r of resources) if (!bySkill.has(r.skill)) bySkill.set(r.skill, r);
  const assignments = [], unassigned = [];
  for (const t of tasks) {
    const r = bySkill.get(t.skill);
    if (r) assignments.push({ resource: r.id, task: t.id, hours: t.hours });
    else unassigned.push(t.id);
  }
  return { assignments, unassigned };
}
module.exports = { allocate };

try {
  const { app } = require("@azure/functions");
  app.http("allocate", {
    methods: ["POST"],
    authLevel: "function",
    handler: async (request) => {
      const started = Date.now();
      const result = allocate(await request.json());
      return { jsonBody: { ...result, ms: Date.now() - started } };
    },
  });
} catch { /* @azure/functions not installed: the pure function can still be tested */ }
