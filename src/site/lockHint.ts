export const ROUND = 4, ROUNDS = 3, PAUSE = 3;
const KEYS = {
  bar: {at: [0, .04, .16, .6, 1], v: [0, -5, -15, -2, 0]},
  labelY: {at: [0, .065, .16, .6, 1], v: [0, -16, -30, -33, -33]},
  alpha: {at: [0, .2, .65, .75, 1], v: [0, .8, 1, 0, 0]},
};
function cubic(x: number, {at: k, v}: {at: number[]; v: number[]}) {
  let i = 0; while (i < k.length - 2 && x > k[i + 1]) i++;
  const dt = k[i + 1] - k[i], u = (x - k[i]) / dt, b = v[i], c = v[i + 1];
  const m0 = i === 0 ? c - b : (c - v[i - 1]) * dt / (k[i + 1] - k[i - 1]), m1 = i + 1 === v.length - 1 ? c - b : (v[i + 2] - b) * dt / (k[i + 2] - k[i]);
  return (2 * u ** 3 - 3 * u ** 2 + 1) * b + (u ** 3 - 2 * u ** 2 + u) * m0 + (-2 * u ** 3 + 3 * u ** 2) * c + (u ** 3 - u ** 2) * m1;
}
export const hintAt = (t: number) => { const x = Math.max(0, Math.min(1, t / ROUND)); return {bar: cubic(x, KEYS.bar), labelY: cubic(x, KEYS.labelY), alpha: Math.max(0, Math.min(1, cubic(x, KEYS.alpha)))}; };
export const HINT_PERIOD = ROUNDS * ROUND + PAUSE;
export function hintKeyframes(step = 1 / 60): {bar: Keyframe[]; label: Keyframe[]} {
  const bar: Keyframe[] = [], label: Keyframe[] = [], n = Math.round(ROUND / step);
  for (let r = 0; r < ROUNDS; r++) for (let i = 0; i <= n; i++) {
    const h = hintAt(i * step), offset = (r * ROUND + Math.min(i * step, ROUND - 1e-4)) / HINT_PERIOD;
    bar.push({offset, transform: `translateY(${h.bar.toFixed(3)}px)`}); label.push({offset, transform: `translateY(${h.labelY.toFixed(3)}px)`, opacity: +h.alpha.toFixed(4)});
  }
  for (const k of [bar, label]) for (const offset of [ROUNDS * ROUND / HINT_PERIOD, 1]) k.push({offset, transform: 'translateY(0px)', ...(k === label ? {opacity: 0} : null)});
  return {bar, label};
}

export function lockFoot(W: number) {
  const max = W >= 440, side = max ? 54 : 46, bottom = max ? 58 : 50, D = 58, margin = W >= 393 ? 14 : 10;
  return {action: {side, bottom, size: D}, note: {x: margin, w: W - 2 * margin, bottom: bottom + D + 20}, bar: Math.round(W * .3574)};
}
