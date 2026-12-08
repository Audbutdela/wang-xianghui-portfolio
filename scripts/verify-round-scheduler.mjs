import assert from "node:assert/strict";
import { mock } from "node:test";
import { createRoundScheduler } from "../src/details/round-scheduler.mjs";

mock.timers.enable({ apis: ["setTimeout"] });
try {
  const round = createRoundScheduler();
  const calls = [];
  round.schedule(() => calls.push("old move"), 130);
  round.schedule(() => calls.push("old result"), 1800);
  round.clear();
  round.schedule(() => calls.push("new move"), 340);
  mock.timers.tick(2000);
  assert.deepEqual(calls, ["new move"]);
  round.clear();
  round.clear();
  console.log("PASS round reset cancels old movement and result callbacks");
} finally {
  mock.timers.reset();
}
