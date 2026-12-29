import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { EMBLEM_ENSEMBLE_PRESETS, S19_EMBLEMS, S19_TRAIT_BP_BONUS } from '../src/config/constants.js';
import { createEmblemEnsembleSolver } from '../src/solvers/emblemEnsemble.js';

const set19Data = JSON.parse(
  fs.readFileSync(new URL('../data/processed/set19_4cost_data.json', import.meta.url), 'utf8'),
);

const solver = createEmblemEnsembleSolver(set19Data);
const EXCLUDED = new Set(['Sona', 'Baron Nashor', 'Seraphine', 'Rakan', 'Smeech']);

function assertValidBoard(comp, emblems, locked, level, { noExtraUnlocks = false } = {}) {
  const lockedSet = new Set(locked);
  const expectedSize = Math.max(level, locked.length);

  assert.equal(comp.level, expectedSize);
  assert.equal(comp.board.length, expectedSize);
  assert.equal(new Set(comp.board).size, expectedSize, 'Duplicate champion on board');

  for (const u of locked) {
    assert.ok(comp.board.includes(u), `Locked unit ${u} missing from board`);
  }
  for (const u of comp.board) {
    assert.ok(set19Data.champs[u], `Unknown unit ${u}`);
    assert.ok(!EXCLUDED.has(u), `Excluded unit ${u} appeared`);
    if (noExtraUnlocks && !lockedSet.has(u)) {
      assert.ok(!set19Data.champs[u].ul, `Clean style added extra unlock ${u}`);
    }
  }

  // Validate emblem holder plan
  assert.equal(comp.emblemPlan.length, emblems.length);
  const heldPerUnit = new Map();
  const heldTraitsPerUnit = new Map();
  let activeCount = 0;

  for (const ep of comp.emblemPlan) {
    if (!ep.active) continue;
    activeCount++;
    assert.ok(ep.holder, `Active emblem ${ep.trait} missing holder`);
    assert.ok(comp.board.includes(ep.holder), `Holder ${ep.holder} not on board`);

    const info = set19Data.champs[ep.holder];
    if (info.dyn !== 'akali') {
      assert.ok(!info.t.includes(ep.trait), `Holder ${ep.holder} already has ${ep.trait}`);
    }

    const prevTraits = heldTraitsPerUnit.get(ep.holder) || new Set();
    assert.ok(!prevTraits.has(ep.trait), `Holder ${ep.holder} assigned duplicate ${ep.trait} emblem`);
    prevTraits.add(ep.trait);
    heldTraitsPerUnit.set(ep.holder, prevTraits);

    const cnt = (heldPerUnit.get(ep.holder) || 0) + 1;
    assert.ok(cnt <= 3, `Holder ${ep.holder} exceeds 3 item slots`);
    heldPerUnit.set(ep.holder, cnt);
  }
  assert.equal(comp.emblemsUsed, activeCount);

  if (expectedSize === 8 && comp.lv9Cap) {
    assert.equal(comp.lv9Cap.board.length, 9);
    assert.equal(comp.lv9Cap.addedAt9.length, 1);
    for (const u of comp.board) {
      assert.ok(comp.lv9Cap.board.includes(u), `Lv 9 cap dropped Lv 8 unit ${u}`);
    }
    assert.ok(comp.lv9Cap.board.includes(comp.lv9Cap.addedAt9[0]));
  }
}

test('S19_EMBLEMS defines all 22 official Set 19 emblems accurately', () => {
  assert.equal(S19_EMBLEMS.length, 22);
  const origins = S19_EMBLEMS.filter((e) => e.kind === 'origin');
  const classes = S19_EMBLEMS.filter((e) => e.kind === 'class');
  const elusive = S19_EMBLEMS.filter((e) => e.elusive);
  assert.equal(origins.length, 11);
  assert.equal(classes.length, 11);
  assert.equal(elusive.length, 6);

  const seen = new Set();
  for (const em of S19_EMBLEMS) {
    assert.ok(!seen.has(em.trait), `Duplicate emblem trait ${em.trait}`);
    seen.add(em.trait);
    assert.ok(set19Data.traits[em.trait], `Unknown Set 19 core trait ${em.trait}`);
    assert.ok(em.stats && em.stats.length > 0);
  }
});

