const DATA_BASE = new URL('../../data/', import.meta.url);

const cache = {
  atlas: null,
  icons: null,
  collab: null,
  set18: null,
  set19: null,
};

const pending = new Map();

async function fetchJSON(relPath) {
  if (pending.has(relPath)) return pending.get(relPath);
  const url = new URL(relPath, DATA_BASE);
  const req = fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to load ${relPath} (HTTP ${res.status})`);
      return res.json();
    })
    .catch((err) => {
      pending.delete(relPath);
      throw err;
    });
  pending.set(relPath, req);
  return req;
}

export async function loadAtlas() {
  if (!cache.atlas) cache.atlas = await fetchJSON('processed/atlas_data.json');
  return cache.atlas;
}

export async function loadIcons() {
  if (!cache.icons) cache.icons = await fetchJSON('champ_icons.json?v=7');
  return cache.icons;
}

export async function loadCollab() {
  if (!cache.collab) cache.collab = await fetchJSON('processed/collab_web_data.json');
  return cache.collab;
}

export async function loadFourCost(setNum) {
  const key = setNum === 18 ? 'set18' : 'set19';
  const file = setNum === 18 ? 'processed/set18_4cost_data.json' : 'processed/set19_4cost_data.json';
  if (!cache[key]) cache[key] = await fetchJSON(file);
  return cache[key];
}

export function preloadTooltipDatasets() {
  loadFourCost(19).catch(() => {});
  loadFourCost(18).catch(() => {});
}

export function getCachedData() {
  return cache;
}
