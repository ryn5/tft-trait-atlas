import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { EMBLEM_ENSEMBLE_PRESETS, S19_EMBLEMS } from '../src/config/constants.js';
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
  assert.ok(synRes.length >= 3 && synRes.length <= 6);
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

test('respects locked core units, Wukong auto-pairing, clean style, and Smeech 9-trait angle', () => {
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

  const wukong = solver.solve(['Pentakill', 'Bodyguard', 'Jazz'], ['Wukong'], { level: 8, styleFilter: 'trifecta' });
  assert.ok(wukong.length > 0);
  for (const comp of wukong) {
    assert.ok(comp.board.includes('Xayah'), 'Locking Wukong should auto-pair Xayah');
  }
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

