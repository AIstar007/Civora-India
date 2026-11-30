const assert=require('node:assert/strict');
const {deadline,availability}=require('./dist/core');
assert.equal(deadline(0,0),'2026-11-30');
assert.equal(deadline(1,1),'2026-11-15');
assert.equal(deadline(1,2),null);
assert.equal(availability({time:0,state:'Available'},21599999),'Available');
assert.equal(availability({time:0,state:'Available'},21600000),'Unknown');
assert.equal(availability(undefined,0),'Unknown');
console.log('Deadline and observation checks passed');
