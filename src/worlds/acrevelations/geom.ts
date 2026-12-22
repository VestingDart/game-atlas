/** Signed distance to a polygon, positive inside. */
export function polyDist(x: number, z: number, poly: readonly (readonly [number, number])[]): number {
  let d = 1e18;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i]!;
    const [bx, bz] = poly[j]!;
    const ex = bx - ax;
    const ez = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
    d = Math.min(d, (x - ax - ex * t) ** 2 + (z - az - ez * t) ** 2);
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * ex) inside = !inside;
  }
  return (inside ? 1 : -1) * Math.sqrt(d);
}
