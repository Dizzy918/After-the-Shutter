// The run timer as a brass pocket stopwatch (round-2 item 25): ivory face with
// 60 ticks, a blued-steel sweep hand, a faint red wedge for the time that's
// left, and a glass glint. Drawn on a small canvas every frame.

/**
 * Hand angle (radians, clockwise from 12) and the fraction of time left. Pure.
 * @param {number} secondsLeft
 * @param {number} [total]
 */
export function watchHand(secondsLeft, total = 60) {
  const left = Math.max(0, Math.min(total, secondsLeft));
  const elapsed = total - left;
  return { angle: (elapsed / total) * Math.PI * 2, leftFrac: left / total };
}

/** @param {HTMLCanvasElement} canvas */
export function drawWatch(canvas, secondsLeft, total = 60) {
  const g = canvas.getContext('2d');
  const s = canvas.width;
  const c = s / 2;
  const R = s * 0.43; // case radius
  g.clearRect(0, 0, s, s);
  g.save();
  g.translate(c, c + s * 0.04);
  // Bow and crown.
  g.strokeStyle = '#b8893c';
  g.lineWidth = s * 0.025;
  g.beginPath();
  g.arc(0, -R - s * 0.07, s * 0.06, Math.PI * 0.15, Math.PI * 0.85, true);
  g.stroke();
  g.fillStyle = '#9a7030';
  g.fillRect(-s * 0.035, -R - s * 0.045, s * 0.07, s * 0.05);
  // Case: brass with a bevel.
  const brass = g.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.2, 0, 0, R);
  brass.addColorStop(0, '#f4d690');
  brass.addColorStop(0.55, '#c49a48');
  brass.addColorStop(1, '#6e5020');
  g.fillStyle = brass;
  g.beginPath();
  g.arc(0, 0, R, 0, Math.PI * 2);
  g.fill();
  // Face: ivory enamel.
  const r = R * 0.86;
  const face = g.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r);
  face.addColorStop(0, '#fbf6e8');
  face.addColorStop(1, '#e2d6b8');
  g.fillStyle = face;
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
  // Time left: a faint red wedge from the hand round to 12.
  const { angle, leftFrac } = watchHand(secondsLeft, total);
  if (leftFrac > 0) {
    g.fillStyle = leftFrac <= 10 / total ? 'rgba(190, 40, 30, 0.38)' : 'rgba(170, 60, 40, 0.16)';
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, r * 0.9, -Math.PI / 2 + angle, Math.PI * 1.5);
    g.closePath();
    g.fill();
  }
  // Ticks: 60, every fifth longer.
  g.strokeStyle = '#2a241c';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    g.lineWidth = long ? s * 0.014 : s * 0.006;
    const r0 = r * (long ? 0.78 : 0.86);
    g.beginPath();
    g.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0);
    g.lineTo(Math.sin(a) * r * 0.94, -Math.cos(a) * r * 0.94);
    g.stroke();
  }
  // Numerals: 60, 15, 30, 45.
  g.fillStyle = '#2a241c';
  g.font = `600 ${Math.round(s * 0.1)}px 'Playfair Display', Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [n, a] of [['60', 0], ['15', 0.25], ['30', 0.5], ['45', 0.75]]) {
    const t = a * Math.PI * 2;
    g.fillText(n, Math.sin(t) * r * 0.6, -Math.cos(t) * r * 0.6);
  }
  // Sweep hand: blued steel with a counterweight.
  g.save();
  g.rotate(angle);
  g.strokeStyle = '#1c2a48';
  g.lineCap = 'round';
  g.lineWidth = s * 0.018;
  g.beginPath();
  g.moveTo(0, r * 0.2);
  g.lineTo(0, -r * 0.88);
  g.stroke();
  g.fillStyle = '#1c2a48';
  g.beginPath();
  g.arc(0, r * 0.16, s * 0.03, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = '#c49a48';
  g.beginPath();
  g.arc(0, 0, s * 0.03, 0, Math.PI * 2);
  g.fill();
  // Glass glint.
  const glint = g.createLinearGradient(-r, -r, r * 0.2, r * 0.2);
  glint.addColorStop(0, 'rgba(255,255,255,0.35)');
  glint.addColorStop(0.45, 'rgba(255,255,255,0.05)');
  glint.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glint;
  g.beginPath();
  g.arc(0, 0, r, Math.PI * 0.95, Math.PI * 1.75);
  g.closePath();
  g.fill();
  g.restore();
}