test('returns empty list when no emblems and no locked units are provided', () => {
  assert.deepEqual(solver.solve([], [], { level: 8 }), []);
});

test('all EMBLEM_ENSEMBLE_PRESETS solve validly at Lv 8 with Lv 9 upgrades', () => {
  for (const preset of EMBLEM_ENSEMBLE_PRESETS) {
    assert.equal(preset.emblems.length, 3);
    const quick = solver.solve(preset.emblems, [], { level: 8, styleFilter: 'all', quick: true });
    assert.equal(quick.length, 1, `Expected 1 quick board for ${preset.label}`);
    assertValidBoard(quick[0], preset.emblems, [], 8);
  }
});

test('solves full multi-angle boards for synergistic and awkward 3-emblem starts', () => {
  const synergistic = ['Pentakill', 'Slayer', 'Frontman'];
  const synRes = solver.solve(synergistic, [], { level: 8, styleFilter: 'all' });
  assert.ok(synRes.length >= 6 && synRes.length <= 16, `Expected 6–16 comps, got ${synRes.length}`);
  for (const comp of synRes) {
    assertValidBoard(comp, synergistic, [], 8);
  }

  const awkward = ['Classical', 'Heartsteel', 'Slayer'];
  const awkRes = solver.solve(awkward, [], { level: 8, styleFilter: 'all' });
  assert.ok(awkRes.length >= 3);
  for (const comp of awkRes) {
    assertValidBoard(comp, awkward, [], 8);
  }
  assert.ok(awkRes.some((c) => c.tagStyle === 'pivot2'), 'Expected a Best 2 of 3 pivot board');
});

test('assigns duplicate emblems to distinct non-trait holders', () => {
  const dup = ['Pentakill', 'Pentakill', 'Slayer'];
  const res = solver.solve(dup, [], { level: 8, styleFilter: 'all' });
  assert.ok(res.length > 0);
  for (const comp of res) {
    assertValidBoard(comp, dup, [], 8);
    const pentaHolders = comp.emblemPlan.filter((e) => e.trait === 'Pentakill' && e.active).map((e) => e.holder);
    assert.equal(new Set(pentaHolders).size, pentaHolders.length, 'Duplicate emblems must have distinct holders');
  }
});

test('respects locked core units, allows pre-unlocked units without board prereqs, clean style, and Smeech 9-trait angle', () => {
  const embs = ['Ionic Spark', 'Bodyguard', 'Jazz'];
  const locked = ['Ahri'];
  const res = solver.solve(embs, locked, { level: 8, styleFilter: 'all' });
  assert.ok(res.length > 0);
  for (const comp of res) {
    assertValidBoard(comp, embs, locked, 8);
  }

  const clean = solver.solve(embs, locked, { level: 8, styleFilter: 'clean' });
  assert.ok(clean.length > 0);
  for (const comp of clean) {
    assertValidBoard(comp, embs, locked, 8, { noExtraUnlocks: true });
  }

  const smeech = solver.solve(embs, [], { level: 8, styleFilter: 'smeech' });
  assert.ok(smeech.length > 0);
  assert.ok(smeech[0].smeechReady, 'Smeech style should reach 9+ active non-unique traits');
  assert.ok(smeech[0].smeechTraits >= 9);

  // Locking Wukong or Tibbers should solve cleanly without forcing Xayah/Annie onto the final board
  const tibbers = solver.solve(['Bodyguard', 'Frontman', 'Jazz'], ['Tibbers'], { level: 8, styleFilter: 'trifecta' });
  assert.ok(tibbers.length > 0);
  assertValidBoard(tibbers[0], ['Bodyguard', 'Frontman', 'Jazz'], ['Tibbers'], 8);
  assert.ok(tibbers[0].ul.Tibbers, 'Unlock metadata should still remind player of Tibbers unlock');
});

