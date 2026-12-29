import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { SET18_EMBLEMS, SET19_EMBLEMS } from '../src/config/constants.js';
import { getEmblemIconMeta, initEmblemIcons, renderEmblemIconHTML } from '../src/ui/emblemPicker.js';

const icons = JSON.parse(
  fs.readFileSync(new URL('../data/champ_icons.json', import.meta.url), 'utf8'),
);

initEmblemIcons(icons);

test('data/champ_icons.json maps every Set 19 emblem (22) and Set 18 emblem (20)', () => {
  assert.equal(SET19_EMBLEMS.length, 22);
  assert.equal(SET18_EMBLEMS.length, 20);

  for (const emb of SET19_EMBLEMS) {
    const meta = getEmblemIconMeta(emb.trait, 19);
    assert.ok(
      meta.src.startsWith('https://raw.communitydragon.org/') && meta.src.endsWith('.png'),
      `Missing Set 19 emblem icon for ${emb.trait}: ${meta.src}`,
    );
  }

  for (const emb of SET18_EMBLEMS) {
    const meta = getEmblemIconMeta(emb.trait, 18);
    assert.ok(
      meta.src.startsWith('https://raw.communitydragon.org/') && meta.src.endsWith('.png'),
      `Missing Set 18 emblem icon for ${emb.trait}: ${meta.src}`,
    );
  }
});

test('renderEmblemIconHTML renders image, fallback, selection badge, and stack count', () => {
  const html19 = renderEmblemIconHTML('Beach Pop', {
    setNum: 19,
    size: 'md',
    selected: true,
    count: 2,
    interactive: true,
  });
  assert.match(html19, /t_oceansong19_emblem\.png/);
  assert.match(html19, /DA_Oceansong19_Emblem\.png/);
  assert.match(html19, /emblem-tile-md/);
  assert.match(html19, /is-selected/);
  assert.match(html19, /×2/);

  const html18 = renderEmblemIconHTML('Flora Fatalis', {
    setNum: 18,
    size: 'sm',
    selected: true,
    count: 1,
  });
  assert.match(html18, /t_traititemicon_18_florafatalis\.png/);
  assert.match(html18, /emblem-tile-sm/);
  assert.match(html18, /emblem-badge-check/);
});
