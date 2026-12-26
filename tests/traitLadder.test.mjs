import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { SET19_EMBLEMS, TRAIT_LADDER_REWARDS } from '../src/config/constants.js';
import { createTraitLadderSolver, getRewardForTraits } from '../src/solvers/traitLadder.js';

const set19Data = JSON.parse(
  fs.readFileSync(new URL('../data/processed/set19_4cost_data.json', import.meta.url), 'utf8'),
);
const solver = createTraitLadderSolver(set19Data);

function countActiveIndependent(units, { emblems = {}, kdaTwo = true } = {}) {
  const counts = {};
  for (const [t, c] of Object.entries(emblems)) {
    if (c > 0 && set19Data.traits[t]) counts[t] = (counts[t] || 0) + Math.min(3, c);
  }
  let hasAkali = false;
  for (const u of units) {
    const info = set19Data.champs[u];
    assert.ok(info, `Unknown champion ${u}`);
    if (info.dyn === 'akali') {
      hasAkali = true;
      continue;
    }
    for (const t of info.t) {
      if (set19Data.traits[t]) counts[t] = (counts[t] || 0) + 1;
    }
  }
  const minBpOf = (t) => (kdaTwo && t === 'K/DA' ? 2 : set19Data.traits[t].bp[0]);
  if (hasAkali) {
    const kc = counts['K/DA'] || 0;
    const tc = counts['True Damage'] || 0;
    const kAct = kc < minBpOf('K/DA') && kc + 1 >= minBpOf('K/DA');
    const tAct = tc < minBpOf('True Damage') && tc + 1 >= minBpOf('True Damage');
    const pick = tAct && !kAct ? 'True Damage' : (kAct && !tAct ? 'K/DA' : (tc > kc ? 'True Damage' : 'K/DA'));
    counts[pick] = (counts[pick] || 0) + 1;
  }
  let active = 0;
  for (const [t, cnt] of Object.entries(counts)) {
    if (cnt >= minBpOf(t)) active++;
  }
  return active;
}

function assertValidBoard(board, { level, emblems = {}, included = [], excluded = [], includeUnlocks = true, kdaTwo = true, style = 'expensive' }) {
  assert.equal(board.units.length, level, `Expected ${level} units, got ${board.units.length}`);
  assert.equal(new Set(board.units).size, level, 'Duplicate unit on board');
  assert.ok(!board.units.includes('Baron Nashor'), 'Baron Nashor must never appear');

  const incSet = new Set(included);
  const excSet = new Set(excluded);
  for (const p of included) {
    assert.ok(board.units.includes(p), `Included unit ${p} missing from board`);
  }
  for (const u of board.units) {
    assert.ok(!excSet.has(u), `Excluded unit ${u} appeared on board`);
    const info = set19Data.champs[u];
    if (!includeUnlocks && !incSet.has(u)) {
      assert.ok(!info.ul, `Unlockable unit ${u} appeared with includeUnlocks=false`);
    }
    if (style === 'no5' && !incSet.has(u)) {
      assert.ok(info.c < 5, `5/7-cost unit ${u} appeared under style=no5`);
    }
  }

  const expectedCost = board.units.reduce((s, u) => s + set19Data.champs[u].c, 0);
  assert.equal(board.totalCost, expectedCost, 'totalCost mismatch');

  const expectedUnlocks = board.units.filter((u) => Boolean(set19Data.champs[u].ul)).length;
  assert.equal(board.unlockCount, expectedUnlocks, 'unlockCount mismatch');
  assert.equal(board.unlockUnits.length, expectedUnlocks, 'unlockUnits length mismatch');

  const active = countActiveIndependent(board.units, { emblems, kdaTwo });
  assert.equal(board.active, active, 'active trait count mismatch');
  assert.equal(board.activeTraits.length, active, 'activeTraits length mismatch');
}

test('Set 19 emblem table has 8 Spatula, 8 Frying Pan, and 6 Armory emblems with unique recipes', () => {
  assert.equal(SET19_EMBLEMS.length, 22);
  const spat = SET19_EMBLEMS.filter((e) => e.source === 'spatula');
  const pan = SET19_EMBLEMS.filter((e) => e.source === 'pan');
  const armory = SET19_EMBLEMS.filter((e) => e.source === 'armory');
  assert.equal(spat.length, 8);
  assert.equal(pan.length, 8);
  assert.equal(armory.length, 6);
  assert.equal(new Set(spat.map((e) => e.component)).size, 8);
  assert.equal(new Set(pan.map((e) => e.component)).size, 8);
  for (const e of SET19_EMBLEMS) {
    assert.ok(set19Data.traits[e.trait], `Emblem trait ${e.trait} missing from Set 19 dataset`);
  }
  assert.equal(TRAIT_LADDER_REWARDS.length, 13);
  assert.equal(getRewardForTraits(12).traits, 9);
  assert.equal(getRewardForTraits(13).traits, 13);
  assert.equal(getRewardForTraits(14).traits, 14);
});

