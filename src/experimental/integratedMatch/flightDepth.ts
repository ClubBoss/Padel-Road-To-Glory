type Sample = { x: number; y: number; z: number };

/** Interpolate a recorded trail segment across the net plane for drawing only. */
export function splitFlightAtNet(a: Sample, b: Sample): { x: number; y: number } | undefined {
  if (a.z * b.z >= 0) return undefined;
  const at = a.z / (a.z - b.z);
  return { x: a.x + (b.x - a.x) * at, y: a.y + (b.y - a.y) * at };
}
