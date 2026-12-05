// Hear It: make sounds, stack a song, train your ear.
// Three steps (shared/journeys.js names them): Play it · Stack it · Match it.
// One Tone.js sound engine is shared by all three steps and freed on cleanup, so
// every reset (Start over, next explorer, idle) goes silent at once.
import { stepHost } from "../step-host.js";
import { getAudio } from "../../lib/sfx.js";
import { createSound } from "./sound.js";
import { stepPlay } from "./step-play.js";
import { stepStack } from "./step-stack.js";
import { stepMatch } from "./step-match.js";

export function hearItBoard(spark, { shell }) {
  let Tone = null;
  let disposed = false;
  const audio = {
    sound: null,
    bypass: false,
    knobs: spark.made?.knobs ? [...spark.made.knobs] : spark.controls.knobs.map((k) => k.start),
    lanes: (spark.made?.lanes || spark.content.lanes).map((l) => [...l]),
    running: () => Boolean(Tone && Tone.getContext().state === "running"),
    async start() {
      Tone = await getAudio();
      try { await Tone.start(); } catch { /* still needs a gesture */ }
    },
  };
  audio.ready = getAudio().then((T) => {
    Tone = T;
    if (disposed) return null;
    audio.sound = createSound(spark, T);
    audio.knobs.forEach((v, i) => audio.sound.setKnob(i, v));
    audio.sound.setLanes(audio.lanes);
    return audio.sound;
  });

  const host = stepHost(spark, {
    shell,
    steps: [(ctx) => stepPlay(ctx, audio), (ctx) => stepStack(ctx, audio), (ctx) => stepMatch(ctx, audio)],
  });
  return {
    el: host.el,
    cleanup() {
      host.cleanup();
      disposed = true;
      audio.sound?.dispose();
      audio.sound = null;
    },
  };
}
