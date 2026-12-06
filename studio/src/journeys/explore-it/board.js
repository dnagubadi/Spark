// Explore It: shape a world, walk it, find hidden things.
// Three steps (shared/journeys.js names them): Shape it · Walk it · Find it.
// The world is rebuilt from a few numbers (seed, knobs, features), so a saved
// world fits in the share link and always looks the same.
import { stepHost } from "../step-host.js";
import { generateWorld } from "../../../../shared/explore-it/world-gen.js";
import { worldInput, seedFor } from "../../../../shared/explore-it/normalize.js";
import { stepShape } from "./step-shape.js";
import { stepWalk } from "./step-walk.js";
import { stepFind } from "./step-find.js";

export function exploreItBoard(spark, { shell }) {
  const made = spark.made || {};
  const bench = {
    seed: Number.isInteger(made.seed) ? made.seed : seedFor(spark),
    knobs: made.knobs ? [...made.knobs] : spark.controls.knobs.map((k) => k.start),
    features: { ...(made.features || {}) },
    visited: [...(made.visited || [])],
    stars: made.stars || 0,
    _key: "",
    _world: null,
    // The world for the current numbers (made again only when they change).
    world() {
      const input = worldInput(spark, { seed: this.seed, knobs: this.knobs, features: this.features });
      const key = JSON.stringify(input);
      if (key !== this._key) { this._key = key; this._world = generateWorld(input); }
      return this._world;
    },
    time() {
      const i = spark.controls.knobs.findIndex((k) => k.does === "time");
      return i >= 0 ? this.knobs[i] : 25;
    },
    made() {
      return { seed: this.seed, knobs: [...this.knobs], features: { ...this.features }, visited: [...this.visited], stars: this.stars };
    },
  };
  return stepHost(spark, { shell, steps: [(ctx) => stepShape(ctx, bench), (ctx) => stepWalk(ctx, bench), (ctx) => stepFind(ctx, bench)] });
}