test('analyzeEmblems finds natural bridges and reachable vertical breakpoints', () => {
  const info = solver.analyzeEmblems(['Pentakill', 'Slayer', 'Frontman']);
  assert.ok(info.bridges.some((b) => b.name === 'Kayle' || b.name === 'Viego' || b.name === 'Yorick'));
  assert.ok(info.verticals.some((v) => v.trait === 'Pentakill' && v.bestReach === 7));
});

test('supports selecting arbitrary 1c-3c units and 3+ five-cost units at Lv 8', () => {
  const lowLocked = ['Annie', 'Swain', 'Bard'];
  const lowRes = solver.solve(['Pentakill', 'Arcanist', 'Jazz'], lowLocked, { level: 8, styleFilter: 'all' });
  assert.ok(lowRes.length > 0);
  for (const comp of lowRes) {
    assertValidBoard(comp, ['Pentakill', 'Arcanist', 'Jazz'], lowLocked, 8);
  }

  const fiveLocked = ['Mordekaiser', 'Nunu & Willump', 'Rell'];
  const fiveRes = solver.solve(['Pentakill', 'Frontman', 'Slayer'], fiveLocked, { level: 8, styleFilter: 'all' });
  assert.ok(fiveRes.length > 0);
  for (const comp of fiveRes) {
    assertValidBoard(comp, ['Pentakill', 'Frontman', 'Slayer'], fiveLocked, 8);
  }
});

test('honors explicit target breakpoints across Swiftstriker + Frontman + Classical', () => {
  const embs = ['Swiftstriker', 'Frontman', 'Classical'];
  const getBp = (comp, trait) => {
    const hit = comp.tr.find((x) => x[0] === trait);
    return hit ? hit[1] : 0;
  };

  // Multi-trait exact targets: 3 Swiftstriker + 4 Frontman + 2 Classical
  const mix = solver.solve(embs, [], {
    level: 8,
    styleFilter: 'all',
    targetBps: { Swiftstriker: 3, Frontman: 4, Classical: 2 },
  });
  assert.ok(mix.length > 0);
  for (const comp of mix) {
    assertValidBoard(comp, embs, [], 8);
    assert.equal(comp.targetsMet, true);
    assert.deepEqual(comp.unmetTargets, []);
    assert.equal(getBp(comp, 'Swiftstriker'), 3);
    assert.equal(getBp(comp, 'Frontman'), 4);
    assert.equal(getBp(comp, 'Classical'), 2);
  }

  // Deep vertical target: 5 Swiftstriker + 2 Frontman + 2 Classical
  const deepSwift = solver.solve(embs, [], {
    level: 8,
    styleFilter: 'all',
    targetBps: { Swiftstriker: 5, Frontman: 2, Classical: 2 },
  });
  assert.ok(deepSwift.length > 0);
  for (const comp of deepSwift) {
    assertValidBoard(comp, embs, [], 8);
    assert.equal(comp.targetsMet, true);
    assert.equal(getBp(comp, 'Swiftstriker'), 5);
    assert.equal(getBp(comp, 'Frontman'), 2);
    assert.equal(getBp(comp, 'Classical'), 2);
  }

  // Tight 4/4/4 target combination at Lv 8
  const triple4 = solver.solve(embs, [], {
    level: 8,
    styleFilter: 'all',
    targetBps: { Swiftstriker: 4, Frontman: 4, Classical: 4 },
  });
  assert.ok(triple4.length > 0);
  assert.equal(triple4[0].targetsMet, true);
  assert.equal(getBp(triple4[0], 'Swiftstriker'), 4);
  assert.equal(getBp(triple4[0], 'Frontman'), 4);
  assert.equal(getBp(triple4[0], 'Classical'), 4);
});

