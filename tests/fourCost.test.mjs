import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { SET18_EMBLEMS } from '../src/config/constants.js';
import { createFourCostSolver } from '../src/solvers/fourCost.js';
import { jaccardBigIntMask } from '../src/solvers/traits.js';

const set19Data = JSON.parse(
  fs.readFileSync(new URL('../data/processed/set19_4cost_data.json', import.meta.url), 'utf8'),
);
const set18Data = JSON.parse(
  fs.readFileSync(new URL('../data/processed/set18_4cost_data.json', import.meta.url), 'utf8'),
);

const fc19 = createFourCostSolver(set19Data, {
  setNum: 19,
  hasUnlocks: true,
  teamwide: ['Jazz', 'Prodigy', 'Manager'],
});
const fc18 = createFourCostSolver(set18Data, {
  setNum: 18,
  hasUnlocks: false,
  excluded: [],
  teamwide: ['Invoker'],
  trueTanks: set18Data.trueTanks,
});

function assertValidFourCostBoards(comps, data, locked, level, { excluded = [], noExtraUnlocks = false } = {}) {
  const excludedSet = new Set(excluded);
  const lockedSet = new Set(locked);
  const expectedSize = Math.max(level, locked.length);

  for (const comp of comps) {
    assert.equal(comp.level, expectedSize);
    assert.equal(comp.board.length, expectedSize);
    assert.equal(new Set(comp.board).size, expectedSize, 'Duplicate unit on solved board');
    for (const u of locked) {
      assert.ok(comp.board.includes(u), `Locked unit ${u} missing from board`);
    }
    for (const u of comp.board) {
      assert.ok(data.champs[u], `Unknown unit ${u}`);
      assert.ok(!excludedSet.has(u), `Excluded unit ${u} appeared`);
      if (noExtraUnlocks && !lockedSet.has(u)) {
        assert.ok(!data.champs[u].ul, `Clean style added extra unlock ${u}`);
      }
    }
    if (expectedSize === 8 && comp.lv9Cap) {
      assert.equal(comp.lv9Cap.board.length, 9);
      assert.equal(comp.lv9Cap.addedAt9.length, 1);
      for (const u of comp.board) {
        assert.ok(comp.lv9Cap.board.includes(u), `Lv 9 cap dropped Lv 8 unit ${u}`);
      }
      assert.ok(comp.lv9Cap.board.includes(comp.lv9Cap.addedAt9[0]));
    }
  }
}

test('jaccardBigIntMask computes set overlap correctly', () => {
  assert.equal(jaccardBigIntMask(0b1111n, 0b1111n, 4), 1);
  assert.equal(jaccardBigIntMask(0b1100n, 0b0011n, 4), 0);
  assert.equal(jaccardBigIntMask(0b1110n, 0b1101n, 3), 2 / 4);
});

test('Set 19 solver builds valid Lv 8 and Lv 9 boards with upgrades', () => {
  const excluded = ['Sona', 'Baron Nashor', 'Seraphine', 'Rakan', 'Smeech'];
  const core = set19Data.presets[0].champs;
  const lv8 = fc19.solve(core, { level: 8, styleFilter: 'all', quick: false });
  assert.ok(lv8.length >= 1 && lv8.length <= 5);
  assertValidFourCostBoards(lv8, set19Data, core, 8, { excluded });

  const lv9 = fc19.solve(core, { level: 9, styleFilter: 'all', quick: false });
  assert.ok(lv9.length >= 1 && lv9.length <= 5);
  assertValidFourCostBoards(lv9, set19Data, core, 9, { excluded });

  const quick = fc19.solve(core, { level: 8, styleFilter: 'all', quick: true });
  assert.ok(quick.length <= 1);
});