test('includes Smeech in Trait Ladder pool while excluding Baron Nashor', () => {
  assert.ok(solver.champs.includes('Smeech'));
  assert.ok(!solver.champs.includes('Baron Nashor'));
});

test('matches known Set 19 Trait Ladder exact ceilings across levels, emblems, and unlock modes', () => {
  // 1 emblem with unlocks: Jazz reaches 10 (Lv7), 12 (Lv8), 13 (Lv9), 14 (Lv10)
  assert.deepEqual(
    solver.getCeilingSummary({ emblems: { Jazz: 1 }, includeUnlocks: true, kdaTwo: true }),
    { 7: 10, 8: 12, 9: 13, 10: 14 },
  );

  // 1 emblem without unlocks: Manager reaches 13 at Lv10, stops at 12 at Lv9
  const mgrNoUl = solver.getCeilingSummary({ emblems: { Manager: 1 }, includeUnlocks: false, kdaTwo: true });
  assert.equal(mgrNoUl[9], 12);
  assert.equal(mgrNoUl[10], 13);

  // 2 emblems without unlocks: Hitmaker + Manager reaches 14 at Lv10
  const hitMgrNoUl = solver.getCeilingSummary({
    emblems: { Hitmaker: 1, Manager: 1 },
    includeUnlocks: false,
    kdaTwo: true,
  });
  assert.equal(hitMgrNoUl[10], 14);

  // 2 emblems with unlocks: Jazz + Juggernaut reaches 14 at Lv9; Juggernaut + Slayer reaches 15 at Lv10
  assert.equal(
    solver.solveBestBoard({ level: 9, emblems: { Jazz: 1, Juggernaut: 1 }, includeUnlocks: true, maxBoards: 1 }).maxActive,
    14,
  );
  assert.equal(
    solver.solveBestBoard({ level: 10, emblems: { Juggernaut: 1, Slayer: 1 }, includeUnlocks: true, maxBoards: 1 }).maxActive,
    15,
  );

  // K/DA 1-star (kdaTwo: false) lowers Lv9 1-emblem Jazz ceiling from 13 to 12
  assert.equal(
    solver.solveBestBoard({ level: 9, emblems: { Jazz: 1 }, includeUnlocks: true, kdaTwo: false, maxBoards: 1 }).maxActive,
    12,
  );
});

test('solveBestBoard respects style (expensive / cheap / no5) and include / exclude constraints', () => {
  const emb = { Jazz: 1 };
  const exp = solver.solveBestBoard({ level: 10, emblems: emb, style: 'expensive', maxBoards: 6 });
  const chp = solver.solveBestBoard({ level: 10, emblems: emb, style: 'cheap', maxBoards: 6 });
  const no5 = solver.solveBestBoard({ level: 9, emblems: emb, style: 'no5', maxBoards: 6 });

  assert.equal(exp.error, null);
  assert.equal(chp.error, null);
  assert.equal(no5.error, null);
  assert.equal(exp.maxActive, 14);
  assert.equal(chp.maxActive, 14);
  assert.ok(exp.boards[0].totalCost >= chp.boards[0].totalCost, 'Expensive board should cost >= Cheapest board');

  for (const b of exp.boards) assertValidBoard(b, { level: 10, emblems: emb, style: 'expensive' });
  for (const b of chp.boards) assertValidBoard(b, { level: 10, emblems: emb, style: 'cheap' });
  for (const b of no5.boards) assertValidBoard(b, { level: 9, emblems: emb, style: 'no5' });

  // Include & Exclude constraints
  const constrained = solver.solveBestBoard({
    level: 10,
    emblems: { Arcanist: 1, Slayer: 1 },
    included: ['Smeech'],
    excluded: ['Vi'],
    maxBoards: 4,
  });
  assert.equal(constrained.error, null);
  assert.ok(constrained.boards.length > 0);
  for (const b of constrained.boards) {
    assertValidBoard(b, {
      level: 10,
      emblems: { Arcanist: 1, Slayer: 1 },
      included: ['Smeech'],
      excluded: ['Vi'],
    });
  }

  // Over-slot included error
  const over = solver.solveBestBoard({
    level: 7,
    included: ['Alune', 'Neeko', 'Ziggs', 'Jax', 'Lucian', 'Leona', 'Mel', 'Vi'],
  });
  assert.match(over.error, /exceeds 7 board slots/);
  assert.deepEqual(over.boards, []);
});

