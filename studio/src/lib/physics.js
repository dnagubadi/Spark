// Shared 2D physics helpers (Matter.js, MIT). Change It step 2 uses them; Build It
// will too. Our code sets up the world; the AI never places anything.
import Matter from "matter-js";

const { Engine, Runner, Bodies, Composite, Body } = Matter;
export { Matter };

// A world with walls and a floor around a w × h box (logical units).
export function createWorld({ w, h, wall = 40 }) {
  const engine = Engine.create();
  engine.gravity.y = 1;
  const opts = { isStatic: true, friction: 0.6 };
  Composite.add(engine.world, [
    Bodies.rectangle(w / 2, h + wall / 2, w + wall * 2, wall, opts),      // floor
    Bodies.rectangle(-wall / 2, h / 2, wall, h * 3, opts),                // left
    Bodies.rectangle(w + wall / 2, h / 2, wall, h * 3, opts),             // right
  ]);
  const runner = Runner.create();
  Runner.run(runner, engine);
  return { engine, runner, add: (b) => Composite.add(engine.world, b) };
}

// Push a body sideways with the joystick, with a speed cap so it stays gentle.
export function driveWithStick(body, x, { force = 0.0025, maxSpeed = 9 } = {}) {
  if (Math.abs(body.velocity.x) < maxSpeed || Math.sign(x) !== Math.sign(body.velocity.x)) {
    Body.applyForce(body, body.position, { x: x * force * body.mass, y: 0 });
  }
}

export function stopWorld(world) {
  if (!world) return;
  Runner.stop(world.runner);
  Composite.clear(world.engine.world, false);
  Engine.clear(world.engine);
}
