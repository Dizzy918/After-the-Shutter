// The 60-second run timer. Pure (no DOM), so it is easy to test.

export const RUN_SECONDS = 60;

export function createRunClock(duration = RUN_SECONDS) {
  let left = duration;
  let running = false;
  return {
    get left() {
      return left;
    },
    get elapsed() {
      return duration - left;
    },
    get running() {
      return running;
    },
    get done() {
      return left <= 0;
    },
    reset() {
      left = duration;
      running = false;
    },
    start() {
      running = true;
    },
    stop() {
      running = false;
    },
    /** Debug: T adds 10 s. */
    add(seconds) {
      left = Math.max(0, left + seconds);
    },
    /** Debug: Y ends the run now. */
    end() {
      left = 0;
    },
    update(dt) {
      if (running && left > 0) left = Math.max(0, left - dt);
    },
  };
}

/** "0:60" → "0:00", as in GAME_DESIGN §7.5 (whole seconds, rounded up). */
export function formatTimer(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft - 1e-9));
  return `0:${String(s).padStart(2, '0')}`;
}