test('supports Skip (0) target, splash-1 Heartsteel target, and graceful relaxed fallback', () => {
  const embs = ['Swiftstriker', 'Frontman', 'Classical'];
  const getBp = (comp, trait) => {
    const hit = comp.tr.find((x) => x[0] === trait);
    return hit ? hit[1] : 0;
  };

  // Skip Swiftstriker (0) while targeting 6 Frontman + 2 Classical
  const skipped = solver.solve(embs, [], {
    level: 8,
    styleFilter: 'all',
    targetBps: { Swiftstriker: 0, Frontman: 6, Classical: 2 },
  });
  assert.ok(skipped.length > 0);
  for (const comp of skipped) {
    assertValidBoard(comp, embs, [], 8);
    assert.equal(comp.targetsMet, true);
    assert.equal(getBp(comp, 'Frontman'), 6);
    assert.equal(getBp(comp, 'Classical'), 2);
    const swiftPlan = comp.emblemPlan.find((e) => e.trait === 'Swiftstriker');
    assert.equal(swiftPlan.active, false);
    assert.equal(swiftPlan.holder, null);
    assert.match(swiftPlan.reason, /Skipped/i);
  }

  // Splash-1 Heartsteel target activates emblem holder cleanly
  const hsEmbs = ['Heartsteel', 'Frontman', 'Classical'];
  const hsRes = solver.solve(hsEmbs, [], {
    level: 8,
    styleFilter: 'all',
    targetBps: { Heartsteel: 1, Frontman: 4 },
  });
  assert.ok(hsRes.length > 0);
  assert.equal(hsRes[0].targetsMet, true);
  assert.equal(getBp(hsRes[0], 'Heartsteel'), 1);
  assert.equal(getBp(hsRes[0], 'Frontman'), 4);
  const hsPlan = hsRes[0].emblemPlan.find((e) => e.trait === 'Heartsteel');
  assert.equal(hsPlan.active, true);
  assert.ok(hsPlan.holder);

  // Impossible simultaneous vertical targets at Lv 8 fall back cleanly with unmetTargets
  const impossible = solver.solve(embs, [], {
    level: 8,
    styleFilter: 'all',
    targetBps: { Swiftstriker: 5, Frontman: 6, Classical: 6 },
  });
  assert.ok(impossible.length > 0);
  assert.equal(impossible[0].targetsMet, false);
  assert.ok(impossible[0].unmetTargets.length > 0);

  // Reachability helper reports accurate caps
  assert.equal(solver.getTraitMaxCount('Ionic Spark', 1, 8), 8);
  assert.equal(solver.getTraitMaxCount('Swiftstriker', 1, 8), 8);
  assert.equal(solver.getTraitMaxCount('Jazz', 1, 8), 4);
});

test('gradeEmblems grades 3-emblem starts consistently from S+ to D', () => {
  assert.equal(solver.gradeEmblems([]), null);
  assert.equal(solver.gradeEmblems(['Pentakill', 'Slayer']), null);

  const validGrades = new Set(['S+', 'S', 'A', 'B', 'C', 'D']);

  const godRoll = solver.gradeEmblems(['Heartsteel', 'Prodigy', 'Manager']);
  assert.ok(godRoll);
  assert.ok(validGrades.has(godRoll.grade));
  assert.ok(godRoll.grade === 'S+' || godRoll.grade === 'S', `Expected S+/S for Heartsteel+Prodigy+Manager, got ${godRoll.grade} (${godRoll.score})`);
  assert.equal(godRoll.breakdown.length, 4);
  assert.ok(godRoll.verdict.length > 0);

  const dupRoll = solver.gradeEmblems(['Heartsteel', 'Heartsteel', 'Prodigy']);
  assert.ok(dupRoll);
  assert.ok(dupRoll.score >= 70, `Expected high score for double Heartsteel + Prodigy, got ${dupRoll.score}`);
  assert.ok(dupRoll.pros.some((p) => /Double Heartsteel/i.test(p)));

  const brickOrigins = solver.gradeEmblems(['Ionic Spark', 'Heartsteel', 'Beach Pop']);
  assert.ok(brickOrigins);
  assert.ok(brickOrigins.grade === 'C' || brickOrigins.grade === 'D', `Expected C/D for 3 clashing origins, got ${brickOrigins.grade} (${brickOrigins.score})`);
  assert.ok(brickOrigins.cons.some((c) => /3 competing origins/i.test(c)));

  const brickClasses = solver.gradeEmblems(['Arcanist', 'Renegade', 'Hitmaker']);
  assert.ok(brickClasses);
  assert.ok(brickClasses.grade === 'C' || brickClasses.grade === 'D', `Expected C/D for 3 competing carry classes, got ${brickClasses.grade} (${brickClasses.score})`);

  assert.ok(godRoll.score > brickOrigins.score + 35, 'God-roll should clearly outscore clashing origins');
});

