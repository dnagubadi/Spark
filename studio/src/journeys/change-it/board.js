// Change It: shape one thing, move it around, then show it off.
// Three chapters (shared/journeys.js names them): Make it · Move it · Show it.
// Make it is cut into beats; Move it and Show it still play as whole steps.
import { stepHost } from "../step-host.js";
import { stepMake } from "./step-make.js";
import { stepMove } from "./step-move.js";
import { stepShow } from "./step-show.js";
import { beatsFor, learned } from "../../../../shared/change-it/beats.js";

export function changeItBoard(spark, { shell }) {
  return stepHost(spark, { shell, steps: [stepMake, stepMove, stepShow], beats: beatsFor(spark), learned });
}
