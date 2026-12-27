// The old version: a new RegExp per line, then one filter pass per status code.
export function countByStatus(log) {
  const rows = log.split('\n')
    .map((line) => line.match(new RegExp('" (\\d{3}) ')))
    .filter((match) => match !== null)
    .map((match) => match[1]);
  const codes = [];
  for (const code of rows) if (!codes.includes(code)) codes.push(code);
  return Object.fromEntries(codes.sort().map((code) => [code, rows.filter((row) => row === code).length]));
}
