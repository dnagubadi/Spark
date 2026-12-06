// A Phaser game inside a step (Explore It now, Catch It later).
//
// createPhaserStage(container, makeScene, data) -> { ready: Promise<scene>, send(event), destroy() }
//   makeScene(Phaser) returns a Scene class; data goes to its init().
//
// Phaser is loaded only when a step needs it, so it doesn't slow down the first screen.
// Phaser never reads the gamepad or the keyboard: lib/plug.js reads the Spark-Plug and
// the step passes events in with send(), so typing and Tab keep working everywhere.
// destroy() is called from the step's cleanup (and so by the idle reset).

export function createPhaserStage(container, makeScene, data = {}, { width = 960, height = 560 } = {}) {
  let game = null;
  let destroyed = false;
  let resolveReady;
  const ready = new Promise((r) => (resolveReady = r));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  import("phaser").then((mod) => {
    if (destroyed) return;
    const Phaser = mod.default || mod;
    const Scene = makeScene(Phaser);
    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width,
      height,
      transparent: true,
      banner: false,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      input: { keyboard: false, gamepad: false },
      audio: { noAudio: true },
      scene: [],
    });
    game.scene.add("world", Scene, true, { ...data, reduced, onReady: (scene) => resolveReady(scene) });
  });

  return {
    ready,
    send(event) {
      if (game && !destroyed) game.events.emit("plug", event);
    },
    destroy() {
      destroyed = true;
      if (game) game.destroy(true);
      game = null;
    },
  };
}
