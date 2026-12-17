export function popcount32(x) {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

export function jaccardBigIntMask(a, b, len) {
  let inter = a & b;
  let cnt = 0;
  while (inter) {
    inter &= inter - 1n;
    cnt++;
  }
  return cnt / (2 * len - cnt);
}

export function isSplashOneTrait(breakpoints) {
  return breakpoints[0] === 1 && breakpoints.length > 1;
}

export function highestBreakpoint(breakpoints, count, fallback = 0) {
  let bp = fallback;
  for (let i = 0; i < breakpoints.length; i++) {
    if (count >= breakpoints[i]) bp = breakpoints[i];
  }
  return bp;
}

export function resolveAkaliTraitId(kdaId, tdId, kdaCount, tdCount, kdaMinBp = 0, tdMinBp = 0) {
  if (kdaMinBp > 0 && tdMinBp > 0) {
    const kAct = (kdaCount < kdaMinBp && kdaCount + 1 >= kdaMinBp) ? 1 : 0;
    const tdAct = (tdCount < tdMinBp && tdCount + 1 >= tdMinBp) ? 1 : 0;
    if (tdAct > kAct) return tdId;
    if (kAct > tdAct) return kdaId;
  }
  return tdCount > kdaCount ? tdId : kdaId;
}
