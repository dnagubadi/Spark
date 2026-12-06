// Build It: build the real thing part by part, then test what each part does.
// Three steps (shared/journeys.js names them): Meet the parts · Build it · Test it.
import { stepHost } from "../step-host.js";
import { normalizeBuildItMade } from "../../../../shared/build-it/normalize.js";
import { stepMeet } from "./step-meet.js";
import { stepBuild } from "./step-build.js";
import { stepTest } from "./step-test.js";

export function buildItBoard(spark, { shell }) {
  // What the kid made so far, shared by all 3 steps (saved with ctx.saveMade).
  const made = normalizeBuildItMade(spark.made || {}, spark);
  return stepHost(spark, { shell, steps: [(ctx) => stepMeet(ctx, made), (ctx) => stepBuild(ctx, made), (ctx) => stepTest(ctx, made)] });
}
