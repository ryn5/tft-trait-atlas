import { SET19_EMBLEMS, TRAIT_LADDER_KEY_RUNGS, TRAIT_LADDER_REWARDS } from '../config/constants.js';
import { highestBreakpoint, popcount32, resolveAkaliTraitId } from './traits.js';

const EXCLUDED_ALWAYS = new Set(['Baron Nashor']);
const REWARD_BY_RUNG = new Map(TRAIT_LADDER_REWARDS.map((r) => [r.traits, r]));

export function getRewardForTraits(count) {
  let best = null;
  for (let i = 0; i < TRAIT_LADDER_REWARDS.length; i++) {
    const r = TRAIT_LADDER_REWARDS[i];
    if (!r.empty && r.traits <= count) best = r;
  }
  return best;
}

export function getExactRungReward(rung) {
  return REWARD_BY_RUNG.get(rung) || null;
}

export function createTraitLadderSolver(data) {
  const traitNames = Object.keys(data.traits).sort();
  const T = traitNames.length;
  const tId = new Map(traitNames.map((t, i) => [t, i]));
  const baseMinBp = new Int8Array(traitNames.map((t) => data.traits[t].bp[0]));
  const tBps = traitNames.map((t) => data.traits[t].bp);
  const T_KDA = tId.get('K/DA');
  const T_TD = tId.get('True Damage');

  const champs = Object.keys(data.champs)
    .filter((n) => !EXCLUDED_ALWAYS.has(n))
    .sort((a, b) => {
      const ca = data.champs[a].c;
      const cb = data.champs[b].c;
      return ca !== cb ? ca - cb : a.localeCompare(b);
    });
  const N = champs.length;
  const nameToId = new Map(champs.map((n, i) => [n, i]));

  const uCost = new Int8Array(N);
  const uUl = new Uint8Array(N);
  const uMask = new Int32Array(N);
  const uTraits = new Array(N);
  const uPips = new Int8Array(N);
  const uIsAkali = new Uint8Array(N);

  champs.forEach((n, i) => {
    const c = data.champs[n];
    uCost[i] = c.c;
    uUl[i] = c.ul ? 1 : 0;
    uIsAkali[i] = c.dyn === 'akali' ? 1 : 0;
    const ts = [];
    let mask = 0;
    for (const t of c.t) {
      if (tId.has(t)) {
        const id = tId.get(t);
        ts.push(id);
        mask |= (1 << id);
      }
    }
    uTraits[i] = ts;
    uMask[i] = mask;
    uPips[i] = uIsAkali[i] ? 1 : ts.length;
  });

  function buildEmblemCounts(emblems) {
    const embCounts = new Int8Array(T);
    if (!emblems) return embCounts;
    for (const [tName, cnt] of Object.entries(emblems)) {
      const tid = tId.get(tName);
      if (tid !== undefined && cnt > 0) {
        embCounts[tid] = Math.min(3, cnt | 0);
      }
    }
    return embCounts;
  }

  function buildMinBp(kdaTwo) {
    const minBp = new Int8Array(baseMinBp);
    if (kdaTwo && T_KDA !== undefined) minBp[T_KDA] = 2;
    return minBp;
  }

  function countActiveFast(ids, embCounts, minBp) {
    const tc = new Int8Array(embCounts);
    let hasAk = false;
    for (let i = 0; i < ids.length; i++) {
      const u = ids[i];
      if (uIsAkali[u]) {
        hasAk = true;
      } else {
        const ts = uTraits[u];
        for (let j = 0; j < ts.length; j++) tc[ts[j]]++;
      }
    }
    if (hasAk && T_KDA !== undefined && T_TD !== undefined) {
      const akT = resolveAkaliTraitId(T_KDA, T_TD, tc[T_KDA], tc[T_TD], minBp[T_KDA], minBp[T_TD]);
      tc[akT]++;
    }
    let active = 0;
    for (let t = 0; t < T; t++) {
      if (tc[t] >= minBp[t]) active++;
    }
    return active;
  }

  function hydrateBoard(ids, embCounts, minBp, kdaTwo, includedSet) {
    const tc = new Int8Array(embCounts);
    let hasAk = false;
    let totalCost = 0;
    let maxCost = 0;
    let unlockCount = 0;
    const unlockUnits = [];

    for (let i = 0; i < ids.length; i++) {
      const u = ids[i];
      const cost = uCost[u];
      totalCost += cost;
      if (cost > maxCost) maxCost = cost;
      if (uUl[u]) {
        unlockCount++;
        const name = champs[u];
        unlockUnits.push({ name, cost, ul: data.champs[name].ul });
      }
      if (uIsAkali[u]) {
        hasAk = true;
      } else {
        const ts = uTraits[u];
        for (let j = 0; j < ts.length; j++) tc[ts[j]]++;
      }
    }

    let akTrait = -1;
    if (hasAk && T_KDA !== undefined && T_TD !== undefined) {
      akTrait = resolveAkaliTraitId(T_KDA, T_TD, tc[T_KDA], tc[T_TD], minBp[T_KDA], minBp[T_TD]);
      tc[akTrait]++;
    }

    let active = 0;
    let deadPips = 0;
    const activeTraits = [];
    for (let t = 0; t < T; t++) {
      const cnt = tc[t];
      if (cnt === 0) continue;
      const mb = minBp[t];
      if (cnt >= mb) {
        active++;
        let bp = highestBreakpoint(tBps[t], cnt, mb);
        if (kdaTwo && t === T_KDA && cnt === 2) bp = 2;
        activeTraits.push({
          t: traitNames[t],
          bp,
          cnt,
          minBp: mb,
          isBp1: baseMinBp[t] === 1,
          isKdaStar: Boolean(kdaTwo && t === T_KDA && cnt === 2),
          fromEmblem: embCounts[t] > 0,
          emblemCount: embCounts[t],
        });
      } else {
        deadPips += cnt;
      }
    }

    activeTraits.sort((a, b) =>
      (Number(b.fromEmblem) - Number(a.fromEmblem)) ||
      (a.isBp1 - b.isBp1) ||
      (b.bp - a.bp) ||
      (b.cnt - a.cnt) ||
      a.t.localeCompare(b.t),
    );

    const units = ids
      .map((u) => champs[u])
      .sort((a, b) => {
        const ia = includedSet && includedSet.has(nameToId.get(a)) ? 1 : 0;
        const ib = includedSet && includedSet.has(nameToId.get(b)) ? 1 : 0;
        if (ia !== ib) return ib - ia;
        const ca = data.champs[a].c;
        const cb = data.champs[b].c;
        return ca !== cb ? cb - ca : a.localeCompare(b);
      });

    unlockUnits.sort((a, b) => (b.cost - a.cost) || a.name.localeCompare(b.name));

    return {
      ids: [...ids].sort((a, b) => a - b),
      units,
      active,
      totalCost,
      maxCost,
      unlockCount,
      unlockUnits,
      deadPips,
      akTrait: akTrait >= 0 ? traitNames[akTrait] : null,
      activeTraits,
    };
  }

  function prepareContext(opts = {}) {
    const level = Math.max(6, Math.min(10, Number(opts.level) || 10));
    const style = opts.style === 'cheap' || opts.style === 'no5' ? opts.style : 'expensive';
    const includeUnlocks = opts.includeUnlocks === undefined ? true : Boolean(opts.includeUnlocks);
    const kdaTwo = opts.kdaTwo === undefined ? true : Boolean(opts.kdaTwo);
    const embCounts = buildEmblemCounts(opts.emblems);
    const minBp = buildMinBp(kdaTwo);

    let bp1Mask = 0;
    for (let t = 0; t < T; t++) {
      if (minBp[t] === 1) bp1Mask |= (1 << t);
    }

    const includedArr = [];
    const includedSet = new Set();
    for (const name of opts.included || []) {
      const id = nameToId.get(name);
      if (id !== undefined && !includedSet.has(id)) {
        includedSet.add(id);
        includedArr.push(id);
      }
    }

    const excludedSet = new Set();
    for (const name of opts.excluded || []) {
      const id = nameToId.get(name);
      if (id !== undefined && !includedSet.has(id)) {
        excludedSet.add(id);
      }
    }

    if (includedArr.length > level) {
      return {
        error: `You included ${includedArr.length} units, which exceeds ${level} board slots. Remove ${includedArr.length - level} included ${includedArr.length - level === 1 ? 'unit' : 'units'} or increase board slots.`,
      };
    }

    const wantMaxCost = style !== 'cheap';
    const noFiveCosts = style === 'no5';
    const preferSet = opts.preferIds instanceof Set ? opts.preferIds : null;

    const pool = [];
    for (let u = 0; u < N; u++) {
      if (includedSet.has(u) || excludedSet.has(u)) continue;
      if (!includeUnlocks && uUl[u]) continue;
      if (noFiveCosts && uCost[u] >= 5) continue;
      if (uPips[u] === 0 && !uIsAkali[u]) continue;
      pool.push(u);
    }

    pool.sort((a, b) => {
      if (preferSet) {
        const pa = preferSet.has(a) ? 1 : 0;
        const pb = preferSet.has(b) ? 1 : 0;
        if (pa !== pb) return pb - pa;
      }
      const pipDiff = uPips[b] - uPips[a];
      if (pipDiff !== 0) return pipDiff;
      const bp1Diff = ((uMask[b] & bp1Mask) ? 1 : 0) - ((uMask[a] & bp1Mask) ? 1 : 0);
      if (bp1Diff !== 0) return bp1Diff;
      const costDiff = wantMaxCost ? (uCost[b] - uCost[a]) : (uCost[a] - uCost[b]);
      if (costDiff !== 0) return costDiff;
      const ulDiff = uUl[a] - uUl[b];
      if (ulDiff !== 0) return ulDiff;
      return a - b;
    });

    const slotsRem = level - includedArr.length;
    if (pool.length < slotsRem) {
      return {
        error: `Only ${pool.length} eligible units remain for ${slotsRem} open board slots. Relax exclusions, allow 5-costs, or enable unlocks.`,
      };
    }

    const nP = pool.length;
    const sufPips = Array.from({ length: nP + 1 }, () => new Int8Array(slotsRem + 1));
    const sufSup = Array.from({ length: nP + 1 }, () => new Int8Array(T));
    const sufMinCost = Array.from({ length: nP + 1 }, () => new Int16Array(slotsRem + 1));
    const sufMaxCost = Array.from({ length: nP + 1 }, () => new Int16Array(slotsRem + 1));

    for (let i = nP - 1; i >= 0; i--) {
      const u = pool[i];
      for (let t = 0; t < T; t++) sufSup[i][t] = sufSup[i + 1][t];
      if (uIsAkali[u]) {
        if (T_KDA !== undefined) sufSup[i][T_KDA]++;
        if (T_TD !== undefined) sufSup[i][T_TD]++;
      } else {
        for (const t of uTraits[u]) sufSup[i][t]++;
      }

      const pipsArr = [];
      const costArr = [];
      for (let j = i; j < nP; j++) {
        pipsArr.push(uPips[pool[j]]);
        costArr.push(uCost[pool[j]]);
      }
      pipsArr.sort((a, b) => b - a);
      costArr.sort((a, b) => a - b);

      let sp = 0;
      let sMin = 0;
      let sMax = 0;
      const maxR = Math.min(slotsRem, pipsArr.length);
      for (let r = 1; r <= maxR; r++) {
        sp += pipsArr[r - 1];
        sMin += costArr[r - 1];
        sMax += costArr[costArr.length - r];
        sufPips[i][r] = sp;
        sufMinCost[i][r] = sMin;
        sufMaxCost[i][r] = sMax;
      }
    }

    const initTc = new Int8Array(embCounts);
    let initAct = 0;
    for (let t = 0; t < T; t++) {
      if (initTc[t] >= minBp[t]) initAct++;
    }
    let initHasAkali = false;
    let initCost = 0;
    let initUnlocks = 0;
    for (const u of includedArr) {
      initCost += uCost[u];
      initUnlocks += uUl[u];
      if (uIsAkali[u]) {
        initHasAkali = true;
      } else {
        for (const t of uTraits[u]) {
          initTc[t]++;
          if (initTc[t] === minBp[t]) initAct++;
        }
      }
    }

    const totalEmb = embCounts.reduce((s, v) => s + v, 0);
    const maxPossible = Math.min(
      T,
      initAct + (initHasAkali ? 1 : 0) + Math.floor((sufPips[0][slotsRem] + totalEmb + 2) / 2) + 2,
    );

    return {
      error: null,
      level,
      style,
      wantMaxCost,
      includeUnlocks,
      kdaTwo,
      embCounts,
      minBp,
      includedArr,
      includedSet,
      excludedSet,
      pool,
      nP,
      slotsRem,
      sufPips,
      sufSup,
      sufMinCost,
      sufMaxCost,
      initTc,
      initAct,
      initHasAkali,
      initCost,
      initUnlocks,
      maxPossible,
    };
  }

  function existsAtTarget(ctx, target, nodeLimit = 220000, msDeadline = Infinity) {
    const {
      level,
      minBp,
      includedArr,
      pool,
      nP,
      initTc,
      initAct,
      initHasAkali,
      sufPips,
      sufSup,
    } = ctx;

    const tc = new Int8Array(initTc);
    let hasAk = initHasAkali;
    let found = false;
    let nodes = 0;

    function akCanActivate() {
      if (!hasAk || T_KDA === undefined || T_TD === undefined) return 0;
      return (tc[T_KDA] === minBp[T_KDA] - 1 || tc[T_TD] === minBp[T_TD] - 1) ? 1 : 0;
    }

    function dfs(idx, depth, curAct) {
      if (found) return;
      nodes++;
      if (nodes > nodeLimit) return;
      if ((nodes & 2047) === 0 && performance.now() > msDeadline) {
        nodes = nodeLimit + 1;
        return;
      }

      const rem = level - depth;
      if (rem === 0) {
        if (curAct + akCanActivate() >= target) found = true;
        return;
      }
      if (nP - idx < rem) return;

      const need = target - curAct - (hasAk ? 1 : 0);
      if (need <= 0) {
        found = true;
        return;
      }

      const maxP = sufPips[idx][rem];
      const sup = sufSup[idx];
      let n1 = 0;
      let n2 = 0;
      let n3 = 0;
      for (let t = 0; t < T; t++) {
        const c = tc[t];
        const mb = minBp[t];
        if (c < mb) {
          const df = mb - c;
          if (sup[t] >= df) {
            if (df === 1) n1++;
            else if (df === 2) n2++;
            else n3++;
          }
        }
      }
      if (n1 + n2 + n3 < need) return;
      const u1 = need < n1 ? need : n1;
      const r1 = need - u1;
      const u2 = r1 < n2 ? r1 : n2;
      if (u1 + u2 * 2 + (r1 - u2) * 3 > maxP) return;

      if (rem === 1) {
        const exactNeed = target - curAct - akCanActivate();
        if (exactNeed <= 0) {
          found = true;
          return;
        }
        let need1 = 0;
        for (let t = 0; t < T; t++) {
          if (tc[t] === minBp[t] - 1) need1 |= (1 << t);
        }
        if (exactNeed > popcount32(need1)) return;
        for (let i = idx; i < nP; i++) {
          const u = pool[i];
          const g = uIsAkali[u]
            ? ((((1 << T_KDA) & need1) || ((1 << T_TD) & need1)) ? 1 : 0)
            : popcount32(uMask[u] & need1);
          if (g >= exactNeed) {
            found = true;
            return;
          }
        }
        return;
      }

      if (rem === 2) {
        const exactNeed = target - curAct - akCanActivate();
        if (exactNeed <= 0) {
          found = true;
          return;
        }
        let need1 = 0;
        let need2 = 0;
        for (let t = 0; t < T; t++) {
          const df = minBp[t] - tc[t];
          if (df === 1) need1 |= (1 << t);
          else if (df === 2) need2 |= (1 << t);
        }
        const need12 = need1 | need2;
        const cands = [];
        let akMask = 0;
        for (let i = idx; i < nP; i++) {
          const u = pool[i];
          if (uIsAkali[u]) {
            akMask = (1 << T_KDA) | (1 << T_TD);
            continue;
          }
          const m = uMask[u];
          if (popcount32(m & need12) + 3 < exactNeed) continue;
          cands.push(m);
        }
        for (let a = 0; a < cands.length; a++) {
          const m1 = cands[a];
          for (let b = a + 1; b < cands.length; b++) {
            const m2 = cands[b];
            if (popcount32((m1 | m2) & need1) + popcount32((m1 & m2) & need2) >= exactNeed) {
              found = true;
              return;
            }
          }
          if (akMask) {
            const gainBase = popcount32(m1 & need1);
            const akHitK = ((m1 & (1 << T_KDA)) && (need2 & (1 << T_KDA))) || ((!(m1 & (1 << T_KDA))) && (need1 & (1 << T_KDA)));
            const akHitT = ((m1 & (1 << T_TD)) && (need2 & (1 << T_TD))) || ((!(m1 & (1 << T_TD))) && (need1 & (1 << T_TD)));
            if (gainBase + ((akHitK || akHitT) ? 1 : 0) >= exactNeed) {
              found = true;
              return;
            }
          }
        }
        return;
      }

      const u = pool[idx];
      if (uIsAkali[u]) {
        hasAk = true;
        dfs(idx + 1, depth + 1, curAct);
        hasAk = false;
      } else {
        let na = curAct;
        const ts = uTraits[u];
        for (let k = 0; k < ts.length; k++) {
          const t = ts[k];
          tc[t]++;
          if (tc[t] === minBp[t]) na++;
        }
        dfs(idx + 1, depth + 1, na);
        for (let k = 0; k < ts.length; k++) tc[ts[k]]--;
      }
      if (!found) dfs(idx + 1, depth, curAct);
    }

    dfs(0, includedArr.length, initAct);
    return found;
  }

  function findExactMaxActive(ctx, msBudget = 120) {
    const deadline = performance.now() + msBudget;
    for (let tgt = ctx.maxPossible; tgt >= 1; tgt--) {
      if (existsAtTarget(ctx, tgt, 260000, deadline)) return tgt;
    }
    return ctx.initAct;
  }

  function collectBoardsAtTarget(ctx, target, opts = {}) {
    const {
      level,
      wantMaxCost,
      embCounts,
      minBp,
      includedArr,
      pool,
      nP,
      initTc,
      initAct,
      initHasAkali,
      initCost,
      initUnlocks,
      sufPips,
      sufSup,
      sufMinCost,
      sufMaxCost,
    } = ctx;

    const maxKeep = Math.max(1, Number(opts.maxKeep) || 24);
    const singleBest = maxKeep === 1;
    const nodeLimit = Number(opts.nodeLimit) || (singleBest ? 260000 : 320000);
    const msDeadline = performance.now() + (Number(opts.timeBudgetMs) || (singleBest ? 75 : 160));
    const preferSet = opts.preferIds instanceof Set ? opts.preferIds : null;

    const tc = new Int8Array(initTc);
    const chosen = new Int16Array(level);
    for (let i = 0; i < includedArr.length; i++) chosen[i] = includedArr[i];

    let hasAk = initHasAkali;
    let nodes = 0;
    const seen = new Set();
    const kept = [];

    // Cost bound once buffer is full (only active when not optimizing preferSet overlap)
    let boundCost = wantMaxCost ? -1 : 9999;

    function compareCandidate(a, b) {
      if (b.active !== a.active) return b.active - a.active;
      if (preferSet && b.overlap !== a.overlap) return b.overlap - a.overlap;
      if (wantMaxCost) {
        if (b.cost !== a.cost) return b.cost - a.cost;
      } else if (a.cost !== b.cost) {
        return a.cost - b.cost;
      }
      if (a.unlocks !== b.unlocks) return a.unlocks - b.unlocks;
      return a.key.localeCompare(b.key);
    }

    function recordBoard(curCost, curUnlocks) {
      const sorted = Array.from(chosen).sort((a, b) => a - b);
      const key = sorted.join(',');
      if (seen.has(key)) return;
      const exactAct = countActiveFast(sorted, embCounts, minBp);
      if (exactAct < target) return;

      seen.add(key);
      let overlap = 0;
      if (preferSet) {
        for (let i = 0; i < sorted.length; i++) {
          if (preferSet.has(sorted[i])) overlap++;
        }
      }

      const entry = { ids: sorted, key, active: exactAct, cost: curCost, unlocks: curUnlocks, overlap };
      kept.push(entry);
      kept.sort(compareCandidate);
      if (kept.length > maxKeep) kept.length = maxKeep;
      if (kept.length === maxKeep && !preferSet) {
        boundCost = kept[maxKeep - 1].cost;
      }
    }

    function akCanActivate() {
      if (!hasAk || T_KDA === undefined || T_TD === undefined) return 0;
      return (tc[T_KDA] === minBp[T_KDA] - 1 || tc[T_TD] === minBp[T_TD] - 1) ? 1 : 0;
    }

    function prunedByCost(idx, rem, curCost) {
      if (preferSet || kept.length < maxKeep) return false;
      if (wantMaxCost) {
        return curCost + sufMaxCost[idx][rem] < boundCost;
      }
      return curCost + sufMinCost[idx][rem] > boundCost;
    }

    function dfs(idx, depth, curAct, curCost, curUnlocks) {
      nodes++;
      if (nodes > nodeLimit) return;
      if ((nodes & 2047) === 0 && kept.length > 0 && performance.now() > msDeadline) {
        nodes = nodeLimit + 1;
        return;
      }

      const rem = level - depth;
      if (rem === 0) {
        if (curAct + akCanActivate() >= target) {
          recordBoard(curCost, curUnlocks);
        }
        return;
      }
      if (nP - idx < rem) return;
      if (prunedByCost(idx, rem, curCost)) return;

      const need = target - curAct - (hasAk ? 1 : 0);
      if (need > 0) {
        const maxP = sufPips[idx][rem];
        const sup = sufSup[idx];
        let n1 = 0;
        let n2 = 0;
        let n3 = 0;
        for (let t = 0; t < T; t++) {
          const c = tc[t];
          const mb = minBp[t];
          if (c < mb) {
            const df = mb - c;
            if (sup[t] >= df) {
              if (df === 1) n1++;
              else if (df === 2) n2++;
              else n3++;
            }
          }
        }
        if (n1 + n2 + n3 < need) return;
        const u1 = need < n1 ? need : n1;
        const r1 = need - u1;
        const u2 = r1 < n2 ? r1 : n2;
        if (u1 + u2 * 2 + (r1 - u2) * 3 > maxP) return;
      }

      if (rem === 1) {
        const exactNeed = target - curAct - akCanActivate();
        let need1 = 0;
        for (let t = 0; t < T; t++) {
          if (tc[t] === minBp[t] - 1) need1 |= (1 << t);
        }
        if (exactNeed > popcount32(need1)) return;
        for (let i = idx; i < nP; i++) {
          const u = pool[i];
          const c1 = curCost + uCost[u];
          if (!preferSet && kept.length === maxKeep) {
            if (wantMaxCost ? c1 < boundCost : c1 > boundCost) continue;
          }
          const g = uIsAkali[u]
            ? ((((1 << T_KDA) & need1) || ((1 << T_TD) & need1)) ? 1 : 0)
            : popcount32(uMask[u] & need1);
          if (g >= exactNeed) {
            chosen[depth] = u;
            recordBoard(c1, curUnlocks + uUl[u]);
          }
        }
        return;
      }

      if (rem === 2) {
        const exactNeed = target - curAct - akCanActivate();
        let need1 = 0;
        let need2 = 0;
        for (let t = 0; t < T; t++) {
          const df = minBp[t] - tc[t];
          if (df === 1) need1 |= (1 << t);
          else if (df === 2) need2 |= (1 << t);
        }
        const need12 = need1 | need2;
        const cands = [];
        let akUnit = -1;
        for (let i = idx; i < nP; i++) {
          const u = pool[i];
          if (uIsAkali[u]) {
            akUnit = u;
            continue;
          }
          const m = uMask[u];
          if (exactNeed > 0 && popcount32(m & need12) + 3 < exactNeed) continue;
          cands.push(u, m);
        }
        const nc = cands.length;
        for (let a = 0; a < nc; a += 2) {
          const u1 = cands[a];
          const m1 = cands[a + 1];
          const c1 = curCost + uCost[u1];
          const ul1 = curUnlocks + uUl[u1];
          for (let b = a + 2; b < nc; b += 2) {
            const u2 = cands[b];
            const c2 = c1 + uCost[u2];
            if (!preferSet && kept.length === maxKeep) {
              if (wantMaxCost ? c2 < boundCost : c2 > boundCost) continue;
            }
            const m2 = cands[b + 1];
            const g = popcount32((m1 | m2) & need1) + popcount32((m1 & m2) & need2);
            if (g >= exactNeed) {
              chosen[depth] = u1;
              chosen[depth + 1] = u2;
              recordBoard(c2, ul1 + uUl[u2]);
            }
          }
          if (akUnit >= 0) {
            const c2 = c1 + uCost[akUnit];
            if (!preferSet && kept.length === maxKeep && (wantMaxCost ? c2 < boundCost : c2 > boundCost)) continue;
            const gainBase = popcount32(m1 & need1);
            const akHitK = ((m1 & (1 << T_KDA)) && (need2 & (1 << T_KDA))) || ((!(m1 & (1 << T_KDA))) && (need1 & (1 << T_KDA)));
            const akHitT = ((m1 & (1 << T_TD)) && (need2 & (1 << T_TD))) || ((!(m1 & (1 << T_TD))) && (need1 & (1 << T_TD)));
            if (gainBase + ((akHitK || akHitT) ? 1 : 0) >= exactNeed) {
              chosen[depth] = u1;
              chosen[depth + 1] = akUnit;
              recordBoard(c2, ul1 + uUl[akUnit]);
            }
          }
        }
        return;
      }

      const u = pool[idx];
      chosen[depth] = u;
      if (uIsAkali[u]) {
        hasAk = true;
        dfs(idx + 1, depth + 1, curAct, curCost + uCost[u], curUnlocks + uUl[u]);
        hasAk = false;
      } else {
        let na = curAct;
        const ts = uTraits[u];
        for (let k = 0; k < ts.length; k++) {
          const t = ts[k];
          tc[t]++;
          if (tc[t] === minBp[t]) na++;
        }
        dfs(idx + 1, depth + 1, na, curCost + uCost[u], curUnlocks + uUl[u]);
        for (let k = 0; k < ts.length; k++) tc[ts[k]]--;
      }
      dfs(idx + 1, depth, curAct, curCost, curUnlocks);
    }

    dfs(0, includedArr.length, initAct, initCost, initUnlocks);
    return kept;
  }

  function getCeilingSummary(opts = {}) {
    const levels = opts.levels || [7, 8, 9, 10];
    const byLevel = {};
    for (const lvl of levels) {
      const ctx = prepareContext({ ...opts, level: lvl });
      if (ctx.error) {
        byLevel[lvl] = null;
      } else {
        byLevel[lvl] = findExactMaxActive(ctx, 80);
      }
    }
    return byLevel;
  }

  function solveBestBoard(opts = {}) {
    const t0 = performance.now();
    const ctx = prepareContext(opts);
    if (ctx.error) {
      return {
        error: ctx.error,
        maxActive: 0,
        boards: [],
        ms: 0,
      };
    }

    const maxActive = opts.target ? Math.min(ctx.maxPossible, Number(opts.target)) : findExactMaxActive(ctx, 140);
    const maxBoards = Math.max(1, Number(opts.maxBoards) || 20);
    const raw = collectBoardsAtTarget(ctx, maxActive, {
      maxKeep: maxBoards,
      timeBudgetMs: Number(opts.timeBudgetMs) || 180,
    });

    const boards = raw.map((r) => hydrateBoard(r.ids, ctx.embCounts, ctx.minBp, ctx.kdaTwo, ctx.includedSet));
    const actualMax = boards.length > 0 ? boards[0].active : maxActive;

    return {
      error: null,
      level: ctx.level,
      style: ctx.style,
      maxActive: actualMax,
      reward: getRewardForTraits(actualMax),
      boards,
      ms: Math.round(performance.now() - t0),
    };
  }

  function solveEmblemChoice(opts = {}) {
    const t0 = performance.now();
    const craftFrom = opts.craftFrom || 'either';
    const baseCtx = prepareContext(opts);
    if (baseCtx.error) {
      return {
        error: baseCtx.error,
        baselineActive: 0,
        choices: [],
        ms: 0,
      };
    }

    const baselineActive = findExactMaxActive(baseCtx, 90);
    const baseEmblems = { ...(opts.emblems || {}) };

    const candidates = SET19_EMBLEMS.filter((e) => {
      if (craftFrom === 'spatula') return e.source === 'spatula';
      if (craftFrom === 'pan') return e.source === 'pan';
      if (craftFrom === 'armory') return e.source === 'armory';
      if (craftFrom === 'either') return e.source === 'spatula' || e.source === 'pan';
      return true; // 'all'
    });

    const choices = [];
    for (const emb of candidates) {
      const nextEmblems = { ...baseEmblems, [emb.trait]: (baseEmblems[emb.trait] || 0) + 1 };
      const ctx = prepareContext({ ...opts, emblems: nextEmblems });
      if (ctx.error) continue;
      const maxActive = findExactMaxActive(ctx, 60);
      const raw = collectBoardsAtTarget(ctx, maxActive, {
        maxKeep: 1,
        timeBudgetMs: 32,
        nodeLimit: 180000,
      });
      const bestBoard = raw.length > 0
        ? hydrateBoard(raw[0].ids, ctx.embCounts, ctx.minBp, ctx.kdaTwo, ctx.includedSet)
        : null;
      const unlockedKeyRungs = TRAIT_LADDER_KEY_RUNGS.filter((r) => r > baselineActive && r <= maxActive);

      choices.push({
        emblem: emb,
        maxActive,
        delta: maxActive - baselineActive,
        unlockedKeyRungs,
        reward: getRewardForTraits(maxActive),
        bestBoard,
      });
    }

    const wantMaxCost = baseCtx.wantMaxCost;
    choices.sort((a, b) => {
      if (b.maxActive !== a.maxActive) return b.maxActive - a.maxActive;
      if (b.unlockedKeyRungs.length !== a.unlockedKeyRungs.length) {
        return b.unlockedKeyRungs.length - a.unlockedKeyRungs.length;
      }
      if (a.bestBoard && b.bestBoard) {
        if (wantMaxCost && b.bestBoard.totalCost !== a.bestBoard.totalCost) {
          return b.bestBoard.totalCost - a.bestBoard.totalCost;
        }
        if (!wantMaxCost && a.bestBoard.totalCost !== b.bestBoard.totalCost) {
          return a.bestBoard.totalCost - b.bestBoard.totalCost;
        }
        if (a.bestBoard.unlockCount !== b.bestBoard.unlockCount) {
          return a.bestBoard.unlockCount - b.bestBoard.unlockCount;
        }
      }
      const srcRank = (s) => (s === 'armory' ? 1 : 0);
      if (srcRank(a.emblem.source) !== srcRank(b.emblem.source)) {
        return srcRank(a.emblem.source) - srcRank(b.emblem.source);
      }
      return a.emblem.trait.localeCompare(b.emblem.trait);
    });

    return {
      error: null,
      level: baseCtx.level,
      style: baseCtx.style,
      craftFrom,
      baselineActive,
      choices,
      ms: Math.round(performance.now() - t0),
    };
  }

  // Enumerate all subsets of `nextIds` of size `stepLevel` containing `includedSet`
  function findZeroDropSubset(nextIds, stepLevel, target, ctx) {
    const { includedArr, includedSet, embCounts, minBp, wantMaxCost } = ctx;
    if (stepLevel > nextIds.length) return null;
    const freeFromNext = nextIds.filter((u) => !includedSet.has(u));
    const needK = stepLevel - includedArr.length;
    if (needK < 0 || needK > freeFromNext.length) return null;

    let best = null;
    const picked = new Int16Array(stepLevel);
    for (let i = 0; i < includedArr.length; i++) picked[i] = includedArr[i];

    function comb(start, depth) {
      if (depth === stepLevel) {
        const act = countActiveFast(picked, embCounts, minBp);
        if (act < target) return;
        let cost = 0;
        let unlocks = 0;
        let fiveCosts = 0;
        for (let i = 0; i < stepLevel; i++) {
          const u = picked[i];
          cost += uCost[u];
          unlocks += uUl[u];
          if (uCost[u] >= 5) fiveCosts++;
        }
        if (!best || isBetterStepBoard({ act, cost, unlocks, fiveCosts }, best, target, wantMaxCost)) {
          best = { ids: Array.from(picked).sort((a, b) => a - b), act, cost, unlocks, fiveCosts, drops: 0 };
        }
        return;
      }
      const rem = stepLevel - depth;
      for (let i = start; i <= freeFromNext.length - rem; i++) {
        picked[depth] = freeFromNext[i];
        comb(i + 1, depth + 1);
      }
    }

    comb(0, includedArr.length);
    return best;
  }

  function isBetterStepBoard(a, b, target, wantMaxCost) {
    // For Rung 9 midgame board, slightly prefer boards without 5-costs when style isn't strictly expensive
    if (target <= 9 && !wantMaxCost && a.fiveCosts !== b.fiveCosts) {
      return a.fiveCosts < b.fiveCosts;
    }
    if (wantMaxCost) {
      if (a.cost !== b.cost) return a.cost > b.cost;
    } else if (a.cost !== b.cost) {
      return a.cost < b.cost;
    }
    if (a.unlocks !== b.unlocks) return a.unlocks < b.unlocks;
    return a.act > b.act;
  }

  // Exact 1-drop transition: pick (stepLevel - 1) units from nextIds (including includedSet) + 1 unit from pool \ nextIds
  function findOneDropStep(nextIds, stepLevel, target, ctx) {
    const { includedArr, includedSet, embCounts, minBp, pool, wantMaxCost } = ctx;
    const nextSet = new Set(nextIds);
    const freeFromNext = nextIds.filter((u) => !includedSet.has(u));
    const needFromNext = stepLevel - 1 - includedArr.length;
    if (needFromNext < 0 || needFromNext > freeFromNext.length) return null;

    const extras = pool.filter((u) => !nextSet.has(u));
    if (extras.length === 0) return null;

    let best = null;
    const base = new Int16Array(stepLevel);
    for (let i = 0; i < includedArr.length; i++) base[i] = includedArr[i];

    function evalWithExtra() {
      const tc = new Int8Array(embCounts);
      let hasAk = false;
      let baseCost = 0;
      let baseUnlocks = 0;
      let baseFive = 0;
      for (let i = 0; i < stepLevel - 1; i++) {
        const u = base[i];
        baseCost += uCost[u];
        baseUnlocks += uUl[u];
        if (uCost[u] >= 5) baseFive++;
        if (uIsAkali[u]) hasAk = true;
        else for (const t of uTraits[u]) tc[t]++;
      }
      let curAct = 0;
      let need1 = 0;
      for (let t = 0; t < T; t++) {
        if (tc[t] >= minBp[t]) curAct++;
        else if (tc[t] === minBp[t] - 1) need1 |= (1 << t);
      }
      const akB = hasAk && ((tc[T_KDA] === minBp[T_KDA] - 1) || (tc[T_TD] === minBp[T_TD] - 1)) ? 1 : 0;
      const need = target - curAct - akB;
      if (need > 3) return;

      for (let i = 0; i < extras.length; i++) {
        const u = extras[i];
        const g = uIsAkali[u]
          ? ((((1 << T_KDA) & need1) || ((1 << T_TD) & need1)) ? 1 : 0)
          : popcount32(uMask[u] & need1);
        if (g < need) continue;
        base[stepLevel - 1] = u;
        const act = countActiveFast(base, embCounts, minBp);
        if (act < target) continue;
        const cand = {
          act,
          cost: baseCost + uCost[u],
          unlocks: baseUnlocks + uUl[u],
          fiveCosts: baseFive + (uCost[u] >= 5 ? 1 : 0),
          drops: 1,
        };
        if (!best || isBetterStepBoard(cand, best, target, wantMaxCost)) {
          best = { ...cand, ids: Array.from(base).sort((a, b) => a - b) };
        }
      }
    }

    function comb(start, depth) {
      if (depth === stepLevel - 1) {
        evalWithExtra();
        return;
      }
      const rem = (stepLevel - 1) - depth;
      for (let i = start; i <= freeFromNext.length - rem; i++) {
        base[depth] = freeFromNext[i];
        comb(i + 1, depth + 1);
      }
    }

    comb(0, includedArr.length);
    return best;
  }

  function findStepLeadingTo(nextIds, stepLevel, target, opts) {
    const nextSet = new Set(nextIds);
    const ctx = prepareContext({ ...opts, level: stepLevel, preferIds: nextSet });
    if (ctx.error) return null;

    // 1. Try 0-drop exact subset first
    const zero = findZeroDropSubset(nextIds, stepLevel, target, ctx);
    if (zero) return { ids: zero.ids, drops: 0, ctx };

    // 2. Try 1-drop exact swap
    const one = findOneDropStep(nextIds, stepLevel, target, ctx);
    if (one) return { ids: one.ids, drops: 1, ctx };

    // 3. Fallback: branch-and-bound biased toward units in nextIds
    const fallback = collectBoardsAtTarget(ctx, target, {
      maxKeep: 8,
      timeBudgetMs: 45,
      nodeLimit: 120000,
      preferIds: nextSet,
    });
    if (fallback.length === 0) return null;
    const chosen = fallback[0];
    let drops = 0;
    for (const u of chosen.ids) {
      if (!nextSet.has(u)) drops++;
    }
    return { ids: chosen.ids, drops, ctx };
  }

  function solveTransitions(opts = {}) {
    const t0 = performance.now();
    const maxLevel = Math.max(7, Math.min(10, Number(opts.level) || 10));
    const ceilingByLevel = getCeilingSummary({ ...opts, levels: [7, 8, 9, 10] });

    const capCheckCtx = prepareContext({ ...opts, level: maxLevel });
    if (capCheckCtx.error) {
      return {
        error: capCheckCtx.error,
        maxLevel,
        ceilingByLevel,
        planRungs: [],
        routes: [],
        ms: 0,
      };
    }

    const maxActiveAtCap = ceilingByLevel[maxLevel] || 0;

    // Build ordered ladder steps for key cashout rungs (9 -> 13 -> 14) reachable by maxLevel
    const stepSpecs = [];
    for (const rung of TRAIT_LADDER_KEY_RUNGS) {
      if (rung > maxActiveAtCap) continue;
      let earliestLvl = null;
      for (let lvl = 7; lvl <= maxLevel; lvl++) {
        if (ceilingByLevel[lvl] !== null && ceilingByLevel[lvl] >= rung) {
          earliestLvl = lvl;
          break;
        }
      }
      if (earliestLvl !== null) {
        stepSpecs.push({ rung, level: earliestLvl, isKeyRung: true });
      }
    }

    // Only fall back to maxActiveAtCap if even Rung 9 isn't reachable under current constraints
    if (stepSpecs.length === 0 && maxActiveAtCap > 0) {
      stepSpecs.push({
        rung: maxActiveAtCap,
        level: maxLevel,
        isKeyRung: TRAIT_LADDER_KEY_RUNGS.includes(maxActiveAtCap),
      });
    }

    if (stepSpecs.length === 0) {
      return {
        error: null,
        maxLevel,
        ceilingByLevel,
        maxActiveAtCap,
        planRungs: [],
        routes: [],
        ms: Math.round(performance.now() - t0),
      };
    }

    const topSpec = stepSpecs[stepSpecs.length - 1];
    const topCtx = prepareContext({ ...opts, level: topSpec.level });
    const topCandidates = collectBoardsAtTarget(topCtx, topSpec.rung, {
      maxKeep: 36,
      timeBudgetMs: 140,
      nodeLimit: 280000,
    });

    const routeList = [];
    const seenRoutes = new Set();

    for (let cIdx = 0; cIdx < topCandidates.length; cIdx++) {
      const capBoardIds = topCandidates[cIdx].ids;
      const stepIds = new Array(stepSpecs.length);
      stepIds[stepSpecs.length - 1] = capBoardIds;

      let totalDrops = 0;
      let feasible = true;

      for (let s = stepSpecs.length - 2; s >= 0; s--) {
        const res = findStepLeadingTo(stepIds[s + 1], stepSpecs[s].level, stepSpecs[s].rung, opts);
        if (!res) {
          feasible = false;
          break;
        }
        stepIds[s] = res.ids;
        totalDrops += res.drops;
      }

      if (!feasible) continue;

      const routeKey = stepIds.map((arr) => arr.join(',')).join('|');
      if (seenRoutes.has(routeKey)) continue;
      seenRoutes.add(routeKey);

      const steps = [];
      let sumCost = 0;
      let totalAdds = 0;
      for (let s = 0; s < stepSpecs.length; s++) {
        const board = hydrateBoard(stepIds[s], topCtx.embCounts, topCtx.minBp, topCtx.kdaTwo, topCtx.includedSet);
        sumCost += board.totalCost;
        let diff = null;
        if (s > 0) {
          const prevSet = new Set(steps[s - 1].board.units);
          const curSet = new Set(board.units);
          const keptUnits = board.units.filter((u) => prevSet.has(u));
          const addedUnits = board.units.filter((u) => !prevSet.has(u));
          const droppedUnits = steps[s - 1].board.units.filter((u) => !curSet.has(u));
          totalAdds += addedUnits.length;
          diff = {
            kept: keptUnits,
            added: addedUnits,
            dropped: droppedUnits,
            sameBoard: addedUnits.length === 0 && droppedUnits.length === 0,
          };
        }
        steps.push({
          rung: stepSpecs[s].rung,
          level: stepSpecs[s].level,
          isKeyRung: stepSpecs[s].isKeyRung,
          reward: getExactRungReward(stepSpecs[s].rung) || getRewardForTraits(board.active),
          board,
          diff,
        });
      }

      const capBoard = steps[steps.length - 1].board;
      routeList.push({
        steps,
        totalDrops,
        totalAdds,
        capActive: capBoard.active,
        capCost: capBoard.totalCost,
        capUnlocks: capBoard.unlockCount,
        sumCost,
      });
    }

    const wantMaxCost = topCtx.wantMaxCost;
    routeList.sort((a, b) => {
      if (a.totalDrops !== b.totalDrops) return a.totalDrops - b.totalDrops;
      if (b.capActive !== a.capActive) return b.capActive - a.capActive;
      if (wantMaxCost) {
        if (b.capCost !== a.capCost) return b.capCost - a.capCost;
      } else if (a.capCost !== b.capCost) {
        return a.capCost - b.capCost;
      }
      if (a.capUnlocks !== b.capUnlocks) return a.capUnlocks - b.capUnlocks;
      return wantMaxCost ? (b.sumCost - a.sumCost) : (a.sumCost - b.sumCost);
    });

    // Keep top diverse routes (distinct cap boards)
    const diverseRoutes = [];
    const seenCap = new Set();
    for (const rt of routeList) {
      const capKey = rt.steps[rt.steps.length - 1].board.ids.join(',');
      if (seenCap.has(capKey)) continue;
      seenCap.add(capKey);
      diverseRoutes.push(rt);
      if (diverseRoutes.length >= 6) break;
    }

    return {
      error: null,
      maxLevel,
      style: topCtx.style,
      ceilingByLevel,
      maxActiveAtCap,
      planRungs: stepSpecs,
      routes: diverseRoutes,
      ms: Math.round(performance.now() - t0),
    };
  }

  return {
    champs,
    traitNames,
    getCeilingSummary,
    solveBestBoard,
    solveEmblemChoice,
    solveTransitions,
  };
}
