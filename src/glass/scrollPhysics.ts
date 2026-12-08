
export const rubberBand = (raw: number, max: number, D: number) =>
  raw < 0 ? -(1 - 1 / (-raw * .55 / D + 1)) * D : raw > max ? max + (1 - 1 / ((raw - max) * .55 / D + 1)) * D : raw;

export const unrubberBand = (shown: number, max: number, D: number) => {
  const raw = (o: number) => (o >= D ? Infinity : D / .55 * (1 / (1 - o / D) - 1));
  return shown < 0 ? -raw(-shown) : shown > max ? max + raw(shown - max) : shown;
};

export function decelerate(S: {offset: number; v: number}, max: number, dt: number, dpr: number) {
  const edge = S.offset < 0 ? 0 : S.offset > max ? max : null;
  if (!S.v && edge === null) return;
  const E = (z: number) => (z < -.5 ? Math.exp(z) : 1 + z * (1 + .5 * z)), a = E(Math.log(.998) * dt), b = edge === null ? 1 : E(-.01005 * dt), e = edge ?? 0;
  S.offset = e + (S.offset - e) * b + (.998 * b * S.v * (1 - a)) / (1 - .998); S.v *= a * b;
  if (edge !== null && Math.abs(S.offset - edge) < 0.25 / dpr && Math.abs(S.v) < .005) { S.offset = edge; S.v = 0; }
  else if (edge === null && Math.abs(S.v) < .01) S.v = 0;
}
