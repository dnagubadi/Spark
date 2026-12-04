// Change It: shape one thing, move it around, then show it off.
// Three steps (shared/journeys.js names them): Make it · Move it · Show it.
import { stepHost } from "../step-host.js";
import { stepMake } from "./step-make.js";
import { stepMove } from "./step-move.js";
import { stepShow } from "./step-show.js";

export function changeItBoard(spark, { shell }) {
  return stepHost(spark, { shell, steps: [stepMake, stepMove, stepShow] });
}