test('Set 19 solver enforces clean style and auto-pairs Xayah with Wukong', () => {
  const clean = fc19.solve(['Ahri'], { level: 8, styleFilter: 'clean', quick: false });
  assert.ok(clean.length > 0);
  assertValidFourCostBoards(clean, set19Data, ['Ahri'], 8, { noExtraUnlocks: true });

  const wukong = fc19.solve(['Wukong'], { level: 8, styleFilter: 'all', quick: false });
  assert.ok(wukong.length > 0);
  assertValidFourCostBoards(wukong, set19Data, ['Wukong'], 8);
  for (const comp of wukong) {
    assert.ok(comp.board.includes('Xayah'), 'Wukong unlock should auto-pair Xayah');
  }
});

test('Set 18 solver builds valid Lv 8 and Lv 9 boards without unlocks', () => {
  const core = set18Data.presets[0].champs;
  const lv8 = fc18.solve(core, { level: 8, styleFilter: 'all', quick: false });
  assert.ok(lv8.length >= 1 && lv8.length <= 5);
  assertValidFourCostBoards(lv8, set18Data, core, 8);
  for (const comp of lv8) {
    assert.deepEqual(comp.ul, {});
  }

  const lv9 = fc18.solve(core, { level: 9, styleFilter: 'all', quick: false });
  assert.ok(lv9.length >= 1 && lv9.length <= 5);
  assertValidFourCostBoards(lv9, set18Data, core, 9);
});

test('Set 18 emblem table has 8 Spatula, 8 Frying Pan, and 4 Armory emblems matching Set 18 traits', () => {
  assert.equal(SET18_EMBLEMS.length, 20);
  const spat = SET18_EMBLEMS.filter((e) => e.source === 'spatula');
  const pan = SET18_EMBLEMS.filter((e) => e.source === 'pan');
  const armory = SET18_EMBLEMS.filter((e) => e.source === 'armory');
  assert.equal(spat.length, 8);
  assert.equal(pan.length, 8);
  assert.equal(armory.length, 4);
  assert.equal(new Set(spat.map((e) => e.component)).size, 8);
  assert.equal(new Set(pan.map((e) => e.component)).size, 8);
  for (const e of SET18_EMBLEMS) {
    assert.ok(set18Data.traits[e.trait], `Set 18 emblem ${e.trait} missing from dataset`);
  }
});

test('Set 19 and Set 18 4-cost solvers integrate +1 emblems into trait counts and Lv 9 caps', () => {
  const s19 = fc19.solve(['Ahri', 'Leona'], {
    level: 8,
    styleFilter: 'all',
    quick: false,
    emblems: { Arcanist: 1 },
  });
  assert.ok(s19.length >= 1);
  assertValidFourCostBoards(s19, set19Data, ['Ahri', 'Leona'], 8);
  for (const comp of s19) {
    assert.equal(comp.emblemsTotal, 1);
    const arc = comp.tr.find((x) => x[0] === 'Arcanist');
    const arcDead = comp.deadTr.find((x) => x[0] === 'Arcanist');
    assert.ok(arc || arcDead, 'Arcanist emblem must appear in active or inactive traits');
    if (arc) assert.equal(arc[6], 1, 'Arcanist active tuple should carry embCnt=1');
    if (comp.lv9Cap) {
      assert.equal(comp.lv9Cap.emblemsTotal, 1);
    }
  }
  assert.ok(s19.some((c) => c.emblemsUsed === 1), 'At least one Set 19 board should activate Arcanist emblem');

  const s18 = fc18.solve(['Ahri', 'Sett'], {
    level: 8,
    styleFilter: 'all',
    quick: false,
    emblems: { Invoker: 1 },
  });
  assert.ok(s18.length >= 1);
  assertValidFourCostBoards(s18, set18Data, ['Ahri', 'Sett'], 8);
  for (const comp of s18) {
    assert.equal(comp.emblemsTotal, 1);
    if (comp.lv9Cap) assert.equal(comp.lv9Cap.emblemsTotal, 1);
  }
  assert.ok(s18.some((c) => c.emblemsUsed === 1), 'At least one Set 18 board should activate Invoker emblem');
});

