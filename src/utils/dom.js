export function escAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function sortedTraitChamps(node) {
  return node.champs
    .map((ch, idx) => [ch, node.costs[idx]])
    .sort((a, b) => (a[1] - b[1]) || a[0].localeCompare(b[0]));
}
