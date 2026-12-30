// Shared Chapter One timing rules. Durations are in seconds.
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export function supportHeight(elapsed) {
  const t = ((elapsed % 18) + 18) % 18;
  return 1 - smooth((t - 10) / 2) + smooth((t - 15) / 3);
}
export function dwellStep(elapsed, dt, inside, required) {
  if (!inside) return 0;
  return Math.min(required, Math.max(0, elapsed) + Math.max(0, dt));
}
