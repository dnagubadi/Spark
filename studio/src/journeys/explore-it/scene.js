// Explore It: the walkable world, a Phaser scene. Built from the generated tiles
// (never from the AI). The step talks to it through these methods:
//   setStick(x, y)      joystick / arrows (-1..1)
//   goTo({x, y})        walk there along a path (tap, or a journal "Go to" button)
//   showPath(path)      draw a dotted path ("Show me"); clearPath()
//   markVisited(i)      put a check on landmark i
//   setSparkle(on)      hidden spots sparkle when the explorer is within 3 tiles
//   revealFind(i, img)  pop the topic's thing out of hidden spot i
//   flyover() / timelapse()   Ignite shows; both return a Promise
//   tile()              the explorer's tile {x, y}
// and calls back data.onVisit(i), data.onCreature(i), data.onTile({x, y}).

import { canWalk, isWater, timeTint } from "../../../../shared/explore-it/tiles.js";
import { findPath } from "../../../../shared/explore-it/world-gen.js";
import { tileAtlas, landmarkCanvas, explorerCanvas, creatureCanvas, DECOR } from "./art.js";

const TS = 32;

export function makeWorldScene(Phaser) {
  return class WorldScene extends Phaser.Scene {
    init(data) {
      this.d = data;
      this.world = data.world;
      this.stick = { x: 0, y: 0, until: 0 };
      this.route = [];
      this.visitedSet = new Set(data.visited || []);
      this.metCreatures = new Set();
      this.sparkle = false;
      this.found = new Set();
      this.lastTile = null;
    }

    create() {
      const { world } = this;
      const tex = this.textures;
      const add = (key, canvas) => { if (!tex.exists(key)) tex.addCanvas(key, canvas); };
      add("tiles", tileAtlas(world.biome, TS));
      add(`explorer-${this.d.explorer}`, explorerCanvas(this.d.explorer, 48));
      this.d.landmarks.forEach((l, i) => add(`lm-${l.does}-${i}`, landmarkCanvas(l.does, 96, i + 1)));
      this.d.creatures.forEach((c) => add(`cr-${c.does}`, creatureCanvas(c.does, 36)));

      // The ground, then trees, rocks and peaks on top: two tilemap layers from the generated tiles.
      const grid = (pickTile) => {
        const rows = [];
        for (let y = 0; y < world.rows; y++) {
          const row = [];
          for (let x = 0; x < world.cols; x++) row.push(pickTile(y * world.cols + x));
          rows.push(row);
        }
        return rows;
      };
      const layer = (data) => {
        const map = this.make.tilemap({ data, tileWidth: TS, tileHeight: TS });
        const tileset = map.addTilesetImage("tiles", "tiles", TS, TS, 0, 0, 0);
        return map.createLayer(0, tileset, 0, 0);
      };
      layer(grid((i) => (DECOR.has(world.tiles[i]) ? world.under[i] : world.tiles[i])));
      layer(grid((i) => (DECOR.has(world.tiles[i]) ? world.tiles[i] : -1))).setDepth(1);

      // Landmarks on cream plinths, with a sign (text on cream, never on bright colors).
      this.landmarks = world.spots.map((p, i) => {
        const l = this.d.landmarks[i];
        const cx = p.x * TS + TS / 2, cy = p.y * TS + TS / 2;
        const img = this.add.image(cx, cy, `lm-${l.does}-${i}`).setDepth(2);
        const sign = this.add.text(cx, cy - 58, l.label, {
          fontFamily: "Atkinson Hyperlegible Next, Atkinson Hyperlegible, system-ui, sans-serif",
          fontSize: "16px", color: "#1B2A4A", backgroundColor: "#FFF6E9", padding: { x: 8, y: 4 },
        }).setOrigin(0.5, 1).setDepth(5);
        const check = this.add.text(cx + 34, cy + 22, "✓", { fontFamily: "system-ui, sans-serif", fontSize: "26px", color: "#FFFFFF", backgroundColor: "#2E7D4A", padding: { x: 6, y: 0 } })
          .setOrigin(0.5).setDepth(6).setVisible(this.visitedSet.has(i));
        return { img, sign, check, p };
      });

      // Creatures.
      this.creatures = this.d.creatures.map((c, i) => {
        const home = this.randomTile(c.does === "swim");
        const sprite = this.add.image(home.x * TS + TS / 2, home.y * TS + TS / 2, `cr-${c.does}`).setDepth(4);
        return { c, i, sprite, home, target: null, t: Math.random() * 10, wait: 0 };
      });

      // The explorer.
      const start = this.d.startAt || world.start;
      this.me = this.add.image(start.x * TS + TS / 2, start.y * TS + TS / 2, `explorer-${this.d.explorer}`).setDepth(8);
      this.me.setData("bob", 0);

      this.fx = this.add.graphics().setDepth(7);
      this.pathG = this.add.graphics().setDepth(3);
      this.finds = [];

      const cam = this.cameras.main;
      cam.setBounds(0, 0, world.cols * TS, world.rows * TS);
      cam.startFollow(this.me, true, 0.12, 0.12);

      const tint = timeTint(this.d.time);
      this.tint = this.add.rectangle(0, 0, this.scale.width, this.scale.height, Phaser.Display.Color.HexStringToColor(tint.color).color, tint.alpha)
        .setOrigin(0).setScrollFactor(0).setDepth(20);

      this.input.on("pointerdown", (p) => this.goTo({ x: Math.floor(p.worldX / TS), y: Math.floor(p.worldY / TS) }));
      this.game.events.on("plug", (e) => { if (e.type === "stick") this.setStick(e.x, e.y); });
      this.d.onReady?.(this);
    }

    randomTile(water) {
      const { world } = this;
      for (let tries = 0; tries < 400; tries++) {
        const x = Math.floor(Math.random() * world.cols), y = Math.floor(Math.random() * world.rows);
        const t = world.tiles[y * world.cols + x];
        if (water ? isWater(t) : canWalk(t, world.mode)) return { x, y };
      }
      return { ...world.start };
    }

    walkable(px, py) {
      const { world } = this;
      // The explorer's feet: a small box, so it can slide along walls.
      for (const [dx, dy] of [[-9, -4], [9, -4], [-9, 10], [9, 10]]) {
        const tx = Math.floor((px + dx) / TS), ty = Math.floor((py + dy) / TS);
        if (tx < 0 || ty < 0 || tx >= world.cols || ty >= world.rows) return false;
        if (!canWalk(world.tiles[ty * world.cols + tx], world.mode)) return false;
      }
      return true;
    }

    tile() {
      return { x: Math.floor(this.me.x / TS), y: Math.floor(this.me.y / TS) };
    }

    setStick(x, y) {
      this.stick = { x, y, until: this.time.now + 180 };
      if (x || y) this.route = [];
    }

    goTo(target) {
      const { world } = this;
      if (target.x < 0 || target.y < 0 || target.x >= world.cols || target.y >= world.rows) return false;
      const path = findPath(world, this.tile(), target);
      if (!path.length) return false;
      // Stop next to a landmark's tile if it can't be stood on.
      this.route = path.filter((p, i) => i < path.length - 1 || canWalk(world.tiles[p.y * world.cols + p.x], world.mode));
      return true;
    }

    showPath(path) {
      this.pathG.clear();
      this.pathG.fillStyle(0x1b2a4a, 0.9);
      path.forEach((p, i) => { if (i % 2 === 0) this.pathG.fillCircle(p.x * TS + TS / 2, p.y * TS + TS / 2, 5); });
    }
    clearPath() { this.pathG.clear(); }

    markVisited(i) {
      this.visitedSet.add(i);
      this.landmarks[i]?.check.setVisible(true);
      if (!this.d.reduced) this.tweens.add({ targets: this.landmarks[i].img, scale: 1.15, yoyo: true, duration: 180 });
    }

    setSparkle(on) { this.sparkle = on; }

    revealFind(i, canvas) {
      this.found.add(i);
      const p = this.world.hidden[i];
      const key = `find-${i}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas);
      const img = this.add.image(p.x * TS + TS / 2, p.y * TS + TS / 2, key).setDepth(6).setScale(this.d.reduced ? 0.6 : 0.1);
      if (!this.d.reduced) this.tweens.add({ targets: img, scale: 0.6, y: img.y - 10, duration: 420, ease: "Back.Out" });
      this.finds.push(img);
    }

    update(time, delta) {
      const dt = Math.min(50, delta) / 1000;
      // Walking a route (tap or "Go to") is quicker than the joystick, so a long trip
      // across the map takes a few seconds, not ten.
      const onRoute = !(time < this.stick.until && (this.stick.x || this.stick.y)) && this.route.length > 0;
      const speed = (onRoute ? 220 : 120) * (this.world.mode === "swim" ? 0.9 : 1);
      let vx = 0, vy = 0;
      if (time < this.stick.until && (this.stick.x || this.stick.y)) {
        vx = this.stick.x; vy = this.stick.y;
      } else if (this.route.length) {
        const next = this.route[0];
        const tx = next.x * TS + TS / 2, ty = next.y * TS + TS / 2;
        const dx = tx - this.me.x, dy = ty - this.me.y;
        const d = Math.hypot(dx, dy);
        if (d < 4) { this.route.shift(); } else { vx = dx / d; vy = dy / d; }
      }
      const len = Math.hypot(vx, vy);
      if (len > 1) { vx /= len; vy /= len; }
      if (vx || vy) {
        const nx = this.me.x + vx * speed * dt, ny = this.me.y + vy * speed * dt;
        const following = !(time < this.stick.until);
        if (following || this.walkable(nx, this.me.y)) this.me.x = nx;
        if (following || this.walkable(this.me.x, ny)) this.me.y = ny;
        if (vx) this.me.setFlipX(vx < 0);
        // A little walk bounce (bigger for the astronaut), skipped with reduced motion.
        if (!this.d.reduced) {
          const b = this.me.getData("bob") + dt * (this.d.explorer === "astronaut" ? 7 : 14);
          this.me.setData("bob", b);
          this.me.setOrigin(0.5, 0.5 + Math.abs(Math.sin(b)) * (this.d.explorer === "astronaut" ? 0.25 : 0.06));
        }
      } else {
        this.me.setOrigin(0.5, 0.5);
      }

      const here = this.tile();
      if (!this.lastTile || here.x !== this.lastTile.x || here.y !== this.lastTile.y) {
        this.lastTile = here;
        this.d.onTile?.(here);
      }
      // Arriving at a landmark.
      this.landmarks.forEach((l, i) => {
        if (Math.abs(l.p.x - here.x) <= 1 && Math.abs(l.p.y - here.y) <= 1) this.d.onVisit?.(i);
      });

      this.moveCreatures(dt, time);

      // Sparkles over hidden spots near the explorer.
      this.fx.clear();
      if (this.sparkle) {
        this.world.hidden.forEach((p, i) => {
          if (this.found.has(i)) return;
          if (Math.hypot(p.x - here.x, p.y - here.y) > 3) return;
          const cx = p.x * TS + TS / 2, cy = p.y * TS + TS / 2;
          this.fx.fillStyle(0xffd23f, 1);
          this.fx.lineStyle(2, 0x1b2a4a, 1);
          for (let k = 0; k < 4; k++) {
            const a = (this.d.reduced ? 0 : time / 500) + (k * Math.PI) / 2;
            const sx = cx + Math.cos(a) * 14, sy = cy + Math.sin(a) * 14;
            this.fx.fillTriangle(sx, sy - 7, sx + 5, sy, sx - 5, sy);
            this.fx.fillTriangle(sx, sy + 7, sx + 5, sy, sx - 5, sy);
          }
        });
      }
    }

    moveCreatures(dt, time) {
      const { world } = this;
      const here = this.tile();
      for (const cr of this.creatures) {
        const { sprite, c } = cr;
        cr.t += dt;
        if (c.does === "fly") {
          sprite.x = cr.home.x * TS + Math.cos(cr.t * 0.8) * 90;
          sprite.y = cr.home.y * TS + Math.sin(cr.t * 0.8) * 60;
          sprite.setDepth(9);
        } else if (c.does === "hide") {
          const near = Math.hypot(cr.home.x - here.x, cr.home.y - here.y) < 4;
          sprite.setAlpha(near ? 1 : 0.15);
        } else {
          if (!cr.target || cr.wait > 0) {
            cr.wait -= dt;
            if (cr.wait <= 0) {
              const water = c.does === "swim";
              for (let tries = 0; tries < 20; tries++) {
                const tx = Math.floor(sprite.x / TS) + Math.round((Math.random() - 0.5) * 8);
                const ty = Math.floor(sprite.y / TS) + Math.round((Math.random() - 0.5) * 8);
                if (tx < 0 || ty < 0 || tx >= world.cols || ty >= world.rows) continue;
                const t = world.tiles[ty * world.cols + tx];
                if (water ? isWater(t) : canWalk(t, world.mode)) { cr.target = { x: tx * TS + TS / 2, y: ty * TS + TS / 2 }; break; }
              }
              cr.wait = c.does === "hop" ? 0.9 : 0.3;
            }
          }
          if (cr.target) {
            const dx = cr.target.x - sprite.x, dy = cr.target.y - sprite.y;
            const d = Math.hypot(dx, dy);
            const sp = c.does === "hop" ? 150 : 40;
            if (d < 3) { cr.target = null; } else {
              sprite.x += (dx / d) * Math.min(d, sp * dt);
              sprite.y += (dy / d) * Math.min(d, sp * dt);
              sprite.setFlipX(dx < 0);
            }
          }
        }
        if (Math.hypot(sprite.x - this.me.x, sprite.y - this.me.y) < 34 && !this.metCreatures.has(cr.i)) {
          this.metCreatures.add(cr.i);
          this.d.onCreature?.(cr.i);
        }
      }
    }

    // Ignite shows.
    flyover() {
      const cam = this.cameras.main;
      cam.stopFollow();
      const W = this.world.cols * TS, H = this.world.rows * TS;
      const fit = Math.min(this.scale.width / W, this.scale.height / H);
      return new Promise((resolve) => {
        if (this.d.reduced) { cam.setZoom(fit); cam.centerOn(W / 2, H / 2); setTimeout(resolve, 600); return; }
        cam.pan(W * 0.15, H * 0.2, 1200, "Sine.easeInOut");
        this.time.delayedCall(1300, () => cam.pan(W * 0.85, H * 0.25, 1600, "Sine.easeInOut"));
        this.time.delayedCall(3000, () => cam.pan(W * 0.75, H * 0.8, 1400, "Sine.easeInOut"));
        this.time.delayedCall(4500, () => { cam.pan(W / 2, H / 2, 1200, "Sine.easeInOut"); cam.zoomTo(fit, 1200); });
        this.time.delayedCall(5900, resolve);
      });
    }

    timelapse() {
      const steps = [
        { color: 0xff7a1a, alpha: 0.18 }, { color: 0xffffff, alpha: 0 }, { color: 0xff7a1a, alpha: 0.28 },
        { color: 0x0e1a33, alpha: 0.5 }, { color: 0xff7a1a, alpha: 0.15 },
      ];
      return new Promise((resolve) => {
        let i = 0;
        const nextStep = () => {
          if (i >= steps.length) { resolve(); return; }
          const s = steps[i++];
          this.tint.fillColor = s.color;
          this.tweens.add({ targets: this.tint, fillAlpha: s.alpha, duration: this.d.reduced ? 10 : 1100, onComplete: () => this.time.delayedCall(250, nextStep) });
        };
        nextStep();
      });
    }

    setTint(tint) {
      this.tint.fillColor = Phaser.Display.Color.HexStringToColor(tint.color).color;
      this.tint.fillAlpha = tint.alpha;
    }
  };
}
