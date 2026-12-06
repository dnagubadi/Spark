// Explore It tiles. One id per kind of ground; world-gen.js writes these ids into the
// map, and both the step 1 map (canvas) and the step 2 world (Phaser) draw them with
// these colors. Hand-made landmark chunks (Tiled) use the same ids.
//
// land: can a walker stand here?  swim: can a swimmer (the ocean biome) be here?
export const TILES = [
  { id: 0, name: "deep water", color: "#2F6FED", land: false, swim: true },
  { id: 1, name: "shallow water", color: "#6FA8F5", land: true, swim: true },
  { id: 2, name: "sand", color: "#F2D59B", land: true, swim: true },
  { id: 3, name: "grass", color: "#7CC46A", land: true, swim: false },
  { id: 4, name: "trees", color: "#2E7D4A", land: false, swim: false },
  { id: 5, name: "rocks", color: "#8A8F99", land: false, swim: false },
  { id: 6, name: "snow", color: "#F4F7FB", land: true, swim: false },
  { id: 7, name: "ice", color: "#BFE3F2", land: true, swim: true },
  { id: 8, name: "hills", color: "#A9B86A", land: true, swim: false },
  { id: 9, name: "mountain peak", color: "#6B5B4E", land: false, swim: false },
  { id: 10, name: "floor", color: "#C9B79C", land: true, swim: false },
  { id: 11, name: "wall", color: "#4A3F38", land: false, swim: false },
  { id: 12, name: "crystals", color: "#B98CF0", land: false, swim: false },
  { id: 13, name: "path", color: "#D9A066", land: true, swim: true },
  { id: 14, name: "coral reef", color: "#F28C8C", land: true, swim: true },
  { id: 15, name: "moon dust", color: "#9EA3AD", land: true, swim: false },
  { id: 16, name: "canyon floor", color: "#C4733F", land: true, swim: false },
  { id: 17, name: "river", color: "#5C9BEF", land: true, swim: true },
  { id: 18, name: "bridge", color: "#A0643A", land: true, swim: true },
  { id: 19, name: "moon rock", color: "#C9CDD4", land: true, swim: false },
  { id: 20, name: "building", color: "#B5694A", land: false, swim: false },
  { id: 21, name: "dunes", color: "#E8C27A", land: true, swim: false },
  { id: 22, name: "jungle floor", color: "#5FA35A", land: true, swim: false },
  { id: 23, name: "highlands", color: "#B4B8C0", land: true, swim: false },
  { id: 24, name: "moon peak", color: "#7D828C", land: false, swim: false },
];

export const T = Object.fromEntries(TILES.map((t) => [t.name.replace(/ (\w)/g, (_, c) => c.toUpperCase()).replace(/\s/g, ""), t.id]));
// T.deepWater, T.shallowWater, T.sand, T.grass, T.trees, T.rocks, T.snow, T.ice, T.hills,
// T.mountainPeak, T.floor, T.wall, T.crystals, T.path, T.coralReef, T.moonDust,
// T.canyonFloor, T.river, T.bridge, T.moonRock, T.building, T.dunes, T.jungleFloor,
// T.highlands, T.moonPeak (the Moon's gray hills and peaks)

// How the explorer moves: "land" walks, "swim" is the ocean biome (water, reefs and shore),
// "both" is a diver on dry land (walks and swims).
export function moveMode(biome, explorer) {
  if (biome === "ocean") return "swim";
  if (explorer === "diver") return "both";
  return "land";
}

export function canWalk(tile, mode) {
  const t = TILES[tile];
  if (!t) return false;
  if (mode === "swim") return t.swim;
  if (mode === "both") return t.land || t.swim;
  return t.land;
}

// Is this tile water (for rivers, reefs and the minimap)?
export const isWater = (tile) => tile === 0 || tile === 1 || tile === 17;

// The `time` knob only tints the world: day, sunset, night.
export function timeTint(time = 25) {
  if (time < 40) return { color: "#FFFFFF", alpha: 0, name: "day" };
  if (time < 70) return { color: "#FF7A1A", alpha: 0.12 + ((time - 40) / 30) * 0.12, name: "sunset" };
  return { color: "#0E1A33", alpha: 0.3 + ((time - 70) / 30) * 0.2, name: "night" };
}
