// Build It: the kid's topic as a physics body. The "topic" thing's body is the
// machine asset's own outline (made convex), sized to about one grid cell, so a
// car rolls like a car and a rocket tumbles like a rocket.
import Matter from "matter-js";
import { outline, bounds } from "../../../../shared/assets/geometry.js";
import { findAsset } from "../../../../shared/assets/normalize.js";

const SIZE = 38; // world units across the longest side

export function topicShape(spark) {
  const asset = findAsset(spark.assets, "machine") || spark.assets?.[0] || null;
  if (!asset) return { asset: null, outline: null, centre: { x: 0, y: 0 }, unit: 100 };
  const box = bounds(outline(asset, {}, 100));
  const unit = (100 * SIZE) / Math.max(1, box.w, box.h);
  const pts = outline(asset, {}, unit);
  const c = Matter.Vertices.centre(pts.map(([x, y]) => ({ x, y })));
  return { asset, outline: pts, centre: c, unit };
}
