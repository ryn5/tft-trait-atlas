import { highestBreakpoint, popcount32, resolveAkaliTraitId } from './traits.js';

export function createSmeechSolver(data) {
  const EXCLUDED = new Set(['Smeech', 'Sona', 'Baron Nashor']);
  const traitNames = Object.keys(data.traits).sort();
  const T = traitNames.length;
  const tId = new Map(traitNames.map((t, i) => [t, i]));
  const baseMinBp = new Int8Array(traitNames.map(t => data.traits[t].bp[0]));
  const tBps = traitNames.map(t => data.traits[t].bp);
  const T_KDA = tId.get('K/DA');
  const T_TD = tId.get('True Damage');

  const champs = Object.keys(data.champs).filter(n => !EXCLUDED.has(n)).sort((a, b) => {
    const ca = data.champs[a].c, cb = data.champs[b].c;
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


  function solve(availNames, opts = {}) {
    const t0 = performance.now();
    const L = Math.max(8, Math.min(10, Number(opts.level) || 9));
    const target = Math.max(1, Number(opts.target) || 9);
    const kdaTwo = opts.kdaTwo === undefined ? true : !!opts.kdaTwo;
    const emblems = opts.emblems || {};
    const maxBoards = Number(opts.maxBoards) || 300;
    const timeBudgetMs = Number(opts.timeBudgetMs) || 180;

    const minBp = new Int8Array(baseMinBp);
    if (kdaTwo && T_KDA !== undefined) minBp[T_KDA] = 2;
    let bp1Mask = 0;
    for (let t = 0; t < T; t++) if (minBp[t] === 1) bp1Mask |= (1 << t);

    const embCounts = new Int8Array(T);
    for (const [tName, cnt] of Object.entries(emblems)) {
      const tid = tId.get(tName);
      if (tid !== undefined && cnt > 0) embCounts[tid] = Math.min(3, cnt | 0);
    }

    const availSet = new Set();
    for (const n of availNames || []) {
      if (nameToId.has(n)) availSet.add(nameToId.get(n));
    }

    const pinnedArr = [];
    const pinnedSet = new Set();
    for (const n of opts.pinned || []) {
      const id = nameToId.get(n);
      if (id !== undefined && availSet.has(id) && !pinnedSet.has(id)) {
        pinnedSet.add(id);
        pinnedArr.push(id);
      }
    }
    if (pinnedArr.length > L) {
      return {
        error: `You pinned ${pinnedArr.length} units, which exceeds Level ${L} board size. Unpin ${pinnedArr.length - L} ${pinnedArr.length - L === 1 ? 'unit' : 'units'} or switch to a higher level.`,
        results: [],
        countByM: new Array(L + 1).fill(0),
        minMissing: null,
        lookForSummary: [],
        ms: 0,
      };
    }

    const availFree = Array.from(availSet).filter(u => !pinnedSet.has(u));
    const availTraitFreq = new Int8Array(T);
    for (let t = 0; t < T; t++) availTraitFreq[t] = embCounts[t];
    for (const u of availSet) {
      if (uIsAkali[u]) { availTraitFreq[T_KDA]++; availTraitFreq[T_TD]++; }
      else for (const t of uTraits[u]) availTraitFreq[t]++;
    }

    // Order A so high-pip, bp1, and overlapping units are explored first
    const A = [...availFree].sort((a, b) => {
      const ovA = uTraits[a].reduce((s, t) => s + (availTraitFreq[t] >= minBp[t] ? 3 : availTraitFreq[t]), 0);
      const ovB = uTraits[b].reduce((s, t) => s + (availTraitFreq[t] >= minBp[t] ? 3 : availTraitFreq[t]), 0);
      const sa = uPips[a] * 22 + ((uMask[a] & bp1Mask) ? 18 : 0) + ovA * 3 + uCost[a];
      const sb = uPips[b] * 22 + ((uMask[b] & bp1Mask) ? 18 : 0) + ovB * 3 + uCost[b];
      return sb - sa;
    });

    // Build missing candidate pool M (always shop-ready non-unlock units)
    const M = [];
    for (let i = 0; i < N; i++) {
      if (availSet.has(i)) continue;
      if (uPips[i] === 0 && !uIsAkali[i]) continue;
      if (uUl[i]) continue;
      M.push(i);
    }
    M.sort((a, b) => {
      const ovA = uTraits[a].reduce((s, t) => s + (availTraitFreq[t] > 0 ? 4 : 0), 0);
      const ovB = uTraits[b].reduce((s, t) => s + (availTraitFreq[t] > 0 ? 4 : 0), 0);
      const sa = ((uMask[a] & bp1Mask) ? 26 : 0) + uPips[a] * 18 + ovA * 2 - uCost[a] * 2;
      const sb = ((uMask[b] & bp1Mask) ? 26 : 0) + uPips[b] * 18 + ovB * 2 - uCost[b] * 2;
      return sb - sa;
    });

    // Cheapest-first missing ordering for m=1 and m=2 exact completers
    const MByCost = [...M].sort((a, b) =>
      (uCost[a] - uCost[b]) ||
      ((uMask[b] & bp1Mask) ? 1 : 0) - ((uMask[a] & bp1Mask) ? 1 : 0) ||
      (uPips[b] - uPips[a])
    );

    const nA = A.length;
    const nM = M.length;
    const nPin = pinnedArr.length;
    const slotsLeft = L - nPin;

    // Suffix tables for tight O(T) pip upper-bound pruning
    const mPipsSorted = M.map(u => uPips[u]).sort((a, b) => b - a);
    const maxPipsM = new Int8Array(L + 1);
    for (let r = 1; r <= L && r <= mPipsSorted.length; r++) maxPipsM[r] = maxPipsM[r - 1] + mPipsSorted[r - 1];
    const totalTCM = new Int8Array(T);
    for (const u of M) {
      if (uIsAkali[u]) { totalTCM[T_KDA]++; totalTCM[T_TD]++; }
      else for (const t of uTraits[u]) totalTCM[t]++;
    }

    const sufPipsA = Array.from({ length: nA + 1 }, () => new Int8Array(L + 1));
    const sufTCA = Array.from({ length: nA + 1 }, () => new Int8Array(T));
    for (let i = nA - 1; i >= 0; i--) {
      const u = A[i];
      for (let t = 0; t < T; t++) sufTCA[i][t] = sufTCA[i + 1][t];
      if (uIsAkali[u]) { sufTCA[i][T_KDA]++; sufTCA[i][T_TD]++; }
      else for (const t of uTraits[u]) sufTCA[i][t]++;
      const arr = [];
      for (let j = i; j < nA; j++) arr.push(uPips[A[j]]);
      arr.sort((a, b) => b - a);
      let s = 0;
      for (let r = 1; r <= L && r <= arr.length; r++) { s += arr[r - 1]; sufPipsA[i][r] = s; }
    }

    const sufPipsM = Array.from({ length: nM + 1 }, () => new Int8Array(L + 1));
    const sufTCM = Array.from({ length: nM + 1 }, () => new Int8Array(T));
    for (let i = nM - 1; i >= 0; i--) {
      const u = M[i];
      for (let t = 0; t < T; t++) sufTCM[i][t] = sufTCM[i + 1][t];
      if (uIsAkali[u]) { sufTCM[i][T_KDA]++; sufTCM[i][T_TD]++; }
      else for (const t of uTraits[u]) sufTCM[i][t]++;
      const arr = [];
      for (let j = i; j < nM; j++) arr.push(uPips[M[j]]);
      arr.sort((a, b) => b - a);
      let s = 0;
      for (let r = 1; r <= L && r <= arr.length; r++) { s += arr[r - 1]; sufPipsM[i][r] = s; }
    }

    const seenBoards = new Set();
    const rawResults = [];
    const flexBases = []; // { set, act, m } to avoid redundant supersets when nA < L
    const countByM = new Array(L + 1).fill(0);
    let minMFound = 99;

    function evaluateAndAdd(boardSlice, mCount, flexSlots) {
      const sorted = [...boardSlice].sort((a, b) => a - b);
      const key = sorted.join(',');
      if (seenBoards.has(key)) return false;

      // Exact trait verification (including emblems, K/DA star rule, Akali dynamic trait)
      const checkTc = new Int8Array(embCounts);
      let hasAk = false;
      for (let i = 0; i < sorted.length; i++) {
        const u = sorted[i];
        if (uIsAkali[u]) { hasAk = true; continue; }
        const ts = uTraits[u];
        for (let j = 0; j < ts.length; j++) checkTc[ts[j]]++;
      }
      let akTrait = -1;
      if (hasAk) {
        akTrait = resolveAkaliTraitId(T_KDA, T_TD, checkTc[T_KDA], checkTc[T_TD], minBp[T_KDA], minBp[T_TD]);
        checkTc[akTrait]++;
      }
      let activeCnt = 0;
      for (let t = 0; t < T; t++) if (checkTc[t] >= minBp[t]) activeCnt++;
      if (activeCnt < target) return false;

      // Skip strictly redundant higher-m supersets of an already-valid flex-slot solution
      if (flexBases.length > 0 && mCount > 0) {
        const curSet = new Set(sorted);
        for (let f = 0; f < flexBases.length; f++) {
          const fb = flexBases[f];
          if (mCount > fb.m && activeCnt <= fb.act) {
            let isSup = true;
            for (const bu of fb.arr) { if (!curSet.has(bu)) { isSup = false; break; } }
            if (isSup) return false;
          }
        }
      }

      seenBoards.add(key);
      if (flexSlots > 0) flexBases.push({ arr: sorted, act: activeCnt, m: mCount });

      let mCost = 0, mMaxCost = 0, availCostSum = 0, deadPips = 0;
      for (let i = 0; i < sorted.length; i++) {
        const u = sorted[i];
        if (!availSet.has(u)) {
          mCost += uCost[u];
          if (uCost[u] > mMaxCost) mMaxCost = uCost[u];
        } else {
          availCostSum += uCost[u];
        }
      }
      for (let t = 0; t < T; t++) {
        if (checkTc[t] > 0 && checkTc[t] < minBp[t]) deadPips += checkTc[t];
      }

      rawResults.push({
        ids: sorted,
        missing: mCount,
        flexSlots,
        active: activeCnt,
        mCost,
        mMaxCost,
        availCostSum,
        deadPips,
        akTrait,
      });
      countByM[mCount]++;
      if (mCount < minMFound) minMFound = mCount;
      return true;
    }

    function minPipsForNeed(tc, need, availTC, extraTC) {
      let n1 = 0, n2 = 0, n3 = 0;
      for (let t = 0; t < T; t++) {
        const c = tc[t], mb = minBp[t];
        if (c < mb) {
          const nd = mb - c;
          const sup = (availTC ? availTC[t] : 0) + (extraTC ? extraTC[t] : 0);
          if (sup >= nd) {
            if (nd === 1) n1++;
            else if (nd === 2) n2++;
            else n3++;
          }
        }
      }
      if (n1 + n2 + n3 < need) return 999;
      const u1 = need < n1 ? need : n1;
      const r1 = need - u1;
      const u2 = r1 < n2 ? r1 : n2;
      const u3 = r1 - u2;
      return u1 + u2 * 2 + u3 * 3;
    }

    function searchExactM(m, collectCap, nodeLimit, msDeadline) {
      const kFreeA = Math.min(nA, slotsLeft - m);
      if (kFreeA < 0 || m > nM) return;
      const flexSlots = slotsLeft - m - kFreeA;
      const boardLen = nPin + kFreeA + m;
      const baseDepth = nPin + kFreeA;

      const tc = new Int8Array(embCounts);
      let initAct = 0;
      for (let t = 0; t < T; t++) if (tc[t] >= minBp[t]) initAct++;
      const chosen = new Int16Array(boardLen);
      let initHasAkali = false;
      for (let i = 0; i < nPin; i++) {
        const u = pinnedArr[i];
        chosen[i] = u;
        if (uIsAkali[u]) initHasAkali = true;
        else {
          for (const t of uTraits[u]) {
            tc[t]++;
            if (tc[t] === minBp[t]) initAct++;
          }
        }
      }

      let nodes = 0;
      let foundThisM = 0;
      let hasAkaliA = initHasAkali;

      function completeM2(depth, curAct, mStart, perBaseCap) {
        const akBonus = hasAkaliA ? (
          ((tc[T_KDA] + 1 >= minBp[T_KDA] && tc[T_KDA] < minBp[T_KDA]) ||
           (tc[T_TD] + 1 >= minBp[T_TD] && tc[T_TD] < minBp[T_TD])) ? 1 : 0
        ) : 0;
        const effAct = curAct + akBonus;
        const need = target - effAct;
        // If we already hit target without these missing units and still have spare A units, skip
        if (need <= 0 && kFreeA < nA) return;
        if (need > maxPipsM[2]) return;

        let need1Mask = 0, need2Mask = 0, n1 = 0, n2 = 0;
        for (let t = 0; t < T; t++) {
          const diff = minBp[t] - tc[t];
          if (diff === 1) { need1Mask |= (1 << t); n1++; }
          else if (diff === 2) { need2Mask |= (1 << t); n2++; }
        }
        if (need > 0) {
          if (n1 + n2 < need) return;
          const u1n = need < n1 ? need : n1;
          if (u1n + (need - u1n) * 2 > maxPipsM[2]) return;
        }

        const activePool = (mStart === 0) ? MByCost : M;
        const cands = [];
        for (let i = mStart; i < activePool.length; i++) {
          const u = activePool[i];
          if (uIsAkali[u]) continue;
          const um = uMask[u];
          const g1 = popcount32(um & need1Mask);
          const p2 = popcount32(um & need2Mask);
          if (need > 0 && g1 + p2 + 3 < need) continue;
          cands.push(u, um);
        }
        const nc = cands.length;
        for (let i = 0; i < nc && perBaseCap.cnt < perBaseCap.max && foundThisM < collectCap; i += 2) {
          const u1 = cands[i], m1 = cands[i + 1];
          for (let j = i + 2; j < nc && perBaseCap.cnt < perBaseCap.max && foundThisM < collectCap; j += 2) {
            const u2 = cands[j], m2 = cands[j + 1];
            const g = popcount32((m1 | m2) & need1Mask) + popcount32((m1 & m2) & need2Mask);
            if (g >= need) {
              chosen[depth] = u1;
              chosen[depth + 1] = u2;
              if (evaluateAndAdd(chosen, m, flexSlots)) { foundThisM++; perBaseCap.cnt++; }
            }
          }
        }
      }

      function completeM(depth, curAct, mRem, mIdx, perBaseCap) {
        nodes++;
        if (foundThisM >= collectCap || nodes > nodeLimit || perBaseCap.cnt >= perBaseCap.max) return;
        if ((nodes & 1023) === 0 && performance.now() > msDeadline) { nodes = nodeLimit + 1; return; }

        const akBonus = hasAkaliA ? (
          ((tc[T_KDA] + 1 >= minBp[T_KDA] && tc[T_KDA] < minBp[T_KDA]) ||
           (tc[T_TD] + 1 >= minBp[T_TD] && tc[T_TD] < minBp[T_TD])) ? 1 : 0
        ) : 0;
        const effAct = curAct + akBonus;

        if (mRem === 0) {
          if (effAct >= target) {
            if (evaluateAndAdd(chosen, m, flexSlots)) { foundThisM++; perBaseCap.cnt++; }
          }
          return;
        }
        if (mRem === 1) {
          const need = target - effAct;
          if (need <= 0 && kFreeA < nA) return;
          if (need > maxPipsM[1]) return;
          let need1Mask = 0;
          for (let t = 0; t < T; t++) if (tc[t] === minBp[t] - 1) need1Mask |= (1 << t);
          if (need > popcount32(need1Mask)) return;
          const limitAdd = need <= 0 ? 3 : perBaseCap.max;
          let added = 0;
          for (let i = 0; i < MByCost.length && added < limitAdd && perBaseCap.cnt < perBaseCap.max && foundThisM < collectCap; i++) {
            const u = MByCost[i];
            const g = uIsAkali[u]
              ? ((((1 << T_KDA) & need1Mask) || ((1 << T_TD) & need1Mask)) ? 1 : 0)
              : popcount32(uMask[u] & need1Mask);
            if (g >= need) {
              chosen[depth] = u;
              if (evaluateAndAdd(chosen, m, flexSlots)) { foundThisM++; perBaseCap.cnt++; added++; }
            }
          }
          return;
        }
        if (mRem === 2) {
          completeM2(depth, curAct, m === 2 ? 0 : mIdx, perBaseCap);
          return;
        }

        if (nM - mIdx < mRem) return;
        const need = target - effAct;
        if (need <= 0 && kFreeA < nA) return;

        let need1Mask = 0, need2Mask = 0, n1 = 0, n2 = 0, n3 = 0;
        if (need > 0) {
          const stc = sufTCM[mIdx];
          for (let t = 0; t < T; t++) {
            const c = tc[t], mb = minBp[t];
            if (c < mb) {
              const nd = mb - c;
              if (stc[t] >= nd) {
                if (nd === 1) { need1Mask |= (1 << t); n1++; }
                else if (nd === 2) { need2Mask |= (1 << t); n2++; }
                else n3++;
              }
            }
          }
          if (n1 + n2 + n3 < need) return;
          const u1 = need < n1 ? need : n1;
          const r1 = need - u1;
          const u2 = r1 < n2 ? r1 : n2;
          const u3 = r1 - u2;
          if (u1 + u2 * 2 + u3 * 3 > sufPipsM[mIdx][mRem]) return;
        }

        const maxI = nM - mRem;
        const idxList = [];
        for (let i = mIdx; i <= maxI; i++) {
          const u = M[i];
          if (uIsAkali[u]) continue;
          const um = uMask[u];
          const g1 = popcount32(um & need1Mask);
          const g2 = popcount32(um & need2Mask);
          if (need > 0) {
            const needAfter = need - g1;
            if (needAfter > 0) {
              const maxPAfter = sufPipsM[i + 1][mRem - 1];
              const n1After = n1 - g1 + g2;
              const u1a = needAfter < n1After ? needAfter : n1After;
              const r1a = needAfter - u1a;
              if (u1a + r1a * 2 > maxPAfter) continue;
            }
          }
          idxList.push([i, g1 * 12 + g2 * 5 + uPips[u] * 3 - uCost[u]]);
        }
        idxList.sort((a, b) => b[1] - a[1]);

        for (let p = 0; p < idxList.length && foundThisM < collectCap && perBaseCap.cnt < perBaseCap.max && nodes <= nodeLimit; p++) {
          const i = idxList[p][0];
          const u = M[i];
          chosen[depth] = u;
          let newAct = curAct;
          const ts = uTraits[u];
          for (let k = 0; k < ts.length; k++) {
            const t = ts[k];
            tc[t]++;
            if (tc[t] === minBp[t]) newAct++;
          }
          completeM(depth + 1, newAct, mRem - 1, i + 1, perBaseCap);
          for (let k = 0; k < ts.length; k++) tc[ts[k]]--;
        }
      }

      function dfsA(idx, depth, curAct) {
        nodes++;
        if (foundThisM >= collectCap || nodes > nodeLimit) return;
        if ((nodes & 1023) === 0 && performance.now() > msDeadline) { nodes = nodeLimit + 1; return; }

        if (depth === baseDepth) {
          const akBonus = hasAkaliA ? 1 : 0;
          const need = target - curAct - akBonus;
          if (need > 0 && m > 0) {
            if (minPipsForNeed(tc, need, totalTCM, null) > maxPipsM[m]) return;
          }
          const perMax = (kFreeA === 0 || kFreeA === nA)
            ? collectCap
            : (m === 0 ? 1 : (m === 1 ? 8 : (m === 2 ? 5 : 6)));
          completeM(depth, curAct, m, 0, { cnt: 0, max: perMax });
          return;
        }

        const remA = baseDepth - depth;
        if (nA - idx < remA) return;

        const needAct = target - curAct - (hasAkaliA ? 1 : 0);
        if (needAct > 0) {
          const maxP = sufPipsA[idx][remA] + maxPipsM[m];
          if (minPipsForNeed(tc, needAct, sufTCA[idx], totalTCM) > maxP) return;
        }

        const u = A[idx];
        chosen[depth] = u;
        if (uIsAkali[u]) {
          hasAkaliA = true;
          dfsA(idx + 1, depth + 1, curAct);
          hasAkaliA = false;
        } else {
          let newAct = curAct;
          const ts = uTraits[u];
          for (let k = 0; k < ts.length; k++) {
            const t = ts[k];
            tc[t]++;
            if (tc[t] === minBp[t]) newAct++;
          }
          dfsA(idx + 1, depth + 1, newAct);
          for (let k = 0; k < ts.length; k++) tc[ts[k]]--;
        }
        dfsA(idx + 1, depth, curAct);
      }

      dfsA(0, nPin, initAct);
    }

    for (let m = 0; m <= slotsLeft; m++) {
      const elapsed = performance.now() - t0;
      if (rawResults.length >= maxBoards && m > minMFound + 1) break;
      if (elapsed > timeBudgetMs && rawResults.length >= 80) break;
      const isZeroAvail = (nA === 0 && nPin === 0);
      const mBudgetMs = isZeroAvail ? 140 : (minMFound === 99 ? 95 : (m === minMFound ? 70 : 45));
      const cap = (m <= minMFound) ? 450 : 220;
      const nLim = m <= 2 ? 280000 : 140000;
      searchExactM(m, cap, nLim, performance.now() + mBudgetMs);
      if (rawResults.length >= maxBoards && m > minMFound) break;
    }

    // Strict ordering: fewest unavailable units first, then shop-ready, cheapest missing, most active traits
    rawResults.sort((a, b) =>
      (a.missing - b.missing) ||
      (a.mMaxCost - b.mMaxCost) ||
      (a.mCost - b.mCost) ||
      (b.active - a.active) ||
      (b.flexSlots - a.flexSlots) ||
      (b.availCostSum - a.availCostSum) ||
      (a.deadPips - b.deadPips)
    );

    const topRaw = rawResults.slice(0, maxBoards);

    // Compute missing-unit frequency across the best (minMissing) tier for quick-look-for strip
    const lookForMap = new Map();
    if (minMFound >= 1 && minMFound < 99) {
      for (const r of topRaw) {
        if (r.missing !== minMFound) break;
        for (const u of r.ids) {
          if (!availSet.has(u)) {
            lookForMap.set(u, (lookForMap.get(u) || 0) + 1);
          }
        }
      }
    }
    const lookForSummary = Array.from(lookForMap.entries())
      .map(([u, count]) => ({ name: champs[u], cost: uCost[u], count }))
      .sort((a, b) => (b.count - a.count) || (a.cost - b.cost) || a.name.localeCompare(b.name))
      .slice(0, 14);

    // Hydrate board objects for fast rendering
    const hydrated = topRaw.map(r => {
      const checkTc = new Int8Array(embCounts);
      const ownedTc = new Int8Array(embCounts);
      const availUnits = [];
      const missingUnits = [];
      let ownedHasAkali = false;

      for (const u of r.ids) {
        const name = champs[u];
        const isOwned = availSet.has(u);
        if (isOwned) availUnits.push(name);
        else missingUnits.push(name);
        if (uIsAkali[u]) {
          if (r.akTrait >= 0) checkTc[r.akTrait]++;
          if (isOwned) ownedHasAkali = true;
        } else {
          for (const t of uTraits[u]) {
            checkTc[t]++;
            if (isOwned) ownedTc[t]++;
          }
        }
      }
      if (ownedHasAkali) {
        const ownedAkTrait = resolveAkaliTraitId(T_KDA, T_TD, ownedTc[T_KDA], ownedTc[T_TD], minBp[T_KDA], minBp[T_TD]);
        ownedTc[ownedAkTrait]++;
      }
      let ownedActive = 0;
      for (let t = 0; t < T; t++) {
        if (ownedTc[t] >= minBp[t]) ownedActive++;
      }

      availUnits.sort((a, b) => {
        const pa = pinnedSet.has(nameToId.get(a)) ? 1 : 0;
        const pb = pinnedSet.has(nameToId.get(b)) ? 1 : 0;
        if (pa !== pb) return pb - pa;
        const ca = data.champs[a].c, cb = data.champs[b].c;
        return ca !== cb ? cb - ca : a.localeCompare(b);
      });
      missingUnits.sort((a, b) => {
        const ca = data.champs[a].c, cb = data.champs[b].c;
        return ca !== cb ? ca - cb : a.localeCompare(b);
      });

      const activeTraits = [];
      for (let t = 0; t < T; t++) {
        const cnt = checkTc[t];
        if (cnt === 0) continue;
        const mb = minBp[t];
        if (cnt >= mb) {
          let bp = highestBreakpoint(tBps[t], cnt, mb);
          if (kdaTwo && t === T_KDA && cnt === 2) bp = 2;
          const ownedCnt = ownedTc[t];
          const isOwnedActive = ownedCnt >= mb;
          let ownedBp = isOwnedActive ? highestBreakpoint(tBps[t], ownedCnt, mb) : 0;
          if (kdaTwo && t === T_KDA && ownedCnt === 2) ownedBp = 2;
          activeTraits.push({
            t: traitNames[t],
            bp,
            cnt,
            minBp: mb,
            ownedCnt,
            ownedBp,
            isOwnedActive,
            isBp1: baseMinBp[t] === 1,
            isKdaStar: (kdaTwo && t === T_KDA && cnt === 2),
            isOwnedKdaStar: (kdaTwo && t === T_KDA && ownedCnt === 2),
            fromEmblem: embCounts[t] > 0,
          });
        }
      }
      activeTraits.sort((a, b) =>
        (Number(b.isOwnedActive) - Number(a.isOwnedActive)) ||
        (a.isBp1 - b.isBp1) ||
        (b.ownedBp - a.ownedBp) ||
        (b.ownedCnt - a.ownedCnt) ||
        (b.bp - a.bp) ||
        a.t.localeCompare(b.t)
      );

      return {
        availUnits,
        missingUnits,
        flexSlots: r.flexSlots,
        missing: r.missing,
        active: r.active,
        ownedActive,
        mCost: r.mCost,
        mMaxCost: r.mMaxCost,
        deadPips: r.deadPips,
        activeTraits,
      };
    });

    // Recompute countByM on the returned list so tier pills match displayed boards accurately
    const shownCountByM = new Array(L + 1).fill(0);
    for (const h of hydrated) shownCountByM[h.missing]++;

    return {
      error: null,
      results: hydrated,
      countByM: shownCountByM,
      totalFound: rawResults.length,
      minMissing: minMFound < 99 ? minMFound : null,
      lookForSummary,
      ms: Math.round(performance.now() - t0),
    };
  }

  return { solve, champs, traitNames };
}
