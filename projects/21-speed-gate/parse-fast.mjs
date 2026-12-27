// The new version, after the Vercel rules js-hoist-regexp, js-combine-iterations (covers js-flatmap-filter),
// js-set-map-lookups (no more codes.includes) and js-index-maps (no more one filter per code).
// No split, one exec scan of the whole log (ledger.md). The trailing ".*" keeps "first match per line only".
const STATUS = /" (\d{3}) .*/g;

export function countByStatus(log) {
  const counts = new Map();
  let match;
  STATUS.lastIndex = 0;
  while ((match = STATUS.exec(log))) counts.set(match[1], (counts.get(match[1]) ?? 0) + 1);
  return Object.fromEntries([...counts].sort());
}
