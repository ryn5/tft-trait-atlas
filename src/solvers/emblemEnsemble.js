import { S19_EMBLEM_BY_TRAIT, S19_TRAIT_BP_BONUS } from '../config/constants.js';
import { highestBreakpoint, isSplashOneTrait, jaccardBigIntMask, resolveAkaliTraitId } from './traits.js';

const EXCLUDED_DEFAULT = ['Sona', 'Baron Nashor', 'Seraphine', 'Rakan', 'Smeech'];
const TEAMWIDE_DEFAULT = ['Jazz', 'Prodigy', 'Manager'];

export function createEmblemEnsembleSolver(data, cfg = {}) {
  const EXCLUDED = new Set(cfg.excluded || EXCLUDED_DEFAULT);
  const poolNames = Object.keys(data.champs).filter((u) => !EXCLUDED.has(u));
  const N = poolNames.length;
  const nameToId = new Map();
  poolNames.forEach((n, i) => nameToId.set(n, i));

  const coreTraitNames = Object.keys(data.traits);
  const T = coreTraitNames.length;
  const ALL_TRAITS = coreTraitNames.concat(data.singletons);
  const traitToId = new Map();
  ALL_TRAITS.forEach((t, i) => traitToId.set(t, i));

  const tBps = coreTraitNames.map((t) => data.traits[t].bp);
  const tIsFront = coreTraitNames.map((t) => (data.traits[t].fr ? 1 : 0));
  const tIsSplash1 = coreTraitNames.map((t) => (isSplashOneTrait(data.traits[t].bp) ? 1 : 0));
  const tMaxBp = coreTraitNames.map((t) => data.traits[t].bp[data.traits[t].bp.length - 1]);
  // Data-driven breakpoint bonus weights derived from Patch 19.2 actual trait stat jumps
  const bpBonusMap = cfg.traitBpBonus || S19_TRAIT_BP_BONUS;
  const tBpVal = coreTraitNames.map((t, idx) => {
    const bps = tBps[idx];
    const custom = bpBonusMap[t];
    if (Array.isArray(custom) && custom.length === bps.length) return custom;
    return bps.map((bp, k) => (bp <= 1 ? 0 : k * 14));
  });
  const TEAMWIDE_SET = new Set(cfg.teamwide || TEAMWIDE_DEFAULT);
  const tIsTeamwide = coreTraitNames.map((t) => (TEAMWIDE_SET.has(t) ? 1 : 0));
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
  const uRole = new Array(N);
  const uCoreTraits = new Array(N);
  const uAllTraits = new Array(N);
  const uMask = new Array(N);
  const uUlCond = new Array(N);
  const traitUnits = Array.from({ length: T }, () => []);
  const highValueSeedUnits = [];
  const glue3Units = [];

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
    uRole[i] = info.r || '';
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
      if (T_KDA !== undefined) traitUnits[T_KDA].push(i);
      if (T_TD !== undefined) traitUnits[T_TD].push(i);
    } else {
      for (const tid of cts) traitUnits[tid].push(i);
    }
    if (uCost[i] >= 3) highValueSeedUnits.push(i);
    if (uGlue3[i] && !uHasUl[i]) glue3Units.push(i);
  }

  // Scratch buffers
  const tcNat = new Int8Array(ALL_TRAITS.length);
  const tc = new Int8Array(ALL_TRAITS.length);
  const tcHigh = new Int8Array(T);
  const tc4c = new Int8Array(T);
  const tcMid = new Int8Array(T);
  const tBpHit = new Int8Array(T);
  const tBpValHit = new Float32Array(T);
  const candSeen = new Uint8Array(N);
  const COST_BONUS = [0, -3.0, -0.5, 4.0, 7.2, 10.5, 10.5, 12.5];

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

  function buildEmblemCounts(emblemList) {
    const counts = new Int8Array(T);
    const activeIds = [];
    for (const tName of emblemList || []) {
      const tid = traitToId.get(tName);
      if (tid === undefined || tid >= T) continue;
      if (counts[tid] === 0) activeIds.push(tid);
      counts[tid]++;
    }
    return { counts, activeIds, total: activeIds.reduce((s, tid) => s + counts[tid], 0) };
  }

  function buildTargetSpec(targetBps, fullEmbInfo) {
    const mask = new Int32Array(T);
    const minPos = new Int8Array(T);
    const maxBp = new Int8Array(T);
    maxBp.fill(-1);
    const skipOnly = new Uint8Array(T);
    const allowsZero = new Uint8Array(T);
    const allowed = new Array(T).fill(null);
    const constrainedIds = [];
    let hasAny = false;
    let hasPositive = false;
    let hasMulti = false;

    if (targetBps && typeof targetBps === 'object') {
      for (const [tName, rawVal] of Object.entries(targetBps)) {
        const tid = traitToId.get(tName);
        if (tid === undefined || tid >= T) continue;
        if (fullEmbInfo.counts[tid] <= 0) continue;

        const rawList = Array.isArray(rawVal) ? rawVal : [rawVal];
        const vals = [];
        for (const item of rawList) {
          if (item === null || item === undefined || item === '') continue;
          const v = Number(item);
          if (!Number.isFinite(v)) continue;
          if ((v === 0 || (v > 0 && tBps[tid].includes(v))) && !vals.includes(v)) {
            vals.push(v);
          }
        }
        if (vals.length === 0) continue;
        vals.sort((a, b) => a - b);

        let m = 0;
        for (const v of vals) m |= (1 << v);
        mask[tid] = m;
        allowed[tid] = vals;
        allowsZero[tid] = vals.includes(0) ? 1 : 0;
        skipOnly[tid] = (vals.length === 1 && vals[0] === 0) ? 1 : 0;
        maxBp[tid] = vals[vals.length - 1];
        minPos[tid] = allowsZero[tid] ? 0 : vals[0];
        constrainedIds.push(tid);
        hasAny = true;
        if (maxBp[tid] > 0) hasPositive = true;
        if (vals.length >= 2) hasMulti = true;
      }
    }
    return { mask, minPos, maxBp, skipOnly, allowsZero, allowed, constrainedIds, hasAny, hasPositive, hasMulti };
  }

  /**
   * styleCode:
   *  0 = trifecta (All 3 emblems + balanced comp)
   *  1 = vertical (Deep vertical 5-7+ on emblem trait)
   *  2 = pivot2   (Optimized for a 2-emblem subset)
   *  3 = smeech   (9+ active non-unique traits for Smeech unlock)
   */
  function scoreFast(board, mask, lockedArr, lockedMask, embInfo, level, max5c, noExtraUl, styleCode, isPartial, relaxed = false, targetSpec = null) {
    const len = board.length;
    const embCounts = embInfo.counts;
    const embIds = embInfo.activeIds;
    let n5c = 0;
    let n4c = 0;
    let nLow12 = 0;
    let nFront = 0;
    let nCarry = 0;
    let n4cCarry = 0;
    let n4cTank = 0;
    let n3cTank = 0;
    let n3cCarry = 0;
    let hasAkali = false;

    tcNat.fill(0);
    tc.fill(0);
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
        if (uTrueTank[u]) n3cTank++;
        else if (uCarry[u] && c === 3) n3cCarry++;
      }

      if (uIsAkali[u]) {
        hasAkali = true;
        continue;
      }
      const ats = uAllTraits[u];
      for (let j = 0; j < ats.length; j++) {
        const tid = ats[j];
        tcNat[tid]++;
        tc[tid]++;
        if (tid < T) {
          if (c >= 4) tcHigh[tid]++;
          else if (c === 3) tcMid[tid]++;
          if (c === 4) tc4c[tid]++;
        }
      }
    }
    if (n5c > max5c) return -1e9;

    // Add equippable emblems (an emblem can only be held by a unit without that trait)
    for (let e = 0; e < embIds.length; e++) {
      const tid = embIds[e];
      const maxHolders = isPartial ? Math.max(0, level - tcNat[tid]) : Math.max(0, len - tcNat[tid]);
      const eff = embCounts[tid] < maxHolders ? embCounts[tid] : maxHolders;
      tc[tid] += eff;
      // An emblem can be placed on a 4c/5c carry or tank if one is on the board
      if (eff > 0 && (n4c > 0 || n5c > 0)) {
        tcHigh[tid]++;
        if (n4c > 0) tc4c[tid]++;
      }
    }

    let akaliTrait = T_KDA;
    if (hasAkali) {
      akaliTrait = resolveAkaliTraitId(T_KDA, T_TD, tc[T_KDA], tc[T_TD], tBps[T_KDA][0], tBps[T_TD][0]);
      tcNat[akaliTrait]++;
      tc[akaliTrait]++;
      tcHigh[akaliTrait]++;
      tc[T_FREE]++;
    }

    let ulScore = 0;
    for (let i = 0; i < len; i++) {
      const u = board[i];
      if (!uHasUl[u]) continue;
      const isL = (lockedMask & uMask[u]) !== 0n;
      if (!isL && noExtraUl) return -1e9;
      // Champions can be unlocked earlier in the game and fielded without keeping prerequisites on the final board.
      // Apply only a light tie-breaker preferring boards that naturally fulfill the unlock in-place.
      const st = checkUnlock(u, mask, level);
      if (st === 2) ulScore += 1.5;
      else if (st === 0 && !isL) ulScore -= 1.5;
    }

    let deadSlots = 0;
    let overflowSlots = 0;
    let nActHigh = 0;
    let smeechActive = 0;
    let hasFrontTrait = 0;
    let hasHighFrontTrait = 0;
    let frontBpTotal = 0;
    let score = 0;

    const traitW = styleCode === 3 ? 18.0 : styleCode === 1 ? 9.5 : 12.0;
    const deadW = styleCode === 3 ? 1.8 : styleCode === 1 ? 1.3 : 2.1;
    const overW = 1.0;

    let activeEmbTraits = 0;
    let usedEmbItems = 0;
    let bestEmbBp = 0;
    let bestEmbVal = 0;

    for (let t = 0; t < T; t++) {
      const cnt = tc[t];
      const hasEmb = embCounts[t] > 0;
      if (cnt === 0) {
        tBpHit[t] = 0;
        tBpValHit[t] = 0;
        continue;
      }
      const bps = tBps[t];
      let bp = 0;
      let tier = -1;
      for (let k = 0; k < bps.length; k++) {
        if (cnt >= bps[k]) {
          bp = bps[k];
          tier = k;
        }
      }
      tBpHit[t] = bp;
      const bpVal = tier >= 0 ? tBpVal[t][tier] : 0;
      tBpValHit[t] = bpVal;

      // Smeech non-unique trait counting (Heartsteel 1 & R&B 1 count; unique singletons do not)
      if (cnt >= bps[0]) smeechActive++;

      if (bp > 0) {
        const isSplash1 = (bp === 1 && tIsSplash1[t]);
        if (isSplash1) {
          if (styleCode === 3) score += 10.0;
          else if (tcHigh[t] > 0) score += 2.5;
          if (hasEmb && styleCode === 3) {
            activeEmbTraits++;
            usedEmbItems += embCounts[t];
          }
        } else {
          const highH = tcHigh[t];
          const midH = tcMid[t];
          const isTeam = tIsTeamwide[t];
          const isFr = tIsFront[t];
          if (isFr) {
            hasFrontTrait = 1;
            frontBpTotal += bp;
          }

          if (highH >= 1) {
            nActHigh++;
            if (isFr) hasHighFrontTrait = 1;
            score += traitW;
            if (highH >= 2) score += 4.2;
            if (isFr) score += 4.5;
            overflowSlots += (cnt - bp);
            if (styleCode === 1) {
              score += bpVal * 1.45;
            } else if (styleCode === 3) {
              score += bpVal * 0.15;
            } else {
              score += bpVal;
            }
          } else if (isTeam) {
            score += traitW * 0.7 + bpVal * 0.5;
            overflowSlots += (cnt - bp);
          } else if (isFr && midH >= 1) {
            score += traitW * 0.6 + bpVal * 0.35;
            overflowSlots += (cnt - bp);
          } else if (midH >= 2 || styleCode === 3) {
            score += traitW * (styleCode === 3 ? 0.85 : 0.3) + (styleCode === 3 ? 0 : bpVal * 0.25);
            overflowSlots += (cnt - bp);
          } else {
            score -= 2.0;
            deadSlots += 1;
          }

          // Emblem activation & breakpoint lift reward (scaled by real Patch 19.2 breakpoint value)
          if (hasEmb) {
            const natBp = highestBreakpoint(bps, tcNat[t], 0);
            const embLiftsBp = bp > natBp || (tcNat[t] > 0 && cnt >= bp);
            activeEmbTraits++;
            usedEmbItems += embCounts[t];
            if (bp > bestEmbBp) bestEmbBp = bp;
            if (bpVal > bestEmbVal) bestEmbVal = bpVal;

            const embBase = styleCode === 0 ? 22.0 : styleCode === 2 ? 24.0 : styleCode === 1 ? 16.0 : 15.0;
            score += embBase * embCounts[t];
            if (embLiftsBp) score += 8.0 * embCounts[t];
            if (styleCode === 1) {
              const isMaxSpike = bp >= tMaxBp[t] && bpVal >= 28;
              score += bpVal * 0.55 + (isMaxSpike ? 14.0 : 0);
            } else if (styleCode === 0 || styleCode === 2) {
              score += bpVal * 0.25;
            }
          }
        }
      } else {
        // Don't double-penalize an unactivated emblem item itself as a "dead unit slot", only natural unit pips
        deadSlots += tcNat[t];
      }
    }

    // Trifecta / Pivot2 completion bonus for utilizing all target emblems
    if (embIds.length > 0) {
      if (styleCode === 0 && activeEmbTraits === embIds.length) {
        score += embIds.length >= 3 ? 34.0 : 18.0;
      } else if (styleCode === 2 && activeEmbTraits === embIds.length) {
        score += 24.0;
      } else if (styleCode === 1 && bestEmbVal >= 26) {
        score += Math.min(36.0, bestEmbVal * 0.35);
      }
    }

    // Smeech 9-trait objective
    if (styleCode === 3) {
      score += smeechActive * 16.0;
      if (!isPartial) {
        if (smeechActive >= 9) score += 55.0 + (smeechActive - 9) * 8.0;
        else if (!relaxed) return -1e9;
        else score -= (9 - smeechActive) * 35.0;
      }
    }

    // Explicit user-selected emblem target breakpoints (supports multi-toggle union per trait)
    if (targetSpec && targetSpec.hasAny) {
      const rem = level - len;
      const cIds = targetSpec.constrainedIds;
      for (let i = 0; i < cIds.length; i++) {
        const tid = cIds[i];
        const tMask = targetSpec.mask[tid];
        if (tMask === 0) continue;
        const allowedVals = targetSpec.allowed[tid];
        const maxWant = targetSpec.maxBp[tid];
        const have = tc[tid];
        const bp = tBpHit[tid];
        const isAllowed = (tMask & (1 << bp)) !== 0;

        if (isPartial) {
          const akaliFlex = hasAkali && (tid === T_KDA || tid === T_TD);
          if (!relaxed && !akaliFlex && bp > maxWant) return -1e9;
          let nextTarget = -1;
          for (let k = 0; k < allowedVals.length; k++) {
            if (allowedVals[k] >= bp && allowedVals[k] >= have) {
              nextTarget = allowedVals[k];
              break;
            }
          }
          if (!isAllowed) {
            if (!relaxed && !akaliFlex) {
              if (nextTarget < 0 || (nextTarget - have) > rem) return -1e9;
            }
            if (nextTarget > 0) {
              score += Math.min(have, nextTarget) * 20.0;
            }
          } else if (bp > 0) {
            score += bp * 12.0 + 24.0;
          } else if (nextTarget > 0) {
            // Currently at allowed 0, still reward progress toward positive allowed options
            score += Math.min(have, nextTarget) * 8.0;
          }
        } else if (!isAllowed) {
          if (!relaxed) return -1e9;
          let minDist = 99;
          for (let k = 0; k < allowedVals.length; k++) {
            const v = allowedVals[k];
            const dist = v === 0 ? tcNat[tid] : Math.abs(v - have);
            if (dist < minDist) minDist = dist;
          }
          score -= minDist * 75.0 + 45.0;
        } else {
          score += 36.0;
        }
      }
    }

    // Partial-board lookahead for completing emblem traits & frontline
    if (isPartial) {
      const rem = level - len;
      for (let t = 0; t < T; t++) {
        const cnt = tc[t];
        if (cnt === 0) continue;
        const hasEmb = embCounts[t] > 0;
        if (!hasEmb && tcHigh[t] === 0 && !tIsTeamwide[t] && !tIsFront[t] && styleCode !== 3) continue;
        if (tBpHit[t] === 0 || (tBpHit[t] === 1 && tIsSplash1[t] && styleCode !== 3)) {
          const nextBp = (tBpHit[t] === 1 && tIsSplash1[t]) ? tBps[t][1] : tBps[t][0];
          const need = nextBp - cnt;
          if (need > 0 && need <= rem) {
            const mult = hasEmb ? 2.4 : (tcHigh[t] > 0 ? 1.2 : 0.65);
            score += (need === 1 ? 7.0 : 3.2) * mult;
            if (tIsFront[t] && !hasFrontTrait) score += 3.5;
          }
        }
        if (styleCode === 1 && hasEmb && tMaxBp[t] >= 4 && cnt >= 2 && (!targetSpec || targetSpec.mask[t] === 0)) {
          score += cnt * 5.5;
        }
      }
    }

    // Singleton value
    for (let i = 0; i < len; i++) {
      const u = board[i];
      if (!uHasSing[u]) continue;
      if (uCost[u] >= 5) score += (level >= 9 ? 5.5 : 1.5);
      else if (uCost[u] === 4) score += 4.0;
      else if (uCost[u] === 3) score += 2.0;
    }

    // Structural viability checks (frontline + carry)
    if (!isPartial) {
      const minFront = styleCode === 3 ? 2 : 3;
      if (!relaxed) {
        if (nFront < minFront || nCarry < 1 || (!hasFrontTrait && styleCode !== 3)) return -1e9;
      } else {
        if (nFront < minFront) score -= (minFront - nFront) * 16.0;
        if (nCarry < 1) score -= 18.0;
        if (!hasFrontTrait && styleCode !== 3) score -= 14.0;
      }
    }

    // Locked core unit trait activation reward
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
          if (styleCode === 1 && bp >= 4) score += 9.0;
        } else if (bp === 1) {
          score += 2.5;
        }
      }
      if (cts.length > 0 && hit === cts.length) score += 7.0;
    }

    // Primary carry strength
    let bestCarryScore = -1;
    let pcActBest = 0;
    let pcCostBest = 0;
    for (let i = 0; i < len; i++) {
      const u = board[i];
      if (!uCarry[u]) continue;
      let actT = 0;
      let totalCore = 0;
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
      const effC = (level === 8 && uCost[u] >= 5) ? 3.4 : uCost[u];
      const cs = isL * 16 + effC * 5.5 + actT * 4.5 + (totalCore > 0 && actT === totalCore ? 2.5 : 0);
      if (cs > bestCarryScore) {
        bestCarryScore = cs;
        pcActBest = actT;
        pcCostBest = uCost[u];
      }
    }
    if (bestCarryScore >= 0) score += pcActBest * 4.5 + (pcCostBest >= 4 ? 5.0 : 0);

    // Role balance (carries + tanks)
    if (!isPartial) {
      let locked4cCarry = 0;
      let locked4cTank = 0;
      for (let i = 0; i < lockedArr.length; i++) {
        const lu = lockedArr[i];
        if (uCost[lu] >= 4) {
          if (uTrueTank[lu]) locked4cTank++;
          else if (uCarry[lu]) locked4cCarry++;
        }
      }
      const idealCarry = Math.max(styleCode === 3 ? 1 : 2, locked4cCarry);
      const idealTank = Math.max(styleCode === 3 ? 1 : 2, locked4cTank);
      const maxSweetTank = Math.max(idealTank, level >= 9 ? 4 : 3);

      if (n4cTank >= idealTank && n4cTank <= maxSweetTank) {
        score += 14.0 - (n4cTank > idealTank ? (n4cTank - idealTank) * 2.5 : 0);
      } else if (n4cTank === 1 && n3cTank >= 1 && locked4cTank <= 1) {
        score += 12.0;
      } else if (n4cTank > maxSweetTank) {
        score += 4.0 - (n4cTank - maxSweetTank) * 6.5;
      } else if (n4cTank === 1) {
        score += 5.0;
      } else if (n3cTank >= 2) {
        score += styleCode === 3 ? 2.0 : -4.0;
      } else {
        score -= styleCode === 3 ? 8.0 : 16.0;
      }

      if (n4cCarry === idealCarry) score += 14.0;
      else if (n4cCarry === 1 && n3cCarry >= 1 && locked4cCarry <= 1) score += 11.0;
      else if (n4cCarry > idealCarry) {
        const extraC = n4cCarry - idealCarry;
        score += level >= 9
          ? (extraC === 1 ? 10.0 : 2.0 - (extraC - 2) * 8.0)
          : (extraC === 1 ? 5.0 : -11.0 - (extraC - 2) * 10.0);
      } else if (n4cCarry === 1) score += 5.5;
      else if (n4cCarry === 0) score -= styleCode === 3 ? 8.0 : 16.0;

      const maxSweetFront = frontBpTotal >= 6 ? 6 : 5;
      if (nFront >= 3 && nFront <= maxSweetFront) score += 5.5;
      else if (nFront > maxSweetFront) score -= (nFront - maxSweetFront) * 4.5;
      if (hasHighFrontTrait) score += 6.0;
      if (frontBpTotal >= 4) score += 4.5;
      if (frontBpTotal >= 6) score += 6.0;
    } else {
      score += Math.min(2, n4cTank) * 5.0 + Math.min(2, n4cCarry) * 4.5;
      if (n4cTank === 1 && n3cTank >= 1) score += 3.5;
    }

    // Anti-parasitic unit check (allows vertical emblem trait units cleanly)
    if (!isPartial) {
      for (let i = 0; i < len; i++) {
        const u = board[i];
        if ((lockedMask & uMask[u]) !== 0n) continue;
        const c = uCost[u];
        let contribAny = 0;
        let essentialAny = 0;
        let contribHigh = 0;
        let essentialHigh = 0;
        let contribEmb = 0;
        if (uIsAkali[u]) {
          if (tBpHit[akaliTrait] > 0) {
            contribAny = contribHigh = 1;
            if (tc[akaliTrait] === tBpHit[akaliTrait]) essentialAny = essentialHigh = 1;
            if (embCounts[akaliTrait] > 0) contribEmb = 1;
          }
        } else {
          const cts = uCoreTraits[u];
          for (let j = 0; j < cts.length; j++) {
            const tid = cts[j];
            const bp = tBpHit[tid];
            const isActiveForMode = bp > 0 && (!(bp === 1 && tIsSplash1[tid]) || styleCode === 3);
            if (isActiveForMode) {
              contribAny++;
              if (tc[tid] === bp) essentialAny++;
              if (embCounts[tid] > 0) contribEmb++;
              if (tcHigh[tid] >= 1 || tIsTeamwide[tid] || (tIsFront[tid] && tcMid[tid] >= 1) || embCounts[tid] > 0) {
                contribHigh++;
                if (tc[tid] === bp) essentialHigh++;
              }
            }
          }
        }
        if (c >= 5 && level === 8 && styleCode !== 3) {
          if (contribHigh === 0 && contribEmb === 0) {
            if (!relaxed) return -1e9;
            score -= 26.0;
          } else if (essentialAny === 0 && contribEmb === 0) {
            score -= 10.0;
          }
        } else if (contribAny === 0 && !uHasSing[u]) {
          score -= 24.0;
        } else if (c <= 2 && styleCode !== 3) {
          if (contribHigh === 0) score -= 22.0;
          else if (essentialHigh === 0) score -= 12.0;
        } else if (c === 3 && essentialAny === 0 && !uHasSing[u] && !uTrueTank[u] && styleCode !== 3) {
          score -= 7.0;
        }
      }
    }

    // Cost quality curve
    for (let i = 0; i < len; i++) {
      const uc = uCost[board[i]];
      score += (level === 8 && uc >= 5) ? 5.6 : COST_BONUS[uc];
    }
    const maxLowAllowed = styleCode === 1 ? 4 : styleCode === 3 ? 5 : 3;
    if (nLow12 > maxLowAllowed) score -= (nLow12 - maxLowAllowed) * (styleCode === 1 ? 2.5 : 5.0);
    const nHighTotal = n4c + n5c;
    const maxIdealHigh = Math.max(level >= 9 ? 6 : 5, lockedArr.length);
    if (nHighTotal > maxIdealHigh) score -= (nHighTotal - maxIdealHigh) * (level >= 9 ? 6.0 : 9.5);
    if (level === 9 && n5c === 0 && max5c > 0) score -= 5.0;

    // Forgive dead off-traits on units essential for major breakpoint spikes
    let forgivenDead = 0;
    if (!isPartial) {
      for (let i = 0; i < len; i++) {
        const u = board[i];
        if (uIsAkali[u]) continue;
        const cts = uCoreTraits[u];
        let hasSpikeVert = false;
        let ownDead = 0;
        for (let j = 0; j < cts.length; j++) {
          const tid = cts[j];
          const bp = tBpHit[tid];
          if (tBpValHit[tid] >= 26 && tc[tid] === bp) hasSpikeVert = true;
          else if (bp === 0) ownDead++;
        }
        if (hasSpikeVert && ownDead > 0) forgivenDead += ownDead;
      }
    }
    const effDead = Math.max(0, deadSlots - (styleCode === 1 ? forgivenDead : forgivenDead * 0.6));
    return score + ulScore - effDead * deadW - overflowSlots * overW;
  }

  function scoreHolderForEmblem(uid, traitName, pcName, heldCount, isCarryTrait) {
    const em = S19_EMBLEM_BY_TRAIT[traitName] || { holderPref: 'flex' };
    const pref = em.holderPref;
    const role = uRole[uid] || '';
    const cost = uCost[uid];
    const name = poolNames[uid];
    let s = cost * 3.0 - heldCount * 15.0;

    const isAP = role.includes('Magic Caster') || role.includes('Magic Marksman') || role.includes('Magic Assassin') || role.includes('Hybrid Specialist');
    const isAD = role.includes('Attack Marksman') || role.includes('Attack Caster') || role.includes('Attack Specialist') || role.includes('Attack Assassin');
    const isFighter = role.includes('Fighter') || role.includes('Assassin');
    const isTank = role.includes('Tank') || uTrueTank[uid];
    const isCaster = role.includes('Caster') || role.includes('Support') || role.includes('Marksman');

    if (pref === 'ap') {
      if (isAP) s += 20;
      else if (role.includes('Magic Fighter')) s += 14;
      else if (uCarry[uid]) s += 6;
    } else if (pref === 'ad') {
      if (isAD) s += 20;
      else if (role.includes('Attack Fighter')) s += 15;
      else if (uCarry[uid]) s += 6;
    } else if (pref === 'as') {
      if (role.includes('Marksman')) s += 20;
      else if (role.includes('Attack Fighter') || role.includes('Attack Caster') || role.includes('Attack Assassin')) s += 15;
      else if (uCarry[uid]) s += 8;
    } else if (pref === 'tank') {
      if (uTrueTank[uid]) s += 22;
      else if (isTank) s += 18;
      else if (uFront[uid]) s += 10;
      if (name === pcName) s -= 14; // keep tank emblem off primary backline carry
    } else if (pref === 'fighter') {
      if (isFighter) s += 18;
      else if (isTank) s += 12;
      else if (uCarry[uid]) s += 10;
    } else if (pref === 'caster') {
      if (isCaster) s += 16;
      else if (role.includes('Magic Tank')) s += 12;
    } else if (pref === 'carry') {
      if (uCarry[uid]) s += 16;
      else if (isFighter) s += 12;
    } else {
      // flex utility emblem (Jazz, Choreographer) — prefer strong secondary unit over eating main carry slot
      if (name !== pcName && cost >= 3) s += 10;
      else if (uFront[uid] || uCarry[uid]) s += 6;
    }

    if (isCarryTrait && name === pcName && (pref === 'ap' || pref === 'ad' || pref === 'as' || pref === 'carry' || pref === 'fighter')) {
      s += 8;
    }
    return s;
  }

  function assignEmblemHolders(board, fullEmblems, akaliTrait, pcName, naturalCounts, totalCounts, bpByTrait, smeechMode, targetSpec = null, scoreEmbInfo = null) {
    const heldByUnit = new Map();
    const heldTraitsByUnit = new Map();
    const plan = [];

    // Order emblems so high-impact active offensive/tank emblems get first pick of holders
    const indexed = fullEmblems.map((trait, idx) => {
      const tid = traitToId.get(trait);
      const bp = tid !== undefined && tid < T ? bpByTrait[tid] : 0;
      const skipped = Boolean(
        tid !== undefined && tid < T && (
          (targetSpec && targetSpec.skipOnly[tid])
          || (scoreEmbInfo && scoreEmbInfo.counts[tid] === 0 && targetSpec && targetSpec.allowsZero[tid])
        ),
      );
      const wantsSplash1 = Boolean(targetSpec && tid !== undefined && tid < T && (targetSpec.mask[tid] & (1 << 1)) !== 0);
      const isSplash1 = tid !== undefined && tid < T && bp === 1 && tIsSplash1[tid];
      const active = !skipped && bp > 0 && (!isSplash1 || smeechMode || wantsSplash1);
      return { trait, tid, bp, active, skipped, idx };
    });

    const sortedOrder = [...indexed].sort((a, b) => (Number(b.active) - Number(a.active)) || (b.bp - a.bp) || (a.idx - b.idx));
    const resultByIdx = new Array(fullEmblems.length);

    for (const item of sortedOrder) {
      const { trait, tid, bp, active, skipped, idx } = item;
      const natCnt = tid !== undefined ? naturalCounts[tid] : 0;
      const totCnt = tid !== undefined ? totalCounts[tid] : 0;
      const bps = tid !== undefined && tid < T ? tBps[tid] : [];
      const natBp = highestBreakpoint(bps, natCnt, 0);

      // Find best valid champion on board that doesn't already have this trait or an identical emblem
      let bestUid = -1;
      let bestScore = -1e9;
      if (active) {
        for (let i = 0; i < board.length; i++) {
          const u = board[i];
          const hasTrait = uIsAkali[u]
            ? (tid === akaliTrait)
            : uCoreTraits[u].includes(tid);
          if (hasTrait) continue;
          const unitTraits = heldTraitsByUnit.get(u);
          if (unitTraits && unitTraits.has(tid)) continue;
          const held = heldByUnit.get(u) || 0;
          if (held >= 3) continue;
          const sc = scoreHolderForEmblem(u, trait, pcName, held, bp >= 4);
          if (sc > bestScore) {
            bestScore = sc;
            bestUid = u;
          }
        }
      }

      if (bestUid >= 0 && active) {
        heldByUnit.set(bestUid, (heldByUnit.get(bestUid) || 0) + 1);
        if (!heldTraitsByUnit.has(bestUid)) heldTraitsByUnit.set(bestUid, new Set());
        heldTraitsByUnit.get(bestUid).add(tid);
      }

      const holder = (bestUid >= 0 && active) ? poolNames[bestUid] : null;
      let reason = '';
      if (skipped) {
        reason = 'Skipped by target — Reforge or flex';
      } else if (!active || !holder) {
        const minNeed = bps[0] || 2;
        reason = `Unused (${totCnt}/${minNeed}) — Reforge or flex`;
      } else if (bp > natBp) {
        reason = natBp === 0 ? `Activates ${bp} ${trait}` : `Upgrades ${natBp} → ${bp} ${trait}`;
      } else {
        reason = `Saves 1 unit slot for ${bp} ${trait}`;
      }

      resultByIdx[idx] = {
        trait,
        active: Boolean(active && holder),
        bp: active ? bp : 0,
        naturalCnt: natCnt,
        totalCnt: totCnt,
        holder,
        holderCost: holder ? uCost[bestUid] : null,
        holderRole: holder ? uRole[bestUid] : null,
        reason,
      };
    }

    for (let i = 0; i < resultByIdx.length; i++) plan.push(resultByIdx[i]);
    return plan;
  }

  function hydrateResult(board, lockedArr, lockedMask, fullEmbInfo, fullEmblems, level, max5c, tagStyle, activeEmbInfo = fullEmbInfo, targetSpec = null, scoreEmbInfo = fullEmbInfo) {
    let mask = 0n;
    for (let i = 0; i < board.length; i++) mask |= uMask[board[i]];

    // Compute canonical score using styleCode 0 and non-skipped emblems so every style is comparable on one scale
    const canonicalScore = scoreFast(board, mask, lockedArr, lockedMask, scoreEmbInfo, level, max5c, false, 0, false, true, targetSpec);

    const active = [];
    const inactive = [];
    let deadSlots = 0;
    let nActFull = 0;
    let maxBp = 0;
    let smeechTraits = 0;
    const natCopy = new Int8Array(tcNat);
    const totCopy = new Int8Array(tc);
    const bpCopy = new Int8Array(tBpHit);

    for (let t = 0; t < T; t++) {
      const cnt = totCopy[t];
      const nat = natCopy[t];
      const emb = scoreEmbInfo.counts[t];
      if (cnt >= tBps[t][0]) smeechTraits++;
      if (!cnt) continue;
      const bp = bpCopy[t];
      if (bp > 0) {
        const splash1 = (bp === 1 && tIsSplash1[t]) ? 1 : 0;
        if (!splash1) {
          nActFull++;
          if (bp > maxBp) maxBp = bp;
        }
        active.push([ALL_TRAITS[t], bp, cnt, 0, tIsFront[t], splash1, emb]);
      } else if (nat > 0 || emb > 0) {
        deadSlots += nat;
        inactive.push([ALL_TRAITS[t], tBps[t][0], cnt, emb]);
      }
    }
    for (let s = T; s < ALL_TRAITS.length; s++) {
      if (totCopy[s] > 0) active.push([ALL_TRAITS[s], 1, totCopy[s], 1, 0, 0, 0]);
    }
    active.sort((a, b) => {
      if (a[3] !== b[3]) return a[3] - b[3];
      if (a[5] !== b[5]) return a[5] - b[5];
      if ((b[6] > 0 ? 1 : 0) !== (a[6] > 0 ? 1 : 0)) return (b[6] > 0 ? 1 : 0) - (a[6] > 0 ? 1 : 0);
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    });

    const akaliTrait = resolveAkaliTraitId(T_KDA, T_TD, totCopy[T_KDA] - (board.includes(U_AKALI) ? 1 : 0), totCopy[T_TD], tBps[T_KDA][0], tBps[T_TD][0]);

    let pc = null;
    let bestCS = -1;
    let nFront = 0;
    let nCarry = 0;
    let n4c = 0;
    let n5c = 0;
    let n4cC = 0;
    let n4cT = 0;
    let costSum = 0;
    let coreTraitsTotal = 0;
    let coreTraitsActive = 0;
    const ul = {};

    for (let i = 0; i < lockedArr.length; i++) {
      const cts = uCoreTraits[lockedArr[i]];
      for (let j = 0; j < cts.length; j++) {
        coreTraitsTotal++;
        const bp = bpCopy[cts[j]];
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
      costSum += c;
      if (uHasUl[u]) {
        const st = checkUnlock(u, mask, level);
        ul[poolNames[u]] = { cond: uUlCond[u], inBoard: st === 2 };
      }
      if (uCarry[u]) {
        let actT = 0;
        let totalCore = 0;
        if (uIsAkali[u]) {
          totalCore = 1;
          if (bpCopy[akaliTrait] > 0) actT = 1;
        } else {
          const cts = uCoreTraits[u];
          totalCore = cts.length;
          for (let j = 0; j < totalCore; j++) {
            const tid = cts[j];
            if (bpCopy[tid] > 0 && !(bpCopy[tid] === 1 && tIsSplash1[tid])) actT++;
          }
        }
        const isL = (lockedMask & uMask[u]) !== 0n ? 1 : 0;
        const effC = (level === 8 && c >= 5) ? 3.4 : c;
        const cs = isL * 16 + effC * 5.5 + actT * 4.5 + (totalCore > 0 && actT === totalCore ? 2.5 : 0);
        if (cs > bestCS) {
          bestCS = cs;
          pc = poolNames[u];
        }
      }
    }

    const emblemPlan = assignEmblemHolders(
      board,
      fullEmblems,
      akaliTrait,
      pc,
      natCopy,
      totCopy,
      bpCopy,
      tagStyle === 'smeech',
      targetSpec,
      scoreEmbInfo,
    );
    const emblemsUsed = emblemPlan.filter((e) => e.active).length;

    const sortedNames = board.map((u) => poolNames[u]).sort((a, b) => {
      const ca = data.champs[a].c;
      const cb = data.champs[b].c;
      return ca !== cb ? ca - cb : a.localeCompare(b);
    });

    const droppedEmblems = fullEmblems.filter((t) => {
      const tid = traitToId.get(t);
      return tid !== undefined && activeEmbInfo.counts[tid] === 0;
    });

    const unmetTargets = [];
    if (targetSpec && targetSpec.hasAny) {
      for (let i = 0; i < targetSpec.constrainedIds.length; i++) {
        const tid = targetSpec.constrainedIds[i];
        const tMask = targetSpec.mask[tid];
        if (tMask === 0) continue;
        const got = bpCopy[tid];
        if ((tMask & (1 << got)) === 0) {
          const vals = targetSpec.allowed[tid];
          unmetTargets.push({
            trait: coreTraitNames[tid],
            target: vals.join('/'),
            targets: vals,
            got,
          });
        }
      }
    }

    return {
      score: Math.round(canonicalScore * 10) / 10,
      board: sortedNames,
      ids: [...board],
      mask,
      tr: active,
      deadTr: inactive,
      bpByTid: bpCopy,
      nAct: nActFull,
      smeechTraits,
      smeechReady: smeechTraits >= 9,
      maxBp,
      dead: deadSlots,
      pc,
      nFront,
      nCarry,
      n4c,
      n5c,
      n4cC,
      n4cT,
      avgCost: Math.round((costSum / board.length) * 10) / 10,
      corePct: coreTraitsTotal ? Math.round((coreTraitsActive / coreTraitsTotal) * 100) : 100,
      ul,
      emblemPlan,
      emblemsUsed,
      emblemsTotal: fullEmblems.length,
      droppedEmblems,
      targetsMet: unmetTargets.length === 0,
      unmetTargets,
      tagStyle,
      level,
    };
  }

  function getCandidates(board, mask, embInfo, level, max5c, noExtraUl, styleCode) {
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
      out.push(u);
    };

    // Always consider every champion belonging to any active emblem trait!
    for (let e = 0; e < embInfo.activeIds.length; e++) {
      const us = traitUnits[embInfo.activeIds[e]];
      for (let k = 0; k < us.length; k++) tryAdd(us[k]);
    }

    // Trait neighbors of current board units
    for (let i = 0; i < board.length; i++) {
      const u = board[i];
      const cts = uCoreTraits[u];
      for (let j = 0; j < cts.length; j++) {
        const us = traitUnits[cts[j]];
        for (let k = 0; k < us.length; k++) {
          if (styleCode !== 3 && uCost[us[k]] <= 2 && uCost[u] <= 2 && embInfo.counts[cts[j]] === 0) continue;
          tryAdd(us[k]);
        }
      }
    }

    // 3c/4c/5c seed units
    for (let i = 0; i < highValueSeedUnits.length; i++) {
      const hu = highValueSeedUnits[i];
      if (level === 8 && uCost[hu] >= 5 && styleCode !== 3) continue;
      tryAdd(hu);
    }

    // In Smeech mode, always pull 3-trait glue units
    if (styleCode === 3) {
      for (let i = 0; i < glue3Units.length; i++) tryAdd(glue3Units[i]);
    }

    return out;
  }

  function runSingleStyle(lockedArr, lockedMask, embInfo, { level, max5c, noExtraUl, styleCode, beamWidth = 16, refineLimit = 8, relaxed = false, targetSpec = null }) {
    const initBoard = [...lockedArr];
    const initMask = lockedMask;

    if (initBoard.length >= level) {
      const sc = scoreFast(initBoard, initMask, lockedArr, lockedMask, embInfo, initBoard.length, max5c, noExtraUl, styleCode, false, true, targetSpec);
      return [{ board: initBoard, mask: initMask, score: sc }];
    }

    let beam = [{ board: initBoard, mask: initMask, score: 0 }];
    const seededMasks = new Set([initMask]);
    const seedMaxCost = max5c > 0 ? 5 : 4;
    const posTargetIds = (targetSpec && targetSpec.hasPositive)
      ? embInfo.activeIds.filter((tid) => targetSpec.maxBp[tid] > 0)
      : [];
    const hasPosTargets = posTargetIds.length > 0;

    // Seed 1: When user locked 0 units, seed strong 1-unit & 2-unit emblem-aligned anchors
    if (initBoard.length === 0 && embInfo.activeIds.length > 0) {
      const anchorScores = [];
      for (let u = 0; u < N; u++) {
        if (uCost[u] > seedMaxCost || (noExtraUl && uHasUl[u])) continue;
        let hitEmb = 0;
        let hitTarget = 0;
        const cts = uCoreTraits[u];
        for (let j = 0; j < cts.length; j++) {
          const tid = cts[j];
          if (embInfo.counts[tid] > 0) hitEmb += embInfo.counts[tid];
          if (targetSpec && targetSpec.maxBp[tid] > 0) hitTarget++;
        }
        if (hitEmb === 0 && !(styleCode === 3 && uGlue3[u])) continue;
        const prio = hitTarget * 28 + hitEmb * 20 + uCost[u] * 5 + (uCarry[u] ? 6 : 0) + (uTrueTank[u] ? 6 : 0) + (uGlue3[u] ? 8 : 0);
        anchorScores.push({ u, prio });
      }
      anchorScores.sort((a, b) => b.prio - a.prio);
      const topAnchors = anchorScores.slice(0, Math.min(14, anchorScores.length));
      for (const a of topAnchors) {
        const m = uMask[a.u];
        if (!seededMasks.has(m)) {
          seededMasks.add(m);
          const sb = [a.u];
          const sc = scoreFast(sb, m, lockedArr, lockedMask, embInfo, level, max5c, noExtraUl, styleCode, true, relaxed, targetSpec);
          if (sc > -1e8) beam.push({ board: sb, mask: m, score: sc });
        }
      }
    }

    // Seed 2: Combinatorial C(n, need) trait seeding on emblem traits, explicit targets & locked unit traits
    if (styleCode === 0 || styleCode === 1 || styleCode === 2 || hasPosTargets) {
      let init5c = 0;
      for (let i = 0; i < initBoard.length; i++) if (uCost[initBoard[i]] >= 5) init5c++;
      const traitSet = new Set(embInfo.activeIds);
      for (let i = 0; i < initBoard.length; i++) {
        for (const tid of uCoreTraits[initBoard[i]]) traitSet.add(tid);
      }

      const sortAvailForTrait = (tid, baseMask) => traitUnits[tid]
        .filter((u) => (baseMask & uMask[u]) === 0n && uCost[u] <= seedMaxCost && !(noExtraUl && uHasUl[u]))
        .sort((a, b) => {
          const ovTA = targetSpec ? uCoreTraits[a].reduce((s, x) => s + (x !== tid && targetSpec.maxBp[x] > 0 ? 1 : 0), 0) : 0;
          const ovTB = targetSpec ? uCoreTraits[b].reduce((s, x) => s + (x !== tid && targetSpec.maxBp[x] > 0 ? 1 : 0), 0) : 0;
          if (ovTB !== ovTA) return ovTB - ovTA;
          const ovA = uCoreTraits[a].reduce((s, x) => s + (embInfo.counts[x] > 0 ? 1 : 0), 0);
          const ovB = uCoreTraits[b].reduce((s, x) => s + (embInfo.counts[x] > 0 ? 1 : 0), 0);
          return (ovB - ovA) || (uCost[b] - uCost[a]);
        });

      const seedsByTargetTid = new Map();
      const perTraitCap = beamWidth <= 10 ? 3 : (styleCode === 1 || hasPosTargets ? 6 : 4);
      for (const tid of traitSet) {
        const bps = tBps[tid];
        const embCnt = embInfo.counts[tid];
        const hasSpec = Boolean(targetSpec && targetSpec.mask[tid] !== 0);
        if (hasSpec && targetSpec.skipOnly[tid]) continue;

        const targetBpList = hasSpec
          ? targetSpec.allowed[tid].filter((b) => b > 0)
          : bps.filter((b) => {
              if (b <= 1) return false;
              if (embCnt > 0) return styleCode === 1 ? b >= 4 : (b >= 3 && b <= 7);
              return b >= 4 && b <= level;
            });
        if (!targetBpList.length) continue;

        const avail = sortAvailForTrait(tid, initMask);

        let curHave = embCnt;
        for (let i = 0; i < initBoard.length; i++) {
          if (uCoreTraits[initBoard[i]].includes(tid)) curHave++;
        }

        for (const targetBp of targetBpList) {
          if (!hasSpec && styleCode !== 1 && targetBp > 5 && embCnt === 0) continue;
          const need = targetBp - curHave;
          if (need <= 0 || need > avail.length || initBoard.length + need > level) continue;
          // Ensure at least embCnt non-trait slots remain on final board to hold the emblem(s)
          if (embCnt > 0 && (level - (curHave - embCnt + need)) < embCnt) continue;

          const seedLen = initBoard.length + need;
          const isFullSeed = (seedLen === level);
          const comboList = [];
          const picked = new Array(need);
          let visited = 0;
          const rec = (start, depth, c5) => {
            if (visited >= 240) return;
            if (depth === need) {
              visited++;
              let sm = initMask;
              for (let p = 0; p < need; p++) sm |= uMask[picked[p]];
              if (seededMasks.has(sm)) return;
              const sb = initBoard.concat(picked);
              const sc = scoreFast(sb, sm, lockedArr, lockedMask, embInfo, level, max5c, noExtraUl, styleCode, !isFullSeed, relaxed, targetSpec);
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
              if (visited >= 240) return;
            }
          };
          rec(0, 0, init5c);
          comboList.sort((a, b) => b.score - a.score);
          const keep = Math.min(perTraitCap, comboList.length);
          const kept = [];
          for (let k = 0; k < keep; k++) {
            seededMasks.add(comboList[k].mask);
            beam.push(comboList[k]);
            kept.push(comboList[k]);
          }
          if (hasSpec && kept.length) {
            const prev = seedsByTargetTid.get(tid) || [];
            seedsByTargetTid.set(tid, prev.concat(kept));
          }
        }
      }

      // Joint 2-trait combinatorial seeding when multiple explicit target breakpoints are requested
      if (posTargetIds.length >= 2) {
        const orderedTargets = [...posTargetIds].sort((a, b) => {
          const needA = targetSpec.maxBp[a] - embInfo.counts[a];
          const needB = targetSpec.maxBp[b] - embInfo.counts[b];
          return needB - needA;
        });
        const primaryTid = orderedTargets[0];
        const secondaryTid = orderedTargets[1];
        const baseSeeds = (seedsByTargetTid.get(primaryTid) || []).sort((a, b) => b.score - a.score);
        const embCnt2 = embInfo.counts[secondaryTid];
        const wantList2 = targetSpec.allowed[secondaryTid].filter((b) => b > 0);
        for (const want2 of wantList2) {
          for (const base of baseSeeds.slice(0, 6)) {
            let have2 = embCnt2;
            let base5c = 0;
            for (let i = 0; i < base.board.length; i++) {
              const u = base.board[i];
              if (uCoreTraits[u].includes(secondaryTid)) have2++;
              if (uCost[u] >= 5) base5c++;
            }
            const need2 = want2 - have2;
            if (need2 <= 0 || base.board.length + need2 > level) continue;
            const avail2 = sortAvailForTrait(secondaryTid, base.mask);
            if (need2 > avail2.length) continue;

            const jointLen = base.board.length + need2;
            const isFullJoint = (jointLen === level);
            const jointList = [];
            const picked2 = new Array(need2);
            let visited2 = 0;
            const rec2 = (start, depth, c5) => {
              if (visited2 >= 60) return;
              if (depth === need2) {
                visited2++;
                let sm = base.mask;
                for (let p = 0; p < need2; p++) sm |= uMask[picked2[p]];
                if (seededMasks.has(sm)) return;
                const sb = base.board.concat(picked2);
                const sc = scoreFast(sb, sm, lockedArr, lockedMask, embInfo, level, max5c, noExtraUl, styleCode, !isFullJoint, relaxed, targetSpec);
                if (sc > -1e8) jointList.push({ board: sb, mask: sm, score: sc });
                return;
              }
              const limit = avail2.length - (need2 - depth);
              for (let idx = start; idx <= limit; idx++) {
                const u = avail2[idx];
                const nc5 = c5 + (uCost[u] >= 5 ? 1 : 0);
                if (nc5 > max5c) continue;
                picked2[depth] = u;
                rec2(idx + 1, depth + 1, nc5);
                if (visited2 >= 60) return;
              }
            };
            rec2(0, 0, base5c);
            jointList.sort((a, b) => b.score - a.score);
            for (let k = 0; k < Math.min(3, jointList.length); k++) {
              seededMasks.add(jointList[k].mask);
              beam.push(jointList[k]);
            }
          }
        }
      }
    }

    // Beam expansion step-by-step from initBoard.length up to level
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
        const cands = getCandidates(item.board, item.mask, embInfo, level, max5c, noExtraUl, styleCode);
        for (let ci = 0; ci < cands.length; ci++) {
          const u = cands[ci];
          const nMask = item.mask | uMask[u];
          if (nextMap.has(nMask)) continue;
          const nb = item.board.concat(u);
          const sc = scoreFast(nb, nMask, lockedArr, lockedMask, embInfo, level, max5c, noExtraUl, styleCode, !isLast, relaxed, targetSpec);
          if (sc <= -1e8) continue;
          nextMap.set(nMask, { board: nb, mask: nMask, score: sc });
        }
      }
      const extraSeeds = seedsByLen.get(nextLen) || [];
      for (const sItem of extraSeeds) {
        if (!nextMap.has(sItem.mask)) nextMap.set(sItem.mask, sItem);
      }
      const arr = Array.from(nextMap.values());
      arr.sort((a, b) => b.score - a.score);
      beam = arr.slice(0, beamWidth);
      if ((styleCode === 1 || hasPosTargets) && !isLast && extraSeeds.length) {
        const topExtra = [...extraSeeds].sort((a, b) => b.score - a.score).slice(0, 6);
        for (const sItem of topExtra) {
          if (!beam.some((x) => x.mask === sItem.mask)) beam.push(sItem);
        }
      }
      curLen = nextLen;
      if (beam.length === 0 && !Array.from(seedsByLen.keys()).some((k) => k > curLen)) break;
    }

    // 3-pass 1-swap local search refinement
    const maxCost = max5c > 0 ? 5 : 4;
    const swapPool = [];
    for (let u = 0; u < N; u++) {
      if (uCost[u] > maxCost || (noExtraUl && uHasUl[u])) continue;
      if (level === 8 && uCost[u] >= 5 && uCoreTraits[u].length === 0 && !uIsAkali[u]) continue;
      swapPool.push(u);
    }

    const outMap = new Map();
    const limit = Math.min(refineLimit, beam.length);
    for (let ti = 0; ti < limit; ti++) {
      const curBoard = beam[ti].board.slice();
      let curMask = beam[ti].mask;
      let curScore = beam[ti].score;

      for (let pass = 0; pass < 3; pass++) {
        let improved = false;
        let bestI = -1;
        let bestAdd = -1;
        let bestSc = curScore + 0.05;
        for (let i = 0; i < curBoard.length; i++) {
          const remU = curBoard[i];
          if ((lockedMask & uMask[remU]) !== 0n) continue;
          const baseMask = curMask & ~uMask[remU];
          for (let j = 0; j < swapPool.length; j++) {
            const addU = swapPool[j];
            if ((curMask & uMask[addU]) !== 0n) continue;
            curBoard[i] = addU;
            const nMask = baseMask | uMask[addU];
            const sc = scoreFast(curBoard, nMask, lockedArr, lockedMask, embInfo, level, max5c, noExtraUl, styleCode, false, relaxed, targetSpec);
            if (sc > bestSc) {
              bestSc = sc;
              bestI = i;
              bestAdd = addU;
              improved = true;
            }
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

  function upgradeLv8ToLv9(comp8, lockedArr, lockedMask, fullEmbInfo, fullEmblems, noExtraUl, targetSpec = null, scoreEmbInfo = fullEmbInfo) {
    const baseIds = comp8.ids;
    const baseMask = comp8.mask;
    const styleCode = comp8.tagStyle === 'vertical' ? 1 : comp8.tagStyle === 'smeech' ? 3 : 0;
    const tryUpgrade = (relaxed) => {
      let bestBoard = null;
      let bestSc = -1e9;
      let addedUnit = null;
      for (let u = 0; u < N; u++) {
        if ((baseMask & uMask[u]) !== 0n) continue;
        if (noExtraUl && uHasUl[u]) continue;
        const nb = baseIds.concat(u);
        const nMask = baseMask | uMask[u];
        const sc = scoreFast(nb, nMask, lockedArr, lockedMask, scoreEmbInfo, 9, 4, noExtraUl, styleCode, false, relaxed, targetSpec);
        if (sc > bestSc) {
          bestSc = sc;
          bestBoard = nb;
          addedUnit = poolNames[u];
        }
      }
      return bestBoard ? { bestBoard, addedUnit } : null;
    };
    const hit = tryUpgrade(false) || tryUpgrade(true);
    if (!hit) return null;
    const res = hydrateResult(hit.bestBoard, lockedArr, lockedMask, fullEmbInfo, fullEmblems, 9, 4, comp8.tagStyle, scoreEmbInfo, targetSpec, scoreEmbInfo);
    res.addedAt9 = [hit.addedUnit];
    return res;
  }

  function getTraitMaxCount(traitName, embCnt = 0, level = 8) {
    const tid = traitToId.get(traitName);
    if (tid === undefined || tid >= T) return 0;
    return Math.min(traitUnits[tid].length + Math.max(0, embCnt), level);
  }

  function analyzeEmblems(emblems) {
    const clean = (emblems || []).filter((t) => traitToId.has(t) && traitToId.get(t) < T);
    const embInfo = buildEmblemCounts(clean);
    const uniqueTraits = embInfo.activeIds.map((tid) => coreTraitNames[tid]);

    // Natural bridge units that natively hold 2+ of the chosen emblem traits
    const bridges = [];
    if (uniqueTraits.length >= 2) {
      for (let u = 0; u < N; u++) {
        const matched = [];
        if (uIsAkali[u]) {
          if (embInfo.counts[T_KDA] > 0) matched.push('K/DA');
          if (embInfo.counts[T_TD] > 0) matched.push('True Damage');
        } else {
          for (const tid of uCoreTraits[u]) {
            if (embInfo.counts[tid] > 0) matched.push(coreTraitNames[tid]);
          }
        }
        if (matched.length >= 2) {
          bridges.push({ name: poolNames[u], cost: uCost[u], matched });
        }
      }
      bridges.sort((a, b) => (b.matched.length - a.matched.length) || (b.cost - a.cost) || a.name.localeCompare(b.name));
    }

    // Vertical breakpoints unlocked by each emblem
    const verticals = [];
    for (const tid of embInfo.activeIds) {
      const tName = coreTraitNames[tid];
      const embCnt = embInfo.counts[tid];
      const natUnits = traitUnits[tid].length;
      const bps = tBps[tid];
      const maxWithEmb = highestBreakpoint(bps, natUnits + embCnt, 0);
      const maxWithout = highestBreakpoint(bps, natUnits, 0);
      const topBp = bps[bps.length - 1];
      const reachableHigh = bps.filter((b) => b >= 4 && b <= Math.min(8, natUnits + embCnt));
      const bestReach = reachableHigh.length ? reachableHigh[reachableHigh.length - 1] : maxWithEmb;
      if (bestReach >= 4 || maxWithEmb > maxWithout) {
        verticals.push({
          trait: tName,
          embCnt,
          bestReach,
          breaksCap: maxWithEmb > maxWithout,
          topBp,
          natUnits,
        });
      }
    }
    verticals.sort((a, b) => (Number(b.breaksCap) - Number(a.breaksCap)) || (b.bestReach - a.bestReach));

    return { uniqueTraits, bridges: bridges.slice(0, 8), verticals };
  }

  function solve(emblems, lockedNames = [], { level = 8, styleFilter = 'all', quick = false, targetBps = null } = {}) {
    const cleanEmblems = (emblems || []).filter((t) => traitToId.has(t) && traitToId.get(t) < T);
    const fullEmbInfo = buildEmblemCounts(cleanEmblems);
    const lockedArr = (lockedNames || []).map((n) => nameToId.get(n)).filter((x) => x !== undefined);
    let lockedMask = 0n;
    for (const u of lockedArr) lockedMask |= uMask[u];

    if (cleanEmblems.length === 0 && lockedArr.length === 0) return [];

    const targetSpec = buildTargetSpec(targetBps, fullEmbInfo);
    const activeSpec = targetSpec.hasAny ? targetSpec : null;
    const scoreEmbList = activeSpec
      ? cleanEmblems.filter((t) => !activeSpec.skipOnly[traitToId.get(t)])
      : cleanEmblems;
    const scoreEmbInfo = activeSpec ? buildEmblemCounts(scoreEmbList) : fullEmbInfo;

    const effLevel = Math.max(level, lockedArr.length);
    let locked5c = 0;
    for (let i = 0; i < lockedArr.length; i++) if (uCost[lockedArr[i]] >= 5) locked5c++;
    const max5c = Math.max(effLevel >= 9 ? 4 : 2, locked5c);

    if (lockedArr.length >= effLevel) {
      const exact = hydrateResult(lockedArr, lockedArr, lockedMask, fullEmbInfo, cleanEmblems, effLevel, max5c, 'trifecta', scoreEmbInfo, activeSpec, scoreEmbInfo);
      if (effLevel === 8) exact.lv9Cap = upgradeLv8ToLv9(exact, lockedArr, lockedMask, fullEmbInfo, cleanEmblems, false, activeSpec, scoreEmbInfo);
      delete exact.bpByTid;
      return [exact];
    }

    const canPivot2 = scoreEmbInfo.activeIds.length >= 3 && scoreEmbInfo.activeIds.some(
      (tid) => !activeSpec || activeSpec.mask[tid] === 0 || activeSpec.allowsZero[tid],
    );
    const allStyles = canPivot2
      ? ['trifecta', 'vertical', 'pivot2', 'smeech', 'clean']
      : ['trifecta', 'vertical', 'smeech', 'clean'];

    const styles = quick
      ? [styleFilter === 'all' ? 'trifecta' : styleFilter]
      : (styleFilter === 'all' ? allStyles : [styleFilter]);

    const mainBeamWidth = targetSpec.hasPositive ? (quick ? 12 : 20) : (quick ? 10 : 16);
    const candidates = [];

    for (const st of styles) {
      if (st === 'pivot2') {
        if (!canPivot2) continue;
        // Evaluate dropping each droppable distinct emblem to find the cleanest 2-of-3 pivot
        const pairResults = [];
        for (let dropIdx = 0; dropIdx < scoreEmbList.length; dropIdx++) {
          const dropTid = traitToId.get(scoreEmbList[dropIdx]);
          if (activeSpec && activeSpec.mask[dropTid] !== 0 && !activeSpec.allowsZero[dropTid]) continue;
          const subList = scoreEmbList.filter((_, idx) => idx !== dropIdx);
          const subInfo = buildEmblemCounts(subList);
          let raw = runSingleStyle(lockedArr, lockedMask, subInfo, {
            level: effLevel,
            max5c,
            noExtraUl: false,
            styleCode: 2,
            beamWidth: quick ? 8 : 14,
            refineLimit: quick ? 3 : 6,
            relaxed: false,
            targetSpec: activeSpec,
          });
          if (raw.length === 0) {
            raw = runSingleStyle(lockedArr, lockedMask, subInfo, {
              level: effLevel,
              max5c,
              noExtraUl: false,
              styleCode: 2,
              beamWidth: quick ? 8 : 14,
              refineLimit: quick ? 3 : 6,
              relaxed: true,
              targetSpec: activeSpec,
            });
          }
          if (raw.length > 0) {
            const perDrop = quick ? 1 : Math.min(2, raw.length);
            for (let k = 0; k < perDrop; k++) {
              pairResults.push({
                raw: raw[k],
                subInfo,
                subScore: raw[k].score,
              });
            }
          }
        }
        pairResults.sort((a, b) => b.subScore - a.subScore);
        const take = Math.min(quick ? 1 : 4, pairResults.length);
        for (let i = 0; i < take; i++) {
          candidates.push(
            hydrateResult(
              pairResults[i].raw.board,
              lockedArr,
              lockedMask,
              fullEmbInfo,
              cleanEmblems,
              effLevel,
              max5c,
              'pivot2',
              pairResults[i].subInfo,
              activeSpec,
              pairResults[i].subInfo,
            ),
          );
        }
        continue;
      }

      const noUl = (st === 'clean');
      const styleCode = st === 'vertical' ? 1 : st === 'smeech' ? 3 : 0;
      let raw = runSingleStyle(lockedArr, lockedMask, scoreEmbInfo, {
        level: effLevel,
        max5c,
        noExtraUl: noUl,
        styleCode,
        beamWidth: mainBeamWidth,
        refineLimit: quick ? 3 : 8,
        relaxed: false,
        targetSpec: activeSpec,
      });
      if (raw.length === 0) {
        raw = runSingleStyle(lockedArr, lockedMask, scoreEmbInfo, {
          level: effLevel,
          max5c,
          noExtraUl: noUl,
          styleCode,
          beamWidth: mainBeamWidth,
          refineLimit: quick ? 3 : 8,
          relaxed: true,
          targetSpec: activeSpec,
        });
      }
      const take = Math.min(quick ? 1 : 6, raw.length);
      for (let i = 0; i < take; i++) {
        candidates.push(hydrateResult(raw[i].board, lockedArr, lockedMask, fullEmbInfo, cleanEmblems, effLevel, max5c, st, scoreEmbInfo, activeSpec, scoreEmbInfo));
      }
    }

    // Union branch pass: ensure every toggled breakpoint option (e.g. 2 AND 6, or 0 AND 2 AND 4) gets explored
    const unionBranches = [];
    if (!quick && activeSpec && activeSpec.hasMulti) {
      const baseStyle = styleFilter === 'all' ? 'trifecta' : styleFilter;
      const branchNoUl = baseStyle === 'clean';
      const branchStyleCode = baseStyle === 'vertical' ? 1 : baseStyle === 'smeech' ? 3 : 0;

      for (const tid of activeSpec.constrainedIds) {
        const vals = activeSpec.allowed[tid];
        if (!vals || vals.length < 2) continue;
        const tName = coreTraitNames[tid];
        for (const val of vals) {
          unionBranches.push({ tid, val });
          const alreadyHas = candidates.some(
            (c) => c.targetsMet && c.bpByTid[tid] === val && (baseStyle === 'smeech' || c.tagStyle !== 'smeech'),
          );
          if (alreadyHas) continue;

          const branchMap = { ...(targetBps || {}), [tName]: [val] };
          const branchSpec = buildTargetSpec(branchMap, fullEmbInfo);
          const branchEmbList = cleanEmblems.filter((t) => !branchSpec.skipOnly[traitToId.get(t)]);
          const branchEmbInfo = buildEmblemCounts(branchEmbList);
          const rawBranch = runSingleStyle(lockedArr, lockedMask, branchEmbInfo, {
            level: effLevel,
            max5c,
            noExtraUl: branchNoUl,
            styleCode: val >= 5 && baseStyle === 'trifecta' ? 1 : branchStyleCode,
            beamWidth: 14,
            relaxed: false,
            targetSpec: branchSpec,
          });
          const branchTag = val === 0 ? 'pivot2' : (val >= 5 && baseStyle === 'trifecta' ? 'vertical' : baseStyle);
          const bTake = Math.min(4, rawBranch.length);
          for (let i = 0; i < bTake; i++) {
            candidates.push(
              hydrateResult(
                rawBranch[i].board,
                lockedArr,
                lockedMask,
                fullEmbInfo,
                cleanEmblems,
                effLevel,
                max5c,
                branchTag,
                branchEmbInfo,
                activeSpec,
                branchEmbInfo,
              ),
            );
          }
        }
      }
    }

    // If any solved board meets all explicit target breakpoints, filter out relaxed misses
    const pool = (activeSpec && candidates.some((c) => c.targetsMet))
      ? candidates.filter((c) => c.targetsMet)
      : candidates;

    const byCanonical = [...pool].sort((a, b) => b.score - a.score);
    const chosen = [];
    const seen = new Set();

    // First guarantee at least one top board for every toggled union option when feasible
    for (const br of unionBranches) {
      const hit = byCanonical.find((c) => c.bpByTid[br.tid] === br.val && !seen.has(c.mask));
      if (!hit) continue;
      if (chosen.some((x) => x.bpByTid[br.tid] === br.val)) continue;
      seen.add(hit.mask);
      chosen.push(hit);
    }

    // Ensure every requested strategic angle gets representation
    for (const st of styles) {
      const best = pool.find((c) => c.tagStyle === st && !seen.has(c.mask));
      if (!best) continue;
      if (chosen.some((x) => jaccardBigIntMask(x.mask, best.mask, effLevel) >= 0.8)) continue;
      seen.add(best.mask);
      chosen.push(best);
    }

    const maxChosen = Math.max(14, Math.min(16, unionBranches.length + 10));
    if (!quick) {
      // Pass 1: distinct lines (at least 2 different units)
      for (const c of byCanonical) {
        if (chosen.length >= maxChosen) break;
        if (seen.has(c.mask)) continue;
        if (chosen.some((x) => jaccardBigIntMask(x.mask, c.mask, effLevel) >= 0.7)) continue;
        seen.add(c.mask);
        chosen.push(c);
      }
      // Pass 2: fill remaining slots with strong 1-unit flex variations
      for (const c of byCanonical) {
        if (chosen.length >= maxChosen) break;
        if (seen.has(c.mask)) continue;
        if (chosen.some((x) => jaccardBigIntMask(x.mask, c.mask, effLevel) >= 0.85)) continue;
        seen.add(c.mask);
        chosen.push(c);
      }
    }

    if (effLevel === 8) {
      for (const c of chosen) {
        const cScoreEmbList = cleanEmblems.filter((t) => {
          const tid = traitToId.get(t);
          if (activeSpec && activeSpec.skipOnly[tid]) return false;
          if (activeSpec && activeSpec.allowsZero[tid] && c.bpByTid[tid] === 0) return false;
          return true;
        });
        const cScoreEmbInfo = buildEmblemCounts(cScoreEmbList);
        c.lv9Cap = upgradeLv8ToLv9(c, lockedArr, lockedMask, fullEmbInfo, cleanEmblems, c.tagStyle === 'clean', activeSpec, cScoreEmbInfo);
        if (c.lv9Cap) delete c.lv9Cap.bpByTid;
      }
    }
    for (const c of chosen) delete c.bpByTid;
    return chosen;
  }

  function gradeEmblems(emblems, preSolvedComps = null) {
    const clean = (emblems || []).filter((t) => traitToId.has(t) && traitToId.get(t) < T);
    if (clean.length < 3) return null;

    const analysis = analyzeEmblems(clean);
    const comps = (Array.isArray(preSolvedComps) && preSolvedComps.length > 0)
      ? preSolvedComps
      : solve(clean, [], { level: 8, styleFilter: 'all', quick: false });

    const sortedScores = comps.map((c) => c.score).sort((a, b) => b - a);
    const maxScore = sortedScores.length ? sortedScores[0] : 300;
    const avgTop2 = sortedScores.length >= 2 ? (sortedScores[0] + sortedScores[1]) / 2 : maxScore;
    const bestUsed = comps.length ? Math.max(...comps.map((c) => c.emblemsUsed)) : 0;
    const minDead = comps.length ? Math.min(...comps.map((c) => c.dead)) : 5;
    const smeechReady = comps.some((c) => c.smeechReady);

    const unique = analysis.uniqueTraits;
    const hasDup = unique.length < clean.length;
    const uniqueOrigins = unique.filter((t) => S19_EMBLEM_BY_TRAIT[t]?.kind === 'origin');
    const uniqueClasses = unique.filter((t) => S19_EMBLEM_BY_TRAIT[t]?.kind === 'class');
    const nonTeamOrigins = uniqueOrigins.filter((t) => !TEAMWIDE_SET.has(t));
    const nonTeamClasses = uniqueClasses.filter((t) => !TEAMWIDE_SET.has(t));
    const teamwideCnt = clean.filter((t) => TEAMWIDE_SET.has(t)).length;
    const elusiveCnt = clean.filter((t) => S19_EMBLEM_BY_TRAIT[t]?.elusive).length;
    const frontCnt = uniqueClasses.filter((t) => {
      const tid = traitToId.get(t);
      return tid !== undefined && tIsFront[tid] === 1;
    }).length;
    const carryClassCnt = uniqueClasses.length - frontCnt;

    // 1. Board Power (0–42): Peak Lv 8 board strength & depth across lines
    const boardPts = Math.max(
      0,
      Math.min(
        42,
        ((maxScore - 348) / 102) * 34 + Math.max(0, Math.min(8, ((avgTop2 - 345) / 95) * 8)),
      ),
    );

    // 2. Synergy & Bridges (0–26): Natural bridge champions, Origin+Class harmony, clean 3/3 usage
    const highBridges = analysis.bridges.filter((b) => b.cost >= 3).length;
    let synPts = Math.min(12, analysis.bridges.length * 4.5 + highBridges * 2);
    if (hasDup) {
      synPts += 8;
    } else if (uniqueOrigins.length >= 1 && uniqueClasses.length >= 1) {
      synPts += 8;
    } else if (nonTeamOrigins.length === 3) {
      synPts -= 6;
    } else if (frontCnt === 3) {
      synPts -= 4;
    } else if (nonTeamClasses.length === 3 && teamwideCnt === 0) {
      synPts -= 4;
    }
    if (bestUsed === 3) synPts += 4;
    if (minDead <= 1) synPts += 2;
    synPts = Math.max(0, Math.min(26, synPts));

    // 3. Vertical Ceiling & Flex (0–20): 6–7 verticals, cap-breaks, duplicates, elusive/teamwide multipliers, Smeech
    const capBreaks = analysis.verticals.filter((v) => v.breaksCap).length;
    const deepVerts = analysis.verticals.filter((v) => v.bestReach >= 7).length;
    const midVerts = analysis.verticals.filter((v) => v.bestReach >= 6).length;
    let ceilPts = Math.min(7, deepVerts * 4 + (midVerts - deepVerts) * 2.5)
      + Math.min(6, capBreaks * 4 + elusiveCnt * 1.8)
      + (hasDup ? 4 : 0)
      + Math.min(5, teamwideCnt * 3)
      + (smeechReady ? 2 : 0);
    ceilPts = Math.max(0, Math.min(20, ceilPts));

    // 4. Role Cohesion (0–12): Frontline + carry coverage vs mono-role clash
    let rolePts = 6;
    if (frontCnt >= 1 && (carryClassCnt >= 1 || uniqueOrigins.length >= 1)) rolePts += 4;
    if (frontCnt === 3) rolePts -= 4;
    if (nonTeamOrigins.length === 3 && analysis.bridges.length === 0) rolePts -= 3;
    if (teamwideCnt >= 1) rolePts += 2;
    rolePts = Math.max(0, Math.min(12, rolePts));

    const score = Math.max(0, Math.min(100, Math.round(boardPts + synPts + ceilPts + rolePts)));
    const grade = score >= 84 ? 'S+'
      : score >= 73 ? 'S'
      : score >= 62 ? 'A'
      : score >= 50 ? 'B'
      : score >= 36 ? 'C'
      : 'D';

    // Build concise highlights & tailored strategic verdict
    const pros = [];
    const cons = [];
    if (hasDup) {
      const dupTrait = unique.find((t) => clean.filter((x) => x === t).length >= 2);
      pros.push(`Double ${dupTrait} spikes deep vertical`);
    }
    if (analysis.bridges.length > 0) {
      pros.push(`${analysis.bridges.length} natural ${analysis.bridges.length === 1 ? 'bridge' : 'bridges'}`);
    } else {
      cons.push('0 direct multi-emblem bridges');
    }
    if (capBreaks > 0) {
      const cbTrait = analysis.verticals.find((v) => v.breaksCap)?.trait;
      pros.push(`Cap-break (${cbTrait})`);
    } else if (deepVerts > 0) {
      const dv = analysis.verticals.find((v) => v.bestReach >= 7);
      pros.push(`${dv.bestReach} ${dv.trait} reachable`);
    }
    if (teamwideCnt > 0) pros.push(`${teamwideCnt} teamwide flex`);
    if (smeechReady) pros.push('Smeech 9-trait viable');

    if (!hasDup && nonTeamOrigins.length === 3) cons.push('3 competing origins');
    else if (frontCnt === 3) cons.push('3 tank classes (low carry scaling)');
    else if (!hasDup && nonTeamClasses.length === 3 && teamwideCnt === 0) cons.push('3 competing classes');
    if (bestUsed < 3) cons.push(`Best board drops ${3 - bestUsed} emblem`);

    let verdict = '';
    if (grade === 'S+') {
      verdict = hasDup
        ? 'Elite double-emblem spike — hard-force the deep vertical around all 3 emblems.'
        : 'Premier 3-emblem synergy — play all 3 emblems with high Lv 8/9 cap.';
    } else if (grade === 'S') {
      verdict = hasDup
        ? 'High-roll vertical acceleration — push your stacked trait with strong flex slots.'
        : 'Very clean 3-emblem fit — strong natural bridges and high board ceiling.';
    } else if (grade === 'A') {
      verdict = 'Strong playable start — commit to all 3 emblems or push your deepest vertical.';
    } else if (grade === 'B') {
      verdict = analysis.bridges.length === 0
        ? 'Workable flex start — compare All 3 lines against Best 2 of 3 pivots.'
        : 'Solid middle-of-the-pack start — lean on natural bridges for clean stage 4 tempo.';
    } else if (grade === 'C') {
      verdict = nonTeamOrigins.length === 3
        ? 'Competing origins — favor Best 2 of 3 pivot, Smeech 9-trait, or Reforge 1 emblem.'
        : 'Awkward emblem overlap — strongly consider Best 2 of 3 or Reforging the weakest emblem.';
    } else {
      verdict = frontCnt === 3
        ? 'All-frontline start — pivot into 2 tank emblems + real carry, or Reforge 1–2.'
        : 'Low-synergy brick start — drop 1–2 emblems (Best 2 of 3) or hunt a Reforger early.';
    }

    return {
      grade,
      score,
      verdict,
      pros: pros.slice(0, 3),
      cons: cons.slice(0, 2),
      breakdown: [
        { key: 'board', label: 'Board Cap', val: Math.round(boardPts), max: 42 },
        { key: 'synergy', label: 'Synergy', val: Math.round(synPts), max: 26 },
        { key: 'ceiling', label: 'Ceiling', val: Math.round(ceilPts), max: 20 },
        { key: 'role', label: 'Role Fit', val: Math.round(rolePts), max: 12 },
      ],
      metrics: {
        maxScore: Math.round(maxScore * 10) / 10,
        bestUsed,
        bridges: analysis.bridges.length,
        smeechReady,
      },
    };
  }

  return { solve, analyzeEmblems, gradeEmblems, getTraitMaxCount, poolNames };
}
