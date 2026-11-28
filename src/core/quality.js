// Automatic quality: if the game runs below ~35 fps while playing, step down
// one notch at a time (ambient occlusion → water reflections → pixel ratio →
// post-processing → shadow resolution).
// Judges play on ordinary laptops (CLAUDE.md performance budget).
const WINDOW = 4; // seconds per measurement
const MIN_FPS = 35;

/**
 * @param {{ renderer: any, post: any, worlds: any, machine: any }} game
 * @param {() => void} onResize re-applies sizes after a pixel-ratio change
 */
export function createQuality(game, onResize) {
  let level = 5;
  let time = 0;
  let frames = 0;
  let skip = 2; // ignore the first measurements (shader compiles, loading)

  const steps = [
    // Ambient occlusion renders the scene a second time: drop it first.
    () => game.post.setAO?.(false),
    () => {
      // Reflective water renders the scene twice: the first thing to go.
      for (const w of Object.values(game.worlds)) w.water?.setEnabled(false);
    },
    () => {
      game.renderer.setPixelRatio(1);
      onResize();
    },
    () => game.post.setEnabled(false),
    () => {
      for (const w of Object.values(game.worlds)) {
        w.scene.traverse((o) => {
          if (o.isLight && o.castShadow && o.shadow.mapSize.x > 1024) {
            o.shadow.mapSize.set(1024, 1024);
            o.shadow.map?.dispose();
            o.shadow.map = null;
          }
        });
      }
    },
  ];

  return {
    get level() {
      return level;
    },
    /** Call every frame with the real (unclamped) frame time. */
    update(dt) {
      if (!game.machine.playable || level === 0) {
        time = 0;
        frames = 0;
        return;
      }
      time += dt;
      frames++;
      if (time < WINDOW) return;
      const fps = frames / time;
      time = 0;
      frames = 0;
      if (skip > 0) {
        skip--;
        return;
      }
      if (fps < MIN_FPS) {
        steps[steps.length - level]();
        level--;
        console.info(`[quality] ${fps.toFixed(0)} fps → lowered quality to level ${level}`);
      }
    },
  };
}
