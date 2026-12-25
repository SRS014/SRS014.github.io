const assert = require("node:assert");
const { allocate } = require("./allocate");
const out = allocate({
  resources: [{ id: "R1", skill: "Electrical" }, { id: "R2", skill: "Mechanical" }, { id: "R3", skill: "Electrical" }],
  tasks: [{ id: "T1", location: "L1", skill: "Electrical", hours: 2 }, { id: "T2", location: "L1", skill: "Mechanical", hours: 3 }, { id: "T3", location: "L2", skill: "Hydraulic", hours: 1 }],
});
assert.deepStrictEqual(out.assignments, [{ resource: "R1", task: "T1", hours: 2 }, { resource: "R2", task: "T2", hours: 3 }]);
assert.deepStrictEqual(out.unassigned, ["T3"]);
console.log("allocate: 2 assigned, 1 unassigned, as expected");
