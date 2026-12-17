import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { SMEECH_PRESETS } from '../src/config/constants.js';
import { createSmeechSolver } from '../src/solvers/smeech.js';
import { highestBreakpoint, isSplashOneTrait, popcount32, resolveAkaliTraitId } from '../src/solvers/traits.js';

const set19Data = JSON.parse(
  fs.readFileSync(new URL('../data/processed/set19_4cost_data.json', import.meta.url), 'utf8'),
);
const solver = createSmeechSolver(set19Data);

function countActiveIndependent(board, { kdaTwo = false, emblems = {} } = {}) {
  const counts = {};
  for (const [t, c] of Object.entries(emblems)) {
    if (c > 0 && set19Data.traits[t]) counts[t] = (counts[t] || 0) + Math.min(3, c);
  }
  let hasAkali = false;
  for (const u of board) {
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

function assertValidSolution(res, { avail, pinned = [], level, target = 9, kdaTwo = false, emblems = {} }) {
  assert.equal(res.error, null);
  const availSet = new Set(avail);
  const excluded = new Set(['Smeech', 'Sona', 'Baron Nashor']);

  const recomputedByM = new Array(level + 1).fill(0);
  for (let i = 0; i < res.results.length; i++) {
    const b = res.results[i];
    const allUnits = [...b.availUnits, ...b.missingUnits];
    assert.equal(new Set(allUnits).size, allUnits.length, 'Duplicate unit on board');
    assert.equal(allUnits.length + b.flexSlots, level, 'Board slots must equal level');
    assert.equal(b.missingUnits.length, b.missing, 'missing count mismatch');
    recomputedByM[b.missing]++;

    for (const u of allUnits) {
      assert.ok(!excluded.has(u), `Excluded unit ${u} appeared`);
    }
    for (const u of b.availUnits) {
      assert.ok(availSet.has(u), `availUnit ${u} not in owned pool`);
    }
    for (const u of b.missingUnits) {
      assert.ok(!availSet.has(u), `missingUnit ${u} is already owned`);
      assert.ok(!set19Data.champs[u].ul, `missingUnit ${u} must be shop-ready (non-unlock)`);
    }
    for (const p of pinned) {
      assert.ok(b.availUnits.includes(p), `Pinned unit ${p} missing from board`);
    }

    const expectedMissingCost = b.missingUnits.reduce((s, u) => s + set19Data.champs[u].c, 0);
    assert.equal(b.mCost, expectedMissingCost);

    const active = countActiveIndependent(allUnits, { kdaTwo, emblems });
    assert.equal(b.active, active, 'Active trait count mismatch');
    assert.equal(b.activeTraits.length, active, 'activeTraits length mismatch');
    assert.ok(active >= target, `Expected >= ${target} active traits, got ${active}`);

    const ownedActive = countActiveIndependent(b.availUnits, { kdaTwo, emblems });
    assert.equal(b.ownedActive, ownedActive, 'Owned active trait count mismatch');
    const hasOwnedAkali = b.availUnits.includes('Akali');
    for (const tr of b.activeTraits) {
      assert.equal(tr.isOwnedActive, tr.ownedCnt >= tr.minBp, `isOwnedActive mismatch for ${tr.t}`);
      const akaliSlack = hasOwnedAkali && (tr.t === 'K/DA' || tr.t === 'True Damage') ? 1 : 0;
      assert.ok(tr.ownedCnt <= tr.cnt + akaliSlack, `ownedCnt exceeds cnt for ${tr.t}`);
      if (tr.isOwnedActive) assert.ok(tr.ownedBp >= tr.minBp, `ownedBp below minBp for ${tr.t}`);
      else assert.equal(tr.ownedBp, 0, `inactive trait ${tr.t} should have ownedBp 0`);
    }

    if (i > 0) {
      const prev = res.results[i - 1];
      assert.ok(prev.missing <= b.missing, 'Boards must be sorted by fewest missing units');
      if (prev.missing === b.missing) {
        assert.ok(prev.mMaxCost <= b.mMaxCost, 'Same missing tier should sort by mMaxCost');
        if (prev.mMaxCost === b.mMaxCost) {
          assert.ok(prev.mCost <= b.mCost, 'Same mMaxCost should sort by mCost');
        }
      }
    }
  }
  assert.deepEqual(res.countByM, recomputedByM);
  if (res.results.length > 0) {
    assert.equal(res.minMissing, res.results[0].missing);
  }
}

test('shared trait helpers behave accurately', () => {
  assert.equal(popcount32(0), 0);
  assert.equal(popcount32(0b101101), 4);
  assert.equal(isSplashOneTrait([1, 3, 5]), true);
  assert.equal(isSplashOneTrait([1]), false);
  assert.equal(isSplashOneTrait([2, 4]), false);
  assert.equal(highestBreakpoint([2, 4, 6], 5), 4);
  assert.equal(highestBreakpoint([2, 4, 6], 1, 0), 0);
  assert.equal(resolveAkaliTraitId(1, 2, 1, 1, 3, 2), 2);
  assert.equal(resolveAkaliTraitId(1, 2, 2, 0, 3, 2), 1);
  assert.equal(resolveAkaliTraitId(1, 2, 2, 2), 1);
});

test('excludes Smeech, Sona, and Baron Nashor from solver pool', () => {
  assert.ok(!solver.champs.includes('Smeech'));
  assert.ok(!solver.champs.includes('Sona'));
  assert.ok(!solver.champs.includes('Baron Nashor'));
});

test('solves empty owned pool at Lv 9 with cheapest shop-ready boards', () => {
  const res = solver.solve([], { level: 9, target: 9 });
  assert.ok(res.results.length > 0);
  assertValidSolution(res, { avail: [], level: 9, target: 9 });
});

test('solves owned pool across Lv 8, 9, and 10', () => {
  const avail = [
    'Annie', 'Lillia', 'Kennen', 'Neeko', 'Ekko', 'Bard',
    'Sett', 'Yone', 'Ahri', "Kai'Sa", "K'Sante", 'Seraphine', 'Thresh', 'Jax',
  ];
  for (const level of [8, 9, 10]) {
    const res = solver.solve(avail, { level, target: 9 });
    assertValidSolution(res, { avail, level, target: 9 });
    if (level >= 9) assert.ok(res.results.length > 0);
  }
});

test('respects pinned units and errors when over board size', () => {
  const avail = ['Annie', 'Lillia', 'Kennen', 'Neeko', 'Ekko', 'Bard', 'Sett', 'Yone', 'Ahri', 'Thresh'];
  const pinned = ['Ahri', 'Bard'];
  const res = solver.solve(avail, { level: 9, target: 9, pinned });
  assert.ok(res.results.length > 0);
  assertValidSolution(res, { avail, pinned, level: 9, target: 9 });

  const over = solver.solve(avail, { level: 8, pinned: avail.slice(0, 9) });
  assert.match(over.error, /exceeds Level 8/);
  assert.deepEqual(over.results, []);
});

test('supports emblems, kdaTwo rule, Akali dynamic trait, and reduced targets', () => {
  const avail = ['Akali', 'Ahri', 'Evelynn', 'Lillia', 'Neeko', 'Ekko', 'Senna', 'Bard', 'Sett', 'Kennen', 'Annie'];
  const emblems = { Jazz: 1, 'True Damage': 1 };
  const res = solver.solve(avail, { level: 9, target: 9, kdaTwo: true, emblems });
  assert.ok(res.results.length > 0);
  assertValidSolution(res, { avail, level: 9, target: 9, kdaTwo: true, emblems });

  const lowTarget = solver.solve(avail.slice(0, 8), { level: 9, target: 7 });
  assert.ok(lowTarget.results.length > 0);
  assertValidSolution(lowTarget, { avail: avail.slice(0, 8), level: 9, target: 7 });
});

test('all saved SMEECH_PRESETS are valid and solvable at Lv 9', () => {
  const pool = new Set(solver.champs);
  assert.equal(SMEECH_PRESETS.length, 9);
  for (const preset of SMEECH_PRESETS) {
    assert.match(preset.code, /^02[0-9A-F]{30}TFTSet19$/);
    assert.equal(new Set(preset.champs).size, preset.champs.length, `${preset.label} has duplicate champs`);
    assert.ok(preset.champs.length === 8, `${preset.label} should hold 8 non-Smeech units`);
    for (const u of preset.champs) {
      assert.ok(pool.has(u), `${preset.label} contains invalid/excluded unit ${u}`);
    }
    for (const u of preset.icons) {
      assert.ok(preset.champs.includes(u), `${preset.label} icon ${u} not in champs`);
    }
    const res = solver.solve(preset.champs, { level: 9, target: 9 });
    assert.ok(res.results.length > 0, `${preset.label} returned no Lv 9 boards`);
    assertValidSolution(res, { avail: preset.champs, level: 9, target: 9 });
  }
});
