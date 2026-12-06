// Build It: test how things move, build a machine, beat three tricky ones.
// Three steps (shared/journeys.js names them): Tune it · Build it · Run it.
import { stepHost } from "../step-host.js";
import { stepTune } from "./step-tune.js";
import { stepBuild } from "./step-build.js";
import { stepRun } from "./step-run.js";

export function buildItBoard(spark, { shell }) {
  const bench = {
    knobs: spark.made?.knobs ? [...spark.made.knobs] : spark.controls.knobs.map((k) => k.start),
    // Knob 3 in steps 2 and 3 (the Spark's first physics knob) starts where the Spark
    // starts it, so every level plays as tested until the kid turns it.
    extra: spark.controls.knobs[0].start,
  };
  return stepHost(spark, { shell, steps: [(ctx) => stepTune(ctx, bench), (ctx) => stepBuild(ctx, bench), (ctx) => stepRun(ctx, bench)] });
}