test('keeps 1-per-breakpoint flex traits balanced instead of forcing 5-piece on every board', () => {
  const embs = ['Classical', 'Choreographer', 'Hitmaker'];
  const res = solver.solve(embs, [], { level: 8, styleFilter: 'all' });
  assert.ok(res.length >= 4);
  const choreoBps = res.map((c) => {
    const hit = c.tr.find((x) => x[0] === 'Choreographer');
    return hit ? hit[1] : 0;
  });
  const count5 = choreoBps.filter((bp) => bp >= 5).length;
  assert.ok(count5 <= 2, `Expected flexible Choreographer breakpoints, but ${count5}/${res.length} boards forced 5 Choreographer`);
  assert.ok(choreoBps.some((bp) => bp === 2 || bp === 3), 'Expected at least one 2/3 Choreographer flex line');
});

test('S19_TRAIT_BP_BONUS covers every Set 19 trait with Patch 19.2 spike curves (e.g. Swiftstriker 4/5 vs linear Choreographer)', () => {
  for (const [trait, info] of Object.entries(set19Data.traits)) {
    const arr = S19_TRAIT_BP_BONUS[trait];
    assert.ok(Array.isArray(arr), `Missing S19_TRAIT_BP_BONUS entry for ${trait}`);
    assert.equal(arr.length, info.bp.length, `Length mismatch in S19_TRAIT_BP_BONUS for ${trait}`);
    for (let k = 1; k < arr.length; k++) {
      assert.ok(arr[k] >= arr[k - 1], `Non-monotonic bonus for ${trait}`);
    }
  }
  const swiftJump4 = S19_TRAIT_BP_BONUS.Swiftstriker[2] - S19_TRAIT_BP_BONUS.Swiftstriker[1];
  const swiftJump5 = S19_TRAIT_BP_BONUS.Swiftstriker[3] - S19_TRAIT_BP_BONUS.Swiftstriker[2];
  const choreoJump4 = S19_TRAIT_BP_BONUS.Choreographer[2] - S19_TRAIT_BP_BONUS.Choreographer[1];
  const choreoJump5 = S19_TRAIT_BP_BONUS.Choreographer[3] - S19_TRAIT_BP_BONUS.Choreographer[2];
  assert.ok(swiftJump4 > choreoJump4 * 1.5, 'Swiftstriker 4 jump should substantially exceed Choreographer 4');
  assert.ok(swiftJump5 > choreoJump5 * 1.5, 'Swiftstriker 5 jump should substantially exceed Choreographer 5');

  const swiftRes = solver.solve(['Hyperpop', 'Rock', 'Swiftstriker'], [], { level: 8, styleFilter: 'all' });
  assert.ok(swiftRes.some((c) => c.tr.some((x) => x[0] === 'Swiftstriker' && x[1] >= 4)), 'Expected solver to pursue 4/5 Swiftstriker power spikes');
});

