import { highestBreakpoint, isSplashOneTrait, jaccardBigIntMask, resolveAkaliTraitId } from './traits.js';

export function createFourCostSolver(data, cfg = {}) {
  const isSet19 = cfg.setNum === 19 || cfg.setNum === undefined;
  const hasUnlocks = cfg.hasUnlocks !== undefined ? cfg.hasUnlocks : isSet19;
  const EXCLUDED = new Set(cfg.excluded || (isSet19 ? ['Sona', 'Baron Nashor', 'Seraphine', 'Rakan', 'Smeech'] : []));
  const poolNames = Object.keys(data.champs).filter(u => !EXCLUDED.has(u));
  const N = poolNames.length;
  const nameToId = new Map();
  poolNames.forEach((n, i) => nameToId.set(n, i));

  const coreTraitNames = Object.keys(data.traits);
  const T = coreTraitNames.length;
  const ALL_TRAITS = coreTraitNames.concat(data.singletons);
  const traitToId = new Map();
  ALL_TRAITS.forEach((t, i) => traitToId.set(t, i));

  const tBps = coreTraitNames.map(t => data.traits[t].bp);
  const tIsFront = coreTraitNames.map(t => data.traits[t].fr ? 1 : 0);
  const tIsSplash1 = coreTraitNames.map(t => (isSplashOneTrait(data.traits[t].bp) ? 1 : 0));
  const tMaxBp = coreTraitNames.map(t => data.traits[t].bp[data.traits[t].bp.length - 1]);

  // True teamwide aura traits (still benefit the whole board even without a 4c/5c holder)
  const TEAMWIDE_SET = new Set(cfg.teamwide || (isSet19 ? ['Jazz', 'Prodigy', 'Manager'] : []));
  const tIsTeamwide = coreTraitNames.map(t => TEAMWIDE_SET.has(t) ? 1 : 0);

  // Dedicated 3c/4c/5c tanks derived from official Riot Tank role metadata (separates true tanks from melee fighters)
  const TRUE_TANKS = new Set(cfg.trueTanks || data.trueTanks || []);

  const T_KDA = traitToId.get('K/DA');
  const T_TD = traitToId.get('True Damage');
  const T_FREE = traitToId.get('Freestyle');
  const T_HYP = traitToId.get('Hyperpop');
  const T_BPOP = traitToId.get('Beach Pop');
  const T_CLASS = traitToId.get('Classical');
  const T_REN = traitToId.get('Renegade');
  const T_TRICK = traitToId.get('Trickshot');
  const T_HS = traitToId.get('Heartsteel');
  const T_PROD = traitToId.get('Prodigy');
  const T_IS = traitToId.get('Ionic Spark');
  const T_HIT = traitToId.get('Hitmaker');
  const T_PENTA = traitToId.get('Pentakill');
  const T_SWIFT = traitToId.get('Swiftstriker');
  const T_ROCK = traitToId.get('Rock');
  const T_SLAY = traitToId.get('Slayer');
  const T_JUGG = traitToId.get('Juggernaut');

  const U_ZIGGS = nameToId.get('Ziggs');
  const U_KOBUKO = nameToId.get('Kobuko');
  const U_LULU = nameToId.get('Lulu');
  const U_TRIST = nameToId.get('Tristana');
  const U_TEEMO = nameToId.get('Teemo');
  const U_ASHE = nameToId.get('Ashe');
  const U_SAMIRA = nameToId.get('Samira');
  const U_TIBBERS = nameToId.get('Tibbers');
  const U_ANNIE = nameToId.get('Annie');
  const U_EVE = nameToId.get('Evelynn');
  const U_ALISTAR = nameToId.get('Alistar');
  const U_ALUNE = nameToId.get('Alune');
  const U_JINX = nameToId.get('Jinx');
  const U_KAYLE = nameToId.get('Kayle');
  const U_THRESH = nameToId.get('Thresh');
  const U_VAYNE = nameToId.get('Vayne');
  const U_WUKONG = nameToId.get('Wukong');
  const U_XAYAH = nameToId.get('Xayah');
  const U_YASUO = nameToId.get('Yasuo');
  const U_ZAC = nameToId.get('Zac');
  const U_AKALI = nameToId.get('Akali');
  const U_APHELIOS = nameToId.get('Aphelios');
  const U_YONE = nameToId.get('Yone');
  const U_GWEN = nameToId.get('Gwen');
  const U_JANNA = nameToId.get('Janna');
  const U_LEESIN = nameToId.get('Lee Sin');
  const U_MORDE = nameToId.get('Mordekaiser');
  const U_PYKE = nameToId.get('Pyke');
  const U_TALIYAH = nameToId.get('Taliyah');
  const U_VLAD = nameToId.get('Vladimir');

  const uCost = new Uint8Array(N);
  const uFront = new Uint8Array(N);
  const uTrueTank = new Uint8Array(N);
  const uCarry = new Uint8Array(N);
  const uGlue3 = new Uint8Array(N);
  const uHasUl = new Uint8Array(N);
  const uIsAkali = new Uint8Array(N);
  const uHasSing = new Uint8Array(N);
  const uCoreTraits = new Array(N);
  const uAllTraits = new Array(N);
  const uMask = new Array(N);
  const uUlCond = new Array(N);
  const traitUnits = Array.from({ length: T }, () => []);
  const highValueSeedUnits = [];

  for (let i = 0; i < N; i++) {
    const name = poolNames[i];
    const info = data.champs[name];
    uCost[i] = info.c;
    uFront[i] = info.f ? 1 : 0;
    uTrueTank[i] = TRUE_TANKS.has(name) ? 1 : 0;
    uCarry[i] = info.k ? 1 : 0;
    uGlue3[i] = info.g3 ? 1 : 0;
    uHasUl[i] = info.ul ? 1 : 0;
    uUlCond[i] = info.ul || '';
    uIsAkali[i] = info.dyn === 'akali' ? 1 : 0;
    uMask[i] = 1n << BigInt(i);

    const cts = [];
    const ats = [];
    let sing = 0;
    for (const t of info.t) {
      const tid = traitToId.get(t);
      if (tid === undefined) continue;
      ats.push(tid);
      if (tid < T) cts.push(tid);
      else sing = 1;
    }
    uCoreTraits[i] = cts;
    uAllTraits[i] = ats;
    uHasSing[i] = sing;

    if (uIsAkali[i]) {
      traitUnits[T_KDA].push(i);
      traitUnits[T_TD].push(i);
    } else {
      for (const tid of cts) traitUnits[tid].push(i);
    }
    if (uCost[i] >= 3) highValueSeedUnits.push(i);
  }

  const tc = new Int8Array(ALL_TRAITS.length);
  const tcNat = new Int8Array(ALL_TRAITS.length);
  const tcHigh = new Int8Array(T);
  const tc4c = new Int8Array(T);
  const tcMid = new Int8Array(T);
  const tBpHit = new Int8Array(T);
  const candSeen = new Uint8Array(N);
  // Balanced unit-quality curve (at Lv 8, 1-star 5-costs use 5.2 in scoreFast so 2-star 4c outranks 1-star 5c)
  const COST_BONUS = [0, -3.0, -0.5, 4.0, 7.0, 10.5, 10.5, 12.5];

  function buildEmblemInfo(emblems) {
    const counts = new Int8Array(T);
    const activeIds = [];
    let total = 0;
    if (Array.isArray(emblems)) {
      for (const tName of emblems) {
        const tid = traitToId.get(tName);
        if (tid === undefined || tid >= T || counts[tid] >= 3) continue;
        if (counts[tid] === 0) activeIds.push(tid);
        counts[tid]++;
        total++;
      }
    } else if (emblems && typeof emblems === 'object') {
      for (const [tName, rawCnt] of Object.entries(emblems)) {
        const tid = traitToId.get(tName);
        const cnt = Math.min(3, Math.max(0, Number(rawCnt) | 0));
        if (tid === undefined || tid >= T || cnt <= 0) continue;
        counts[tid] = cnt;
        activeIds.push(tid);
        total += cnt;
      }
    }
    return { counts, activeIds, total };
  }

  function checkUnlock(uid, mask, level) {
    if (!uHasUl[uid]) return 2;
    switch (uid) {
      case U_KOBUKO: return (mask & uMask[U_ZIGGS]) ? 2 : 0;
      case U_LULU:
      case U_TRIST: return ((mask & uMask[U_ZIGGS]) && (mask & uMask[U_KOBUKO])) ? 2 : 0;
      case U_TEEMO: return tc[T_HYP] >= 4 ? 2 : 0;
      case U_ASHE: return tc[T_BPOP] >= 2 ? 2 : 0;
      case U_SAMIRA: return (tc[T_CLASS] >= 2 || tc[T_REN] >= 2 || tc[T_TRICK] >= 2) ? 2 : 0;
      case U_TIBBERS: return (mask & uMask[U_ANNIE]) ? 2 : 0;
      case U_EVE: return (tc[T_KDA] >= 3 || tc[T_REN] >= 3) ? 2 : 0;
      case U_ALISTAR: return level >= 7 ? 1 : 0;
      case U_ALUNE: return (tc[T_HS] >= 3 || tc[T_PROD] >= 3 || (tc[T_HS] + tc[T_PROD] >= 4)) ? 2 : 0;
      case U_JINX: return (tc[T_IS] >= 3 || tc[T_HIT] >= 2) ? 2 : 0;
      case U_KAYLE: return (tc[T_PENTA] >= 3 || tc[T_SWIFT] >= 3) ? 2 : 0;
      case U_THRESH: return tc[T_CLASS] >= 3 ? 2 : 0;
      case U_VAYNE: return (tc[T_ROCK] >= 3 || tc[T_TRICK] >= 2) ? 2 : 0;
      case U_WUKONG: return (mask & uMask[U_XAYAH]) ? 2 : 0;
      case U_YASUO: return (tc[T_TD] >= 3 || tc[T_SLAY] >= 3) ? 2 : 0;
      case U_ZAC: return (tc[T_BPOP] >= 3 || tc[T_JUGG] >= 4) ? 2 : 0;
      case U_AKALI: return (tc[T_KDA] >= 4 || tc[T_TD] >= 3) ? 2 : 0;
      case U_APHELIOS: return ((mask & uMask[U_ALUNE]) || (mask & uMask[U_YONE])) ? 2 : 0;
      case U_GWEN: return tc[T_IS] >= 4 ? 2 : 0;
      case U_JANNA:
      case U_LEESIN: return (mask & uMask[U_XAYAH]) ? 2 : 0;
      case U_MORDE: return tc[T_PENTA] >= 4 ? 2 : 0;
      case U_PYKE: return level >= 8 ? 1 : 0;
      case U_TALIYAH: return tc[T_BPOP] >= 4 ? 2 : 0;
      case U_VLAD: return level >= 8 ? 1 : 0;
      default: return 1;
    }
  }

  function scoreFast(board, mask, lockedArr, lockedMask, level, max5c, noExtraUl, styleCode, isPartial, relaxed = false, embInfo = null) {
    const len = board.length;
    const embCounts = embInfo && embInfo.total > 0 ? embInfo.counts : null;
    const embIds = embCounts ? embInfo.activeIds : null;
    let n5c = 0, n4c = 0, nLow12 = 0;
    let nFront = 0, nCarry = 0;
    let n4cCarry = 0, n4cTank = 0, n3cTank = 0, n3cCarry = 0;
    let hasAkali = false;
    tc.fill(0);
    tcNat.fill(0);
    tcHigh.fill(0);
    tc4c.fill(0);
    tcMid.fill(0);

    for (let i = 0; i < len; i++) {
      const u = board[i];
      const c = uCost[u];
      if (c >= 5) n5c++;
      else if (c === 4) n4c++;
      else if (c <= 2) nLow12++;

      if (uFront[u]) nFront++;
      if (uCarry[u]) nCarry++;
      if (c === 4 || (c >= 5 && level >= 9)) {
        if (uTrueTank[u]) n4cTank++;
        else if (uCarry[u]) n4cCarry++;
      } else if (c === 3 || (c >= 5 && level === 8)) {
        // At Lv 8, 1-star 5-costs act as secondary/synergy units rather than itemized 2-star 4c carries
        if (uTrueTank[u]) n3cTank++;
        else if (uCarry[u] && c === 3) n3cCarry++;
      }

      if (uIsAkali[u]) { hasAkali = true; continue; }
      const ats = uAllTraits[u];
      for (let j = 0; j < ats.length; j++) {
        const tid = ats[j];
        tc[tid]++;
        tcNat[tid]++;
        if (tid < T) {
          if (c >= 4) tcHigh[tid]++;
          else if (c === 3) tcMid[tid]++;
          if (c === 4) tc4c[tid]++;
        }
      }
    }
    if (n5c > max5c) return -1e9;

    // Add equippable emblems (an emblem can only be held by a unit without that trait)
    if (embIds) {
      for (let e = 0; e < embIds.length; e++) {
        const tid = embIds[e];
        const maxHolders = isPartial ? Math.max(0, level - tcNat[tid]) : Math.max(0, len - tcNat[tid]);
        const eff = embCounts[tid] < maxHolders ? embCounts[tid] : maxHolders;
        tc[tid] += eff;
        if (eff > 0 && (n4c > 0 || n5c > 0)) {
          tcHigh[tid]++;
          if (n4c > 0) tc4c[tid]++;
        }
      }
    }

    let akaliTrait = T_KDA;
    if (hasAkali) {
      akaliTrait = resolveAkaliTraitId(T_KDA, T_TD, tc[T_KDA], tc[T_TD]);
      tc[akaliTrait]++;
      tcNat[akaliTrait]++;
      tcHigh[akaliTrait]++;
      tc[T_FREE]++;
    }

    let ulScore = 0;
    if (hasUnlocks) {
      for (let i = 0; i < len; i++) {
        const u = board[i];
        if (!uHasUl[u]) continue;
        const isL = (lockedMask & uMask[u]) !== 0n;
        const st = checkUnlock(u, mask, level);
        if (!isL) {
          if (noExtraUl) return -1e9;
          if (!isPartial && st === 0) return -1e9;
          if (st === 1) ulScore -= (u === U_PYKE ? 6.5 : u === U_ALISTAR ? 3.5 : 2.5);
        } else {
          ulScore += (st > 0 ? 7.0 : -4.0);
        }
      }
    }

    // Value traits by who they actually buff (4c/5c carries & tanks > teamwide/3c-frontline >> 1-2c-only!)
    let deadSlots = 0, overflowSlots = 0, nActHigh = 0, hasFrontTrait = 0, hasHighFrontTrait = 0, frontBpTotal = 0;
    let score = 0;
    const traitW = styleCode === 2 ? 15.5 : styleCode === 1 ? 9.5 : 12.0;
    const deadW = styleCode === 2 ? 2.8 : styleCode === 1 ? 1.4 : 2.2;
    const overW = 1.0;

    for (let t = 0; t < T; t++) {
      const cnt = tc[t];
      const embCnt = embCounts ? embCounts[t] : 0;
      if (cnt === 0) { tBpHit[t] = 0; continue; }
      const bps = tBps[t];
      let bp = 0, tier = -1;
      for (let k = 0; k < bps.length; k++) {
        if (cnt >= bps[k]) { bp = bps[k]; tier = k; }
      }
      tBpHit[t] = bp;
      if (bp > 0) {
        if (bp === 1 && tIsSplash1[t]) {
          if (tcHigh[t] > 0) score += 2.5;
          if (embCnt > 0) score -= 2.0 * embCnt;
        } else {
          const highH = tcHigh[t];
          const midH = tcMid[t];
          const isTeam = tIsTeamwide[t];
          const isFr = tIsFront[t];
          if (isFr) { hasFrontTrait = 1; frontBpTotal += bp; }

          if (highH >= 1) {
            nActHigh++;
            if (isFr) hasHighFrontTrait = 1;
            score += traitW;
            if (highH >= 2) score += 4.5;
            if (isFr) score += 4.5;
            overflowSlots += (cnt - bp);
            if (styleCode === 1) {
              if (bp >= 3) score += 7.5;
              if (bp >= 4) score += (isFr ? 22.0 : 18.0);
              if (bp >= 5) score += 28.0;
              if (bp >= 6) score += (isFr ? 36.0 : 26.0);
              if (bp >= 7) score += 30.0;
              score += tier * 10.0;
            } else if (styleCode === 2) {
              if (bp >= 3) score += 3.5;
              score += tier * 3.0;
            } else {
              if (bp >= 3) score += 5.5;
              if (bp >= 4) score += (isFr ? 12.0 : 10.0);
              if (bp >= 5) score += 16.0;
              if (bp >= 6) score += (isFr ? 20.0 : 14.0);
              score += tier * 6.0;
            }
          } else if (isTeam) {
            score += traitW * 0.65;
            if (bp >= 3) score += 3.0;
            overflowSlots += (cnt - bp);
          } else if (isFr && midH >= 1) {
            score += traitW * 0.55;
            overflowSlots += (cnt - bp);
          } else if (midH >= 2) {
            score += traitW * 0.25;
            overflowSlots += (cnt - bp);
          } else {
            // Self-buffing 1c/2c-only trait (e.g., 1c+2c Encore) gives zero value
            score -= 2.5;
            deadSlots += 1;
          }

          if (embCnt > 0) {
            const natBp = highestBreakpoint(bps, tcNat[t], 0);
            score += 18.0 * embCnt;
            if (bp > natBp) score += 8.0 * embCnt;
          }
        }
      } else {
        deadSlots += tcNat[t];
        if (embCnt > 0) score -= 4.0 * embCnt;
      }
    }
    for (let i = 0; i < len; i++) {
      const u = board[i];
      if (!uHasSing[u]) continue;
      if (uCost[u] >= 5) score += (level >= 9 ? 5.5 : 1.5);
      else if (uCost[u] === 4) score += 4.0;
      else if (uCost[u] === 3) score += 2.0;
    }

    if (!isPartial) {
      if (!relaxed) {
        if (nFront < 3 || nCarry < 1 || !hasFrontTrait) return -1e9;
      } else {
        if (nFront < 3) score -= (3 - nFront) * 18.0;
        if (nCarry < 1) score -= 20.0;
        if (!hasFrontTrait) score -= 18.0;
      }
    }
    if (styleCode === 2 && nActHigh >= 5) score += (nActHigh - 4) * 5.0;

    if (isPartial) {
      const rem = level - len;
      for (let t = 0; t < T; t++) {
        const cnt = tc[t];
        if (cnt === 0) continue;
        if (tcHigh[t] === 0 && !tIsTeamwide[t] && !tIsFront[t]) continue;
        if (tBpHit[t] === 0) {
          const need = tBps[t][0] - cnt;
          if (need > 0 && need <= rem) {
            score += (need === 1 ? 6.5 : 3.0) * (tcHigh[t] > 0 ? 1.2 : 0.6);
            if (tIsFront[t] && !hasFrontTrait) score += 3.5;
          }
        }
        if (styleCode === 1 && tMaxBp[t] >= 5 && tcHigh[t] > 0 && cnt >= 2) score += cnt * 4.0;
      }
    }

    for (let i = 0; i < lockedArr.length; i++) {
      const u = lockedArr[i];
      const cts = uCoreTraits[u];
      let hit = 0;
      for (let j = 0; j < cts.length; j++) {
        const tid = cts[j];
        const bp = tBpHit[tid];
        if (bp > 0 && !(bp === 1 && tIsSplash1[tid])) {
          hit++;
          score += 10.5;
          if (styleCode === 1 && bp >= 4) score += 10.0;
        } else if (bp === 1) {
          score += 2.5;
        }
      }
      if (cts.length > 0 && hit === cts.length) score += 7.0;
    }

    let bestCarryScore = -1, pcActBest = 0, pcCostBest = 0;
    for (let i = 0; i < len; i++) {
      const u = board[i];
      if (!uCarry[u]) continue;
      let actT = 0, totalCore = 0;
      if (uIsAkali[u]) {
        totalCore = 1;
        if (tBpHit[akaliTrait] > 0) actT = 1;
      } else {
        const cts = uCoreTraits[u];
        totalCore = cts.length;
        for (let j = 0; j < totalCore; j++) {
          const tid = cts[j];
          if (tBpHit[tid] > 0 && !(tBpHit[tid] === 1 && tIsSplash1[tid])) actT++;
        }
      }
      const isL = (lockedMask & uMask[u]) !== 0n ? 1 : 0;
      const effC = (level === 8 && uCost[u] >= 5) ? 3.2 : uCost[u];
      const cs = isL * 16 + effC * 5.5 + actT * 4.5 + (totalCore > 0 && actT === totalCore ? 2.5 : 0);
      if (cs > bestCarryScore) { bestCarryScore = cs; pcActBest = actT; pcCostBest = uCost[u]; }
    }
    if (bestCarryScore >= 0) score += pcActBest * 5.0 + (pcCostBest >= 4 ? 5.0 : 0);

    // Ideal 4c role structure: 2 carries (max 3) + 2 tanks at Lv 8 (1-star 5-costs are synergy/utility, not itemized carries)
    if (!isPartial) {
      let locked4cCarry = 0, locked4cTank = 0;
      for (let i = 0; i < lockedArr.length; i++) {
        const lu = lockedArr[i];
        if (uCost[lu] >= 4) {
          if (uTrueTank[lu]) locked4cTank++;
          else if (uCarry[lu]) locked4cCarry++;
        }
      }
      const idealCarry = Math.max(2, locked4cCarry);
      const idealTank = Math.max(2, locked4cTank);
      const maxSweetTank = Math.max(idealTank, level >= 9 ? 4 : 3);

      if (n4cTank >= idealTank && n4cTank <= maxSweetTank) score += 16.0 - (n4cTank > idealTank ? (n4cTank - idealTank) * 3.0 : 0);
      else if (n4cTank === 1 && n3cTank >= 1 && locked4cTank <= 1) score += 14.0;
      else if (n4cTank > maxSweetTank) score += 4.0 - (n4cTank - maxSweetTank) * 7.5;
      else if (n4cTank === 1) score += 4.5;
      else if (n3cTank >= 2) score -= 5.0;
      else score -= 18.0;

      if (n4cCarry === idealCarry) score += 16.0;
      else if (n4cCarry === 1 && n3cCarry >= 1 && locked4cCarry <= 1) score += 12.0;
      else if (n4cCarry > idealCarry) {
        const extraC = n4cCarry - idealCarry;
        if (level >= 9) {
          score += (extraC === 1 ? 11.0 : 2.0 - (extraC - 2) * 9.0);
        } else {
          // At Lv 8, focus on 2 (max 3) 4-cost carries; 4+ carries heavily penalized
          score += (extraC === 1 ? 5.0 : -14.0 - (extraC - 2) * 12.0);
        }
      }
      else if (n4cCarry === 1) score += 5.5;
      else if (n4cCarry === 0) score -= 18.0;

      const maxSweetFront = frontBpTotal >= 6 ? 6 : 5;
      if (nFront >= 3 && nFront <= maxSweetFront) score += 6.0;
      else if (nFront > maxSweetFront) score -= (nFront - maxSweetFront) * 5.0;
      if (hasHighFrontTrait) score += 6.5;
      if (frontBpTotal >= 4) score += 5.0;
      if (frontBpTotal >= 6) score += 6.5;
    } else {
      score += Math.min(2, n4cTank) * 5.5 + Math.min(2, n4cCarry) * 5.0;
      if (n4cTank === 1 && n3cTank >= 1) score += 4.0;
    }

    // Strict anti-parasitic check: 1c/2c units & Lv 8 5c units must directly buff 4c carries/tanks (or teamwide aura)
    if (!isPartial) {
      for (let i = 0; i < len; i++) {
        const u = board[i];
        if ((lockedMask & uMask[u]) !== 0n) continue;
        const c = uCost[u];
        let contribHigh = 0, essentialHigh = 0, contribAny = 0, essentialAny = 0, contrib4c = 0, essential4c = 0;
        if (uIsAkali[u]) {
          if (tBpHit[akaliTrait] > 0) {
            contribAny = contribHigh = 1;
            if (tc[akaliTrait] === tBpHit[akaliTrait]) essentialAny = essentialHigh = 1;
            if (tc4c[akaliTrait] >= 1) {
              contrib4c = 1;
              if (tc[akaliTrait] === tBpHit[akaliTrait]) essential4c = 1;
            }
          }
        } else {
          const cts = uCoreTraits[u];
          for (let j = 0; j < cts.length; j++) {
            const tid = cts[j];
            const bp = tBpHit[tid];
            if (bp > 0 && !(bp === 1 && tIsSplash1[tid])) {
              contribAny++;
              if (tc[tid] === bp) essentialAny++;
              if (tcHigh[tid] >= 1 || tIsTeamwide[tid] || (tIsFront[tid] && tcMid[tid] >= 1)) {
                contribHigh++;
                if (tc[tid] === bp) essentialHigh++;
              }
              if (tc4c[tid] >= 1 || tIsTeamwide[tid]) {
                contrib4c++;
                if (tc[tid] === bp) essential4c++;
              }
            }
          }
        }
        if (c >= 5 && level === 8) {
          if (contrib4c === 0) {
            if (!relaxed) return -1e9;
            score -= 32.0;
          } else if (essential4c === 0) {
            score -= 14.0;
          }
        } else if (contribAny === 0 && !uHasSing[u]) {
          score -= 26.0;
        } else if (c <= 2) {
          if (contribHigh === 0) score -= 24.0;
          else if (essentialHigh === 0) score -= 14.0;
        } else if (c === 3 && essentialAny === 0 && !uHasSing[u] && !uTrueTank[u]) {
          score -= 8.0;
        }
      }
    }

    for (let i = 0; i < len; i++) {
      const uc = uCost[board[i]];
      // At Lv 8, 5-costs are realistically 1-star so they score slightly below 2-star 4-costs (+5.2 vs +7.0)
      score += (level === 8 && uc >= 5) ? 5.2 : COST_BONUS[uc];
    }
    const maxLowAllowed = styleCode === 1 ? 4 : 3;
    if (nLow12 > maxLowAllowed) score -= (nLow12 - maxLowAllowed) * (styleCode === 1 ? 3.0 : 5.5);
    const nHighTotal = n4c + n5c;
    const maxIdealHigh = Math.max(level >= 9 ? 6 : 5, lockedArr.length);
    if (nHighTotal > maxIdealHigh) score -= (nHighTotal - maxIdealHigh) * (level >= 9 ? 6.5 : 10.5);
    if (level === 9 && n5c === 0 && max5c > 0) score -= 6.0;

    // Forgive dead off-traits on units that are essential for a 4+ vertical breakpoint
    let forgivenDead = 0;
    if (!isPartial) {
      for (let i = 0; i < len; i++) {
        const u = board[i];
        if (uIsAkali[u]) continue;
        const cts = uCoreTraits[u];
        let hasVert4 = false, ownDead = 0;
        for (let j = 0; j < cts.length; j++) {
          const tid = cts[j];
          const bp = tBpHit[tid];
          if (bp >= 4 && tc[tid] === bp) hasVert4 = true;
          else if (bp === 0) ownDead++;
        }
        if (hasVert4 && ownDead > 0) forgivenDead += ownDead;
      }
    }
    const effDead = Math.max(0, deadSlots - (styleCode === 1 ? forgivenDead : forgivenDead * 0.6));
    return score + ulScore - effDead * deadW - overflowSlots * overW;
  }

  function hydrateResult(board, lockedArr, lockedMask, level, max5c, noExtraUl, tagStyle, embInfo = null) {
    let mask = 0n;
    for (let i = 0; i < board.length; i++) mask |= uMask[board[i]];

    const canonicalScore = scoreFast(board, mask, lockedArr, lockedMask, level, max5c, false, 0, false, true, embInfo);
    const embCounts = embInfo && embInfo.total > 0 ? embInfo.counts : null;
    const active = [];
    const inactive = [];
    let deadSlots = 0, nActFull = 0, maxBp = 0, emblemsUsed = 0;
    for (let t = 0; t < T; t++) {
      const cnt = tc[t];
      if (!cnt) continue;
      const bp = tBpHit[t];
      const embCnt = embCounts ? Math.min(embCounts[t], Math.max(0, board.length - tcNat[t])) : 0;
      if (bp > 0) {
        const splash1 = (bp === 1 && tIsSplash1[t]) ? 1 : 0;
        if (!splash1) {
          nActFull++;
          if (bp > maxBp) maxBp = bp;
          if (embCnt > 0) emblemsUsed += embCnt;
        }
        active.push([ALL_TRAITS[t], bp, cnt, 0, tIsFront[t], splash1, embCnt]);
      } else {
        deadSlots += tcNat[t];
        inactive.push([ALL_TRAITS[t], tBps[t][0], cnt, embCnt]);
      }
    }
    for (let s = T; s < ALL_TRAITS.length; s++) {
      if (tc[s] > 0) active.push([ALL_TRAITS[s], 1, tc[s], 1, 0, 0, 0]);
    }
    active.sort((a, b) => {
      if (a[3] !== b[3]) return a[3] - b[3];
      if (a[5] !== b[5]) return a[5] - b[5];
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    });

    let akaliTrait = isSet19 ? resolveAkaliTraitId(T_KDA, T_TD, tc[T_KDA], tc[T_TD]) : 0;
    let pc = null, bestCS = -1, nFront = 0, nCarry = 0, n4c = 0, n5c = 0, n4cC = 0, n4cT = 0, costSum = 0;
    let coreTraitsTotal = 0, coreTraitsActive = 0;
    const glue3Names = [];
    const ul = {};

    for (let i = 0; i < lockedArr.length; i++) {
      const cts = uCoreTraits[lockedArr[i]];
      for (let j = 0; j < cts.length; j++) {
        coreTraitsTotal++;
        const bp = tBpHit[cts[j]];
        if (bp > 0 && !(bp === 1 && tIsSplash1[cts[j]])) coreTraitsActive++;
      }
    }

    for (let i = 0; i < board.length; i++) {
      const u = board[i];
      const c = uCost[u];
      if (uFront[u]) nFront++;
      if (uCarry[u]) nCarry++;
      if (c === 4) n4c++;
      else if (c >= 5) n5c++;
      if (c === 4 || (c >= 5 && level >= 9)) {
        if (uTrueTank[u]) n4cT++;
        else if (uCarry[u]) n4cC++;
      }
      if (uGlue3[u]) glue3Names.push(poolNames[u]);
      costSum += c;
      if (uHasUl[u]) {
        const st = checkUnlock(u, mask, level);
        ul[poolNames[u]] = { cond: uUlCond[u], inBoard: st === 2 };
      }
      if (uCarry[u]) {
        let actT = 0, totalCore = 0;
        if (uIsAkali[u]) { totalCore = 1; if (tBpHit[akaliTrait] > 0) actT = 1; }
        else {
          const cts = uCoreTraits[u];
          totalCore = cts.length;
          for (let j = 0; j < totalCore; j++) {
            const tid = cts[j];
            if (tBpHit[tid] > 0 && !(tBpHit[tid] === 1 && tIsSplash1[tid])) actT++;
          }
        }
        const isL = (lockedMask & uMask[u]) !== 0n ? 1 : 0;
        const effC = (level === 8 && c >= 5) ? 3.2 : c;
        const cs = isL * 16 + effC * 5.5 + actT * 4.5 + (totalCore > 0 && actT === totalCore ? 2.5 : 0);
        if (cs > bestCS) { bestCS = cs; pc = poolNames[u]; }
      }
    }

    const sortedNames = board.map(u => poolNames[u]).sort((a, b) => {
      const ca = data.champs[a].c, cb = data.champs[b].c;
      return ca !== cb ? ca - cb : a.localeCompare(b);
    });

    return {
      score: Math.round(canonicalScore * 10) / 10,
      board: sortedNames,
      ids: [...board],
      mask,
      tr: active,
      deadTr: inactive,
      nAct: nActFull,
      maxBp,
      dead: deadSlots,
      emblemsUsed,
      emblemsTotal: embInfo ? embInfo.total : 0,
      pc,
      nFront,
      nCarry,
      n4c,
      n5c,
      n4cC,
      n4cT,
      avgCost: Math.round((costSum / board.length) * 10) / 10,
      corePct: coreTraitsTotal ? Math.round((coreTraitsActive / coreTraitsTotal) * 100) : 100,
      glue3: glue3Names,
      ul,
      tagStyle,
      level,
    };
  }

  function getCandidates(board, mask, level, max5c, noExtraUl, embInfo = null) {
    candSeen.fill(0);
    let cur5c = 0;
    for (let i = 0; i < board.length; i++) {
      const u = board[i];
      candSeen[u] = 1;
      if (uCost[u] >= 5) cur5c++;
    }
    const maxCost = (max5c > 0 && cur5c < max5c) ? 5 : 4;
    const out = [];

    const tryAdd = (u) => {
      if (candSeen[u]) return;
      candSeen[u] = 1;
      if (uCost[u] > maxCost) return;
      if (level === 8 && uCost[u] >= 5 && uCoreTraits[u].length === 0 && !uIsAkali[u]) return;
      if (noExtraUl && uHasUl[u]) return;
      if (isSet19) {
        if (u === U_KOBUKO && !(mask & uMask[U_ZIGGS])) return;
        if ((u === U_LULU || u === U_TRIST) && !((mask & uMask[U_ZIGGS]) && (mask & uMask[U_KOBUKO]))) return;
        if (u === U_TIBBERS && !(mask & uMask[U_ANNIE])) return;
        if ((u === U_WUKONG || u === U_JANNA || u === U_LEESIN) && !(mask & uMask[U_XAYAH])) return;
        if (u === U_APHELIOS && !((mask & uMask[U_ALUNE]) || (mask & uMask[U_YONE]))) return;
      }
      out.push(u);
    };

    for (let i = 0; i < board.length; i++) {
      const u = board[i];
      const cts = uCoreTraits[u];
      for (let j = 0; j < cts.length; j++) {
        const us = traitUnits[cts[j]];
        for (let k = 0; k < us.length; k++) {
          // Only pull 1c/2c units if they share a trait with a 3c+ unit
          if (uCost[us[k]] <= 2 && uCost[u] <= 2) continue;
          tryAdd(us[k]);
        }
      }
    }
    if (embInfo && embInfo.activeIds.length > 0) {
      for (let e = 0; e < embInfo.activeIds.length; e++) {
        const us = traitUnits[embInfo.activeIds[e]];
        for (let k = 0; k < us.length; k++) tryAdd(us[k]);
      }
    }
    for (let i = 0; i < highValueSeedUnits.length; i++) {
      const hu = highValueSeedUnits[i];
      // At Level 8, only pull 5-costs via trait overlap above, never as unrelated splashes
      if (level === 8 && uCost[hu] >= 5) continue;
      tryAdd(hu);
    }
    if (isSet19) {
      if (mask & uMask[U_WUKONG]) tryAdd(U_XAYAH);
      if (mask & uMask[U_TIBBERS]) tryAdd(U_ANNIE);
    }
    return out;
  }

  function runSingleStyle(lockedArr, lockedMask, { level, max5c, noExtraUl, styleCode, beamWidth = 18, relaxed = false, embInfo = null }) {
    let initBoard = [...lockedArr];
    let initMask = lockedMask;
    if (isSet19 && (lockedMask & uMask[U_WUKONG]) && !(lockedMask & uMask[U_XAYAH]) && initBoard.length < level) {
      initBoard.push(U_XAYAH);
      initMask |= uMask[U_XAYAH];
    }

    if (initBoard.length >= level) {
      const sc = scoreFast(initBoard, initMask, lockedArr, lockedMask, initBoard.length, max5c, noExtraUl, styleCode, false, true, embInfo);
      return [{ board: initBoard, mask: initMask, score: sc }];
    }

    // Combinatorial C(n, need) trait seeding (e.g. all 5 choose 4, 6 choose 4, 7 choose 5 subsets)
    let beam = [{ board: initBoard, mask: initMask, score: 0 }];
    const seededMasks = new Set([initMask]);
    const seedMaxCost = max5c > 0 ? 5 : 4;
    if (styleCode === 1 || styleCode === 0) {
      let init5c = 0;
      for (let i = 0; i < initBoard.length; i++) if (uCost[initBoard[i]] >= 5) init5c++;
      const traitSet = new Set();
      for (let i = 0; i < initBoard.length; i++) {
        for (const tid of uCoreTraits[initBoard[i]]) traitSet.add(tid);
      }
      if (embInfo && embInfo.activeIds.length > 0) {
        for (const tid of embInfo.activeIds) traitSet.add(tid);
      }
      for (let t = 0; t < T; t++) if (tIsFront[t] && tMaxBp[t] >= 4) traitSet.add(t);

      const perTraitCap = beamWidth <= 10 ? 3 : (styleCode === 1 ? 6 : 4);
      for (const tid of traitSet) {
        const bps = tBps[tid];
        const embBoost = embInfo ? embInfo.counts[tid] : 0;
        const targetBps = bps.filter(b => b >= 4 && b <= level + embBoost);
        if (!targetBps.length) continue;
        const avail = traitUnits[tid]
          .filter(u => (initMask & uMask[u]) === 0n && uCost[u] <= seedMaxCost && !(noExtraUl && uHasUl[u]))
          .filter(u => !isSet19 || (u !== U_KOBUKO && u !== U_LULU && u !== U_TRIST && u !== U_TIBBERS && u !== U_WUKONG && u !== U_JANNA && u !== U_LEESIN && u !== U_APHELIOS))
          .sort((a, b) => uCost[b] - uCost[a]);
        let curHave = embBoost;
        for (let i = 0; i < initBoard.length; i++) if (uCoreTraits[initBoard[i]].includes(tid)) curHave++;
        for (const targetBp of targetBps) {
          if (styleCode === 0 && targetBp > 4 && embBoost === 0) continue;
          const need = targetBp - curHave;
          if (need <= 0 || need > avail.length || initBoard.length + need > level) continue;
          const seedLen = initBoard.length + need;
          const isFullSeed = (seedLen === level);
          const comboList = [];
          const picked = new Array(need);
          let visited = 0;
          const rec = (start, depth, c5) => {
            if (visited >= 300) return;
            if (depth === need) {
              visited++;
              let sm = initMask;
              for (let p = 0; p < need; p++) sm |= uMask[picked[p]];
              if (seededMasks.has(sm)) return;
              const sb = initBoard.concat(picked);
              const sc = scoreFast(sb, sm, lockedArr, lockedMask, level, max5c, noExtraUl, styleCode, !isFullSeed, relaxed, embInfo);
              if (sc > -1e8) comboList.push({ board: sb, mask: sm, score: sc });
              return;
            }
            const limit = avail.length - (need - depth);
            for (let idx = start; idx <= limit; idx++) {
              const u = avail[idx];
              const nc5 = c5 + (uCost[u] >= 5 ? 1 : 0);
              if (nc5 > max5c) continue;
              picked[depth] = u;
              rec(idx + 1, depth + 1, nc5);
              if (visited >= 300) return;
            }
          };
          rec(0, 0, init5c);
          comboList.sort((a, b) => b.score - a.score);
          const keep = Math.min(perTraitCap, comboList.length);
          for (let k = 0; k < keep; k++) {
            seededMasks.add(comboList[k].mask);
            beam.push(comboList[k]);
          }
        }
      }
    }

    // Run beam step-by-step from initBoard.length up to level, injecting pre-seeded templates at their length
    const seedsByLen = new Map();
    for (const item of beam) {
      const l = item.board.length;
      if (!seedsByLen.has(l)) seedsByLen.set(l, []);
      seedsByLen.get(l).push(item);
    }
    let curLen = initBoard.length;
    beam = seedsByLen.get(curLen) || [];
    while (curLen < level) {
      const nextLen = curLen + 1;
      const nextMap = new Map();
      const isLast = (nextLen === level);
      for (let bi = 0; bi < beam.length; bi++) {
        const item = beam[bi];
        const cands = getCandidates(item.board, item.mask, level, max5c, noExtraUl, embInfo);
        for (let ci = 0; ci < cands.length; ci++) {
          const u = cands[ci];
          const nMask = item.mask | uMask[u];
          if (nextMap.has(nMask)) continue;
          const nb = item.board.concat(u);
          const sc = scoreFast(nb, nMask, lockedArr, lockedMask, level, max5c, noExtraUl, styleCode, !isLast, relaxed, embInfo);
          if (sc <= -1e8) continue;
          nextMap.set(nMask, { board: nb, mask: nMask, score: sc });
        }
      }
      const extraSeeds = seedsByLen.get(nextLen) || [];
      for (const sItem of extraSeeds) {
        if (!nextMap.has(sItem.mask)) {
          nextMap.set(sItem.mask, sItem);
        }
      }
      const arr = Array.from(nextMap.values());
      arr.sort((a, b) => b.score - a.score);
      beam = arr.slice(0, beamWidth);
      if (styleCode === 1 && !isLast && extraSeeds.length) {
        const topExtra = [...extraSeeds].sort((a, b) => b.score - a.score).slice(0, 8);
        for (const sItem of topExtra) {
          if (!beam.some(x => x.mask === sItem.mask)) beam.push(sItem);
        }
      }
      curLen = nextLen;
      if (beam.length === 0 && !Array.from(seedsByLen.keys()).some(k => k > curLen)) break;
    }

    const maxCost = max5c > 0 ? 5 : 4;
    const swapPool = [];
    for (let u = 0; u < N; u++) {
      if (uCost[u] > maxCost || (noExtraUl && uHasUl[u])) continue;
      if (level === 8 && uCost[u] >= 5 && uCoreTraits[u].length === 0 && !uIsAkali[u]) continue;
      swapPool.push(u);
    }

    const outMap = new Map();
    const limit = Math.min(4, beam.length);
    for (let ti = 0; ti < limit; ti++) {
      let curBoard = beam[ti].board.slice();
      let curMask = beam[ti].mask;
      let curScore = beam[ti].score;

      for (let pass = 0; pass < 3; pass++) {
        let improved = false;
        let bestI = -1, bestAdd = -1, bestSc = curScore + 0.05;
        for (let i = 0; i < curBoard.length; i++) {
          const remU = curBoard[i];
          if ((lockedMask & uMask[remU]) !== 0n) continue;
          const baseMask = curMask & ~uMask[remU];
          for (let j = 0; j < swapPool.length; j++) {
            const addU = swapPool[j];
            if ((curMask & uMask[addU]) !== 0n) continue;
            curBoard[i] = addU;
            const nMask = baseMask | uMask[addU];
            const sc = scoreFast(curBoard, nMask, lockedArr, lockedMask, level, max5c, noExtraUl, styleCode, false, relaxed, embInfo);
            if (sc > bestSc) { bestSc = sc; bestI = i; bestAdd = addU; improved = true; }
          }
          curBoard[i] = remU;
        }
        if (!improved) break;
        curMask = (curMask & ~uMask[curBoard[bestI]]) | uMask[bestAdd];
        curBoard[bestI] = bestAdd;
        curScore = bestSc;
      }
      if (!outMap.has(curMask) || outMap.get(curMask).score < curScore) {
        outMap.set(curMask, { board: curBoard, mask: curMask, score: curScore });
      }
    }
    return Array.from(outMap.values()).sort((a, b) => b.score - a.score);
  }


  function upgradeLv8ToLv9(comp8, lockedArr, lockedMask, noExtraUl, embInfo = null) {
    const baseIds = comp8.ids;
    const baseMask = comp8.mask;
    const styleCode = comp8.tagStyle === 'vertical' ? 1 : comp8.tagStyle === 'wide' ? 2 : 0;
    const tryUpgrade = (relaxed) => {
      let bestBoard = null, bestSc = -1e9, addedUnit = null;
      for (let u = 0; u < N; u++) {
        if ((baseMask & uMask[u]) !== 0n) continue;
        if (noExtraUl && uHasUl[u]) continue;
        const nb = baseIds.concat(u);
        const nMask = baseMask | uMask[u];
        const sc = scoreFast(nb, nMask, lockedArr, lockedMask, 9, 4, noExtraUl, styleCode, false, relaxed, embInfo);
        if (sc > bestSc) { bestSc = sc; bestBoard = nb; addedUnit = poolNames[u]; }
      }
      return bestBoard ? { bestBoard, addedUnit } : null;
    };
    const hit = tryUpgrade(false) || tryUpgrade(true);
    if (!hit) return null;
    const res = hydrateResult(hit.bestBoard, lockedArr, lockedMask, 9, 4, noExtraUl, comp8.tagStyle, embInfo);
    res.addedAt9 = [hit.addedUnit];
    return res;
  }

  function solve(lockedNames, { level = 8, styleFilter = 'all', quick = false, emblems = null } = {}) {
    const lockedArr = lockedNames.map(n => nameToId.get(n)).filter(x => x !== undefined);
    let lockedMask = 0n;
    for (const u of lockedArr) lockedMask |= uMask[u];

    const embInfo = buildEmblemInfo(emblems);
    const effLevel = Math.max(level, lockedArr.length);
    const max5c = effLevel >= 9 ? 4 : 2;

    if (lockedArr.length >= effLevel) {
      const exact = hydrateResult(lockedArr, lockedArr, lockedMask, effLevel, max5c, false, 'flex', embInfo);
      if (effLevel === 8) exact.lv9Cap = upgradeLv8ToLv9(exact, lockedArr, lockedMask, false, embInfo);
      return [exact];
    }

    const allStyles = hasUnlocks ? ['flex', 'vertical', 'wide', 'clean'] : ['flex', 'vertical', 'wide'];
    const styles = quick
      ? [styleFilter === 'all' ? 'flex' : styleFilter]
      : (styleFilter === 'all' ? allStyles : [styleFilter]);

    const styleCodeMap = { flex: 0, vertical: 1, wide: 2, clean: 0 };
    const candidates = [];

    for (const st of styles) {
      const noUl = (st === 'clean');
      let raw = runSingleStyle(lockedArr, lockedMask, {
        level: effLevel,
        max5c,
        noExtraUl: noUl,
        styleCode: styleCodeMap[st],
        beamWidth: quick ? 10 : 16,
        relaxed: false,
        embInfo,
      });
      if (raw.length === 0) {
        raw = runSingleStyle(lockedArr, lockedMask, {
          level: effLevel,
          max5c,
          noExtraUl: noUl,
          styleCode: styleCodeMap[st],
          beamWidth: quick ? 10 : 16,
          relaxed: true,
          embInfo,
        });
      }
      const take = quick ? 1 : Math.min(3, raw.length);
      for (let i = 0; i < take; i++) {
        candidates.push(hydrateResult(raw[i].board, lockedArr, lockedMask, effLevel, max5c, noUl, st, embInfo));
      }
    }

    const chosen = [];
    const seen = new Set();
    for (const st of styles) {
      const best = candidates.find(c => c.tagStyle === st);
      if (!best || seen.has(best.mask)) continue;
      if (chosen.some(x => jaccardBigIntMask(x.mask, best.mask, effLevel) >= 0.78)) continue;
      seen.add(best.mask);
      chosen.push(best);
    }

    if (!quick) {
      const byCanonical = [...candidates].sort((a, b) => b.score - a.score);
      for (const c of byCanonical) {
        if (chosen.length >= 5) break;
        if (seen.has(c.mask)) continue;
        if (chosen.some(x => jaccardBigIntMask(x.mask, c.mask, effLevel) >= 0.68)) continue;
        seen.add(c.mask);
        chosen.push(c);
      }
    }

    if (effLevel === 8) {
      for (const c of chosen) {
        c.lv9Cap = upgradeLv8ToLv9(c, lockedArr, lockedMask, c.tagStyle === 'clean', embInfo);
      }
    }
    return chosen;
  }

  return { solve };
}
