import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { SMEECH_PRESETS } from '../src/config/constants.js';
import {
  SET18_TEAM_CODES,
  SET19_AKALI_TD_CODE,
  SET19_TEAM_CODES,
  decodeTeamCode,
  encodeTeamCode,
  inferAkaliTraitFromActive,
  renderCopyTeamCodeBtnHTML,
} from '../src/utils/teamCode.js';

const set19Data = JSON.parse(
  fs.readFileSync(new URL('../data/processed/set19_4cost_data.json', import.meta.url), 'utf8'),
);
const set18Data = JSON.parse(
  fs.readFileSync(new URL('../data/processed/set18_4cost_data.json', import.meta.url), 'utf8'),
);
const collabData = JSON.parse(
  fs.readFileSync(new URL('../data/processed/collab_web_data.json', import.meta.url), 'utf8'),
);

test('SET19_TEAM_CODES and SET18_TEAM_CODES cover every champion with unique 3-hex IDs', () => {
  const s19Hexes = Object.values(SET19_TEAM_CODES);
  assert.equal(new Set(s19Hexes).size, s19Hexes.length, 'Duplicate hex code in SET19_TEAM_CODES');
  for (const hex of s19Hexes) assert.match(hex, /^[0-9A-F]{3}$/);
  assert.match(SET19_AKALI_TD_CODE, /^[0-9A-F]{3}$/);

  for (const name of Object.keys(set19Data.champs)) {
    assert.ok(SET19_TEAM_CODES[name], `Missing Set 19 team code for ${name}`);
  }
  for (const name of Object.keys(collabData.champs)) {
    assert.ok(SET19_TEAM_CODES[name], `Missing Set 19 team code for Collab champ ${name}`);
  }

  const s18Hexes = Object.values(SET18_TEAM_CODES);
  assert.equal(new Set(s18Hexes).size, s18Hexes.length, 'Duplicate hex code in SET18_TEAM_CODES');
  for (const hex of s18Hexes) assert.match(hex, /^[0-9A-F]{3}$/);

  for (const name of Object.keys(set18Data.champs)) {
    assert.ok(SET18_TEAM_CODES[name], `Missing Set 18 team code for ${name}`);
  }
});

test('decodeTeamCode and encodeTeamCode match all 9 TFTAcademy Set 19 SMEECH_PRESETS', () => {
  for (const preset of SMEECH_PRESETS) {
    const decoded = decodeTeamCode(preset.code);
    assert.ok(decoded, `Failed to decode ${preset.label}`);
    assert.equal(decoded.setNum, 19);
    const decodedNoSmeech = new Set(decoded.champs.filter((u) => u !== 'Smeech'));
    assert.deepEqual(decodedNoSmeech, new Set(preset.champs), `Mismatch for ${preset.label}`);

    const reEncoded = encodeTeamCode(decoded.champs, { setNum: 19 });
    assert.equal(reEncoded, preset.code, `Re-encoded team code did not match ${preset.label}`);
  }
});

test('encodeTeamCode formats 10-slot padded codes, deduplicates, caps at 10, and handles Akali variants', () => {
  const kdaCode = encodeTeamCode(['Ahri', 'Akali', 'Ahri'], { setNum: 19 });
  assert.match(kdaCode, /^02[0-9A-F]{30}TFTSet19$/);
  assert.equal(kdaCode, '023E93EC000000000000000000000000TFTSet19');

  const tdCode = encodeTeamCode(['Akali', 'Yasuo'], { setNum: 19, akaliTrait: 'True Damage' });
  assert.equal(tdCode, `02${SET19_AKALI_TD_CODE}43D000000000000000000000000TFTSet19`);

  const twelveChamps = Object.keys(set19Data.champs).slice(0, 12);
  const capped = encodeTeamCode(twelveChamps, { setNum: 19 });
  assert.match(capped, /^02[0-9A-F]{30}TFTSet19$/);
  assert.equal(decodeTeamCode(capped).champs.length, 10);

  const s18Code = encodeTeamCode(['Ahri', 'Sett'], { setNum: 18 });
  assert.match(s18Code, /^02[0-9A-F]{30}TFTSet18$/);
  assert.deepEqual(decodeTeamCode(s18Code), { setNum: 18, champs: ['Ahri', 'Sett'] });

  assert.equal(encodeTeamCode([], { setNum: 19 }), null);
});

test('inferAkaliTraitFromActive and renderCopyTeamCodeBtnHTML behave accurately', () => {
  assert.equal(inferAkaliTraitFromActive([['True Damage', 3], ['Slayer', 2]]), 'True Damage');
  assert.equal(inferAkaliTraitFromActive([{ t: 'True Damage' }, { t: 'K/DA' }]), null);
  assert.equal(inferAkaliTraitFromActive([{ t: 'K/DA' }]), null);

  const btnHTML = renderCopyTeamCodeBtnHTML(['Kayle', 'Yorick'], { setNum: 19 });
  assert.match(btnHTML, /data-copy-team-code="0240D43F000000000000000000000000TFTSet19"/);
  assert.match(btnHTML, /Copy Code/);
});