test('supports multi-select union target breakpoints (e.g. 2/6, 0/2/4, multi-trait, and Heartsteel 0/3/7)', () => {
  const embs = ['Swiftstriker', 'Frontman', 'Classical'];
  const getBp = (comp, trait) => {
    const hit = comp.tr.find((x) => x[0] === trait);
    return hit ? hit[1] : 0;
  };

  // Frontman [2, 6]: only 2 or 6 allowed (never 4 or 0), and BOTH 2 and 6 represented
  const union26 = solver.solve(embs, [], {
    level: 8,
    styleFilter: 'all',
    targetBps: { Frontman: [2, 6] },
  });
  assert.ok(union26.length >= 2);
  const fm26Bps = new Set();
  for (const comp of union26) {
    assertValidBoard(comp, embs, [], 8);
    assert.equal(comp.targetsMet, true);
    const bp = getBp(comp, 'Frontman');
    assert.ok(bp === 2 || bp === 6, `Expected Frontman bp in {2, 6}, got ${bp}`);
    fm26Bps.add(bp);
  }
  assert.ok(fm26Bps.has(2), 'Expected union to include a 2 Frontman option');
  assert.ok(fm26Bps.has(6), 'Expected union to include a 6 Frontman option');

  // Frontman [0, 2, 4]: only 0, 2, or 4 allowed (never 6), and all 3 represented
  const union024 = solver.solve(embs, [], {
    level: 8,
    styleFilter: 'all',
    targetBps: { Frontman: [0, 2, 4] },
  });
  assert.ok(union024.length >= 3);
  const fm024Bps = new Set();
  for (const comp of union024) {
    assertValidBoard(comp, embs, [], 8);
    assert.equal(comp.targetsMet, true);
    const bp = getBp(comp, 'Frontman');
    assert.ok(bp === 0 || bp === 2 || bp === 4, `Expected Frontman bp in {0, 2, 4}, got ${bp}`);
    fm024Bps.add(bp);
    if (bp === 0) {
      const fmPlan = comp.emblemPlan.find((e) => e.trait === 'Frontman');
      assert.equal(fmPlan.active, false, '0 Frontman board should mark Frontman emblem inactive');
    }
  }
  assert.ok(fm024Bps.has(0), 'Expected union to include a 0 Frontman option');
  assert.ok(fm024Bps.has(2), 'Expected union to include a 2 Frontman option');
  assert.ok(fm024Bps.has(4), 'Expected union to include a 4 Frontman option');

  // Multi-trait union: Classical [2, 6] + Frontman [2, 4]
  const multiUnion = solver.solve(embs, [], {
    level: 8,
    styleFilter: 'all',
    targetBps: { Classical: [2, 6], Frontman: [2, 4] },
  });
  assert.ok(multiUnion.length >= 2);
  const clBps = new Set();
  const fmBps = new Set();
  for (const comp of multiUnion) {
    assertValidBoard(comp, embs, [], 8);
    assert.equal(comp.targetsMet, true);
    const cl = getBp(comp, 'Classical');
    const fm = getBp(comp, 'Frontman');
    assert.ok(cl === 2 || cl === 6, `Expected Classical bp in {2, 6}, got ${cl}`);
    assert.ok(fm === 2 || fm === 4, `Expected Frontman bp in {2, 4}, got ${fm}`);
    clBps.add(cl);
    fmBps.add(fm);
  }
  assert.ok(clBps.has(2) && clBps.has(6), `Expected both 2 and 6 Classical in union, got ${[...clBps]}`);
  assert.ok(fmBps.has(2) && fmBps.has(4), `Expected both 2 and 4 Frontman in union, got ${[...fmBps]}`);

  // Heartsteel [0, 3, 7]: 0 cleanly drops Heartsteel emblem despite 1-piece splash trait
  const hsEmbs = ['Heartsteel', 'Frontman', 'Classical'];
  const hsUnion = solver.solve(hsEmbs, [], {
    level: 8,
    styleFilter: 'all',
    targetBps: { Heartsteel: [0, 3, 7] },
  });
  assert.ok(hsUnion.length >= 2);
  const hsBps = new Set();
  for (const comp of hsUnion) {
    assertValidBoard(comp, hsEmbs, [], 8);
    assert.equal(comp.targetsMet, true);
    const bp = getBp(comp, 'Heartsteel');
    assert.ok(bp === 0 || bp === 3 || bp === 7, `Expected Heartsteel bp in {0, 3, 7}, got ${bp}`);
    hsBps.add(bp);
    if (bp === 0) {
      const hsPlan = comp.emblemPlan.find((e) => e.trait === 'Heartsteel');
      assert.equal(hsPlan.active, false, '0 Heartsteel board should drop Heartsteel emblem');
    }
  }
  assert.ok(hsBps.has(0), 'Expected 0 Heartsteel branch in union');
  assert.ok(hsBps.has(3), 'Expected 3 Heartsteel branch in union');
});





