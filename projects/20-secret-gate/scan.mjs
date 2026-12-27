// Secret gate: stop before a push when a key or a publishable .env file is in the way.
// Run: node scan.mjs [files or folders]     Exit 0 clean, 1 finding, 2 could not scan
// A repository is read twice: the files git would publish, and every line its commits ever added.
// Let one line through with a comment: secret-gate: allow <reason>
// Guide: README.md in this folder
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const RULES = {
  anthropic: /\bsk-ant-[\w-]{20,}/,
  openai: /\bsk-(?:(?:proj|svcacct)-[\w-]{20,}|(?!ant-)(?=[\w-]*\d)[\w-]{20,})/,
  aws: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
  github: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_\w{50,})/,
  twilio: /auth_?token\w*["']?\s*[:=]\s*["']?[0-9a-f]{32}\b|\bSK[0-9a-f]{32}\b/i,
  google: /\bAIza[\w-]{35}|\bGOCSPX-[\w-]{20,}|\bya29\.[\w-]{20,}/,
  slack: /\bxox[a-z]-[\w-]{10,}|\bxapp-[\w-]{10,}|hooks\.slack\.com\/services\/\w+\/\w+\/\w+/,
  // Services that put their own short name in front: Stripe, ElevenLabs, Hugging Face, npm, Groq, Replicate, Vercel, Supabase and others.
  prefixed: /\b(?:[sr]k(?:_live|_test)?|whsec|hf|npm|gsk|r8|vc[a-z]|sbp|sb_secret|figd|ntn|lin_api|shp[a-z]{2}|dop_v1)_(?=[A-Za-z]*\d)[A-Za-z0-9]{20,}|\b(?:glpat|nvapi|xai|pplx|tvly)-[\w-]{20,}/,
  sendgrid: /\bSG\.[\w-]{16,}\.[\w-]{16,}/,
  telegram: /\b\d{8,10}:AA[\w-]{32,}/,
  jwt: /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/,
  bearer: /\bBearer\s+(?=[\w.~+/-]*\d)[\w.~+/-]{20,}/,
  pem: /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  // A quoted literal only, so process.env.X and ${X} pass.
  assigned: /(?:password|passwd|secret|token|api_?key)\w*["']?\s*[:=]\s*(["'`])(?!\$\{)[^"'`\s]{8,}\1/i,
  // NAME=value without quotes and spaces, as in .env files and shell lines. Names that say PUBLIC are meant to be seen.
  'env-line': /^\s*(?:export\s+|set\s+|ENV\s+|-\s*)?(?!\w*PUBLI)[A-Z][A-Z0-9_]*(?:PASSWORD|PASSWD|SECRET|TOKEN|KEY)[A-Z0-9_]*=[^\s"'`$<{([]{8,}\s*(?:#.*)?$/,
  // A password inside a URL, as in a database connection string.
  'url-password': /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@'"]*:(?![$<{])[^\s/@'"]+@/i,
};
// The same without quotes in a YAML or INI file. In code this shape is a type or a variable, so it only counts there.
const CONFIG = { file: /\.(ya?ml|toml|ini|cfg|conf|properties)$/i, line: /^\s*-?\s*[\w-]*(?:password|passwd|secret|token|api[_-]?key)[\w-]*\s*[:=]\s*(?=[^\s"'$<{([]*\d)[^\s"'$<{([]{8,}\s*(?:#.*)?$/i };
// Stand-ins people write into examples.
const STAND_IN = /[:=]\s*["'`]?(?:your|my|the|some|change|replace|example|placeholder|dummy|fake|xxx|\*\*\*|\.\.\.|todo|insert|paste)/i;
const ALLOW = /secret-gate:\s*allow\s+[A-Za-z0-9]/;
const SKIP = new Set(['.git', 'node_modules']);

const git = (dir, ...args) => execFileSync('git', ['-C', dir, '-c', 'core.quotepath=false', ...args], { encoding: 'utf8', maxBuffer: 2 ** 30, stdio: ['ignore', 'pipe', 'ignore'] });
const inRepo = (dir) => existsSync(path.join(dir, '.git')) || (path.dirname(dir) !== dir && inRepo(path.dirname(dir)));
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (SKIP.has(e.name)) return [];
  if (e.isDirectory()) return walk(path.join(dir, e.name));
  return e.isFile() ? [path.join(dir, e.name)] : [];
});

// Inside a repository, look only at what git would publish: tracked files and new ones not ignored.
function filesIn(target) {
  if (!statSync(target).isDirectory()) return [target];
  if (!inRepo(target)) return walk(target);
  return git(target, 'ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean).map((name) => path.join(target, name)).filter((file) => existsSync(file));
}

const masked = (value) => `${value.trim().slice(0, 4)}...(${value.trim().length} chars)`;
const envFile = (name) => /^\.env(\.(?!example$|sample$|template$).+)?$/.test(path.basename(name));
function secretsIn(line, name) {
  if (ALLOW.test(line)) return [];
  const hits = Object.entries(RULES).map(([kind, rule]) => [kind, line.match(rule)?.[0]]).filter(([kind, value]) => value && !(['assigned', 'env-line'].includes(kind) && STAND_IN.test(value)));
  if (!hits.length && CONFIG.file.test(name) && CONFIG.line.test(line) && !STAND_IN.test(line)) hits.push(['config-line', line]);
  return hits;
}
const findings = (file) => [...(envFile(file) ? [[0, 'env-file', '(whole file)']] : []),
  ...readFileSync(file, 'utf8').split('\n').flatMap((line, i) => secretsIn(line.trimEnd(), file).map(([kind, value]) => [i + 1, kind, masked(value)]))];

// Deleting a key from a file does not take it out of the commits before. Whoever gets the repository gets those too.
function history(target) {
  if (!statSync(target).isDirectory() || !inRepo(target)) return { commits: 0, found: [] };
  let commit = '', name = '', commits = 0;
  const found = new Map(), add = (kind, value) => found.set([commit, name, kind, value].join(' '), { commit, file: path.join(target, name), kind, value });
  for (const line of git(target, 'log', '--all', '--relative', '-p', '-U0', '--no-color', '--no-ext-diff', '--no-textconv', '--format=%x00%h', '--', '.').split('\n')) {
    if (line.startsWith('\0')) { commit = line.slice(1).trim(); commits += 1; }
    else if (line.startsWith('+++ ')) { name = line.slice(4).trim().replace(/^b\//, ''); if (envFile(name)) add('env-file', '(whole file)'); }
    else if (line.startsWith('+')) for (const [kind, value] of secretsIn(line.slice(1).trimEnd(), name)) add(kind, masked(value));
  }
  return { commits, found: [...found.values()] };
}

try {
  const targets = (process.argv.length > 2 ? process.argv.slice(2) : ['.']).map((t) => path.resolve(t));
  const files = targets.flatMap(filesIn), show = (file) => path.relative(process.cwd(), file).replaceAll('\\', '/');
  const now = files.flatMap((file) => findings(file).map(([line, kind, value]) => ({ file, line, kind, value })));
  const past = targets.map(history), commits = past.reduce((n, p) => n + p.commits, 0);
  // A key that is still in its file is reported once, there.
  const old = past.flatMap((p) => p.found).filter((p) => !now.some((n) => n.file === p.file && n.kind === p.kind && n.value === p.value));
  for (const f of now) console.log(`${show(f.file)}:${f.line} ${f.kind} ${f.value}`);
  for (const f of old) console.log(`${show(f.file)} in commit ${f.commit} ${f.kind} ${f.value}`);
  if (old.length) console.log('A key in an old commit is published with the repository. Change it at the service: deleting the line does not take it back.');
  const hits = now.length + old.length;
  console.log(`${hits ? 'STOP' : 'CLEAN'}: ${hits} findings in ${files.length} files${commits ? ` and ${commits} commits` : ''}`);
  process.exitCode = hits ? 1 : 0;
} catch (error) {
  console.error(`could not scan: ${error.message}`);
  process.exitCode = 2;
}
