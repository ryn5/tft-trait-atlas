import { S19_CLASSES, S19_FRONTLINE_CLASSES } from '../config/constants.js';

export function cosineSim(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return (na > 1e-12 && nb > 1e-12) ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

export function getSetSim(atlas, labelA, labelB) {
  if (labelA === labelB) return { cos: 1, euc: 0 };
  const hit = atlas.sim.find(
    (x) => (x[0] === labelA && x[1] === labelB) || (x[0] === labelB && x[1] === labelA),
  );
  return hit ? { cos: hit[2], euc: hit[3] } : { cos: 0, euc: 0 };
}

export function splitSetTraits(items, classesSet, frontClassesSet) {
  const origins = [];
  const classes = [];
  for (const item of items) {
    if (classesSet.has(item.t)) classes.push(item);
    else origins.push(item);
  }
  origins.sort((a, b) => {
    const ad = a.isDead ? 1 : 0;
    const bd = b.isDead ? 1 : 0;
    if (ad !== bd) return ad - bd;
    if (a.isSing !== b.isSing) return a.isSing - b.isSing;
    if (b.bp !== a.bp) return b.bp - a.bp;
    if (b.cnt !== a.cnt) return b.cnt - a.cnt;
    if (ad && bd) {
      const ag = (a.minBp || 0) - a.cnt;
      const bg = (b.minBp || 0) - b.cnt;
      if (ag !== bg) return ag - bg;
    }
    return a.t.localeCompare(b.t);
  });
  classes.sort((a, b) => {
    const ad = a.isDead ? 1 : 0;
    const bd = b.isDead ? 1 : 0;
    if (ad !== bd) return ad - bd;
    const af = frontClassesSet.has(a.t) ? 1 : 0;
    const bf = frontClassesSet.has(b.t) ? 1 : 0;
    if (af !== bf) return bf - af;
    if (b.bp !== a.bp) return b.bp - a.bp;
    if (b.cnt !== a.cnt) return b.cnt - a.cnt;
    if (ad && bd) {
      const ag = (a.minBp || 0) - a.cnt;
      const bg = (b.minBp || 0) - b.cnt;
      if (ag !== bg) return ag - bg;
    }
    return a.t.localeCompare(b.t);
  });
  return { origins, classes };
}

export function splitS19Traits(items) {
  return splitSetTraits(items, S19_CLASSES, S19_FRONTLINE_CLASSES);
}
