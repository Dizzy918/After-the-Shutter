// The time-travel transition as a timeline of effect strengths (pure, so it
// can be tested). Going back to 1926: the present "charges" — the view pulls
// in, smears towards the centre, splits into colour fringes and drains to
// sepia — then burns to white; 1926 then develops out of the over-exposed
// sepia like a photograph. Coming back: the shutter flash's white develops
// into today, from sepia into full colour.

export const TRAVEL_OUT = { charge: 0.95, hold: 0.25, develop: 1.35 };
export const TRAVEL_BACK = { hold: 0.35, develop: 1.6 };

const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};

/**
 * Effect strengths at time t of a trip.
 * @param {number} t seconds since the trip started
 * @param {'out' | 'back'} dir
 * @returns {{ flash: number, tear: number, aberr: number, sepia: number, radial: number, expose: number, fov: number, done: boolean, swap: boolean }}
 *   flash: white overlay 0..1; fov: degrees to add to the camera
 */
export function travelFx(t, dir) {
  if (dir === 'out') {
    const { charge, hold, develop } = TRAVEL_OUT;
    if (t < charge) {
      const k = t / charge;
      const e = k * k; // builds slowly, then rushes
      return {
        flash: smooth((k - 0.72) / 0.28),
        tear: Math.sqrt(k),
        aberr: e * 0.018,
        sepia: smooth(k * 1.2) * 0.85,
        radial: e,
        expose: e * 0.35,
        fov: -14 * e,
        done: false,
        swap: false,
      };
    }
    if (t < charge + hold) return { flash: 1, tear: 1, aberr: 0.018, sepia: 1, radial: 1, expose: 0.4, fov: -14, done: false, swap: t >= charge + hold * 0.4 };
    return develop1926((t - charge - hold) / develop);
  }
  const { hold, develop } = TRAVEL_BACK;
  if (t < hold) return { flash: 1, tear: 0.6, aberr: 0.01, sepia: 1, radial: 0.4, expose: 0.4, fov: 8, done: false, swap: t >= hold * 0.5 };
  const k = clamp((t - hold) / develop);
  return {
    flash: 1 - smooth(k * 2.2),
    tear: 0.6 * (1 - smooth(k * 1.6)),
    aberr: 0.01 * (1 - smooth(k * 1.5)),
    sepia: 1 - smooth((k - 0.15) / 0.85), // the photograph comes to life
    radial: 0.4 * (1 - smooth(k * 2)),
    expose: 0.4 * (1 - smooth(k * 1.4)),
    fov: 8 * (1 - smooth(k)),
    done: k >= 0.9999,
    swap: true,
  };
}

/** Arriving in 1926: out of the white, a faded sepia print sharpens into the scene. */
function develop1926(k0) {
  const k = clamp(k0);
  return {
    flash: 1 - smooth(k * 2.6),
    tear: 1 - smooth(k * 1.3),
    aberr: 0.018 * (1 - smooth(k * 1.4)),
    sepia: 1 - smooth((k - 0.25) / 0.75),
    radial: 1 - smooth(k * 1.8),
    expose: 0.4 * (1 - smooth(k * 1.2)),
    fov: 10 * (1 - smooth(k)), // lands wide, settles
    done: k >= 0.9999,
    swap: true,
  };
}