test('solveEmblemChoice ranks craftable and armory emblems accurately with valid boards', () => {
  const res = solver.solveEmblemChoice({
    level: 10,
    emblems: { Arcanist: 1 },
    craftFrom: 'either',
    style: 'expensive',
    includeUnlocks: true,
  });
  assert.equal(res.error, null);
  assert.equal(res.baselineActive, 13);
  assert.equal(res.choices.length, 16);

  // Top choices must unlock 14 traits (+1)
  assert.equal(res.choices[0].maxActive, 14);
  assert.equal(res.choices[0].delta, 1);
  assert.deepEqual(res.choices[0].unlockedKeyRungs, [14]);

  for (let i = 0; i < res.choices.length; i++) {
    const ch = res.choices[i];
    assert.ok(ch.emblem.source === 'spatula' || ch.emblem.source === 'pan');
    assert.ok(ch.bestBoard, `Missing bestBoard for ${ch.emblem.trait}`);
    assertValidBoard(ch.bestBoard, {
      level: 10,
      emblems: { Arcanist: 1, [ch.emblem.trait]: (ch.emblem.trait === 'Arcanist' ? 2 : 1) },
      style: 'expensive',
      includeUnlocks: true,
    });
    assert.equal(ch.bestBoard.active, ch.maxActive);
    if (i > 0) {
      assert.ok(res.choices[i - 1].maxActive >= ch.maxActive, 'Choices must be sorted by descending maxActive');
    }
  }

  const spatOnly = solver.solveEmblemChoice({ level: 9, emblems: {}, craftFrom: 'spatula' });
  assert.equal(spatOnly.choices.length, 8);
  assert.ok(spatOnly.choices.every((c) => c.emblem.source === 'spatula'));

  const panOnly = solver.solveEmblemChoice({ level: 9, emblems: {}, craftFrom: 'pan' });
  assert.equal(panOnly.choices.length, 8);
  assert.ok(panOnly.choices.every((c) => c.emblem.source === 'pan'));
});

test('solveTransitions finds zero-drop 9 -> 13 -> 14 climbs and validates step diffs', () => {
  const res = solver.solveTransitions({
    level: 10,
    emblems: { Jazz: 1 },
    style: 'expensive',
    includeUnlocks: true,
  });
  assert.equal(res.error, null);
  assert.deepEqual(res.planRungs.map((s) => s.rung), [9, 13, 14]);
  assert.ok(res.routes.length > 0);
  assert.equal(res.routes[0].totalDrops, 0, 'Jazz emblem Lv10 should have a 0-drop 9 -> 13 -> 14 route');

  for (const route of res.routes) {
    assert.equal(route.steps.length, 3);
    let dropSum = 0;
    for (let i = 0; i < route.steps.length; i++) {
      const step = route.steps[i];
      assertValidBoard(step.board, { level: step.level, emblems: { Jazz: 1 }, style: 'expensive' });
      assert.ok(step.board.active >= step.rung, `Step rung ${step.rung} got only ${step.board.active} active`);
      if (i > 0) {
        const prevUnits = new Set(route.steps[i - 1].board.units);
        const curUnits = new Set(step.board.units);
        const expectedAdded = step.board.units.filter((u) => !prevUnits.has(u));
        const expectedDropped = route.steps[i - 1].board.units.filter((u) => !curUnits.has(u));
        assert.deepEqual(step.diff.added, expectedAdded);
        assert.deepEqual(step.diff.dropped, expectedDropped);
        dropSum += expectedDropped.length;
      }
    }
    assert.equal(route.totalDrops, dropSum);
  }

  // Same-level 13 -> 14 when 2 emblems hit 14 at Lv9
  const lv9Cap = solver.solveTransitions({
    level: 9,
    emblems: { Jazz: 1, Juggernaut: 1 },
    style: 'cheap',
    includeUnlocks: true,
  });
  assert.equal(lv9Cap.error, null);
  assert.deepEqual(lv9Cap.planRungs.map((s) => [s.rung, s.level]), [[9, 7], [13, 9], [14, 9]]);
  assert.ok(lv9Cap.routes.length > 0);
  assert.equal(lv9Cap.routes[0].steps[2].diff.sameBoard, true);
});
