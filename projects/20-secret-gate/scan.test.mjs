import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const script = path.join(import.meta.dirname, 'scan.mjs');
const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const inTemp = (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'scan-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const put = (name, text) => {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    writeFileSync(path.join(dir, name), text);
  };
  const scan = (target = dir) => spawnSync(process.execPath, [script, target], { env, encoding: 'utf8' });
  return { dir, put, scan };
};
// Built from pieces at run time, so no key-shaped string is stored in this file.
const fill = (n, c = 'a') => c.repeat(n), mix = (n, c = 'a1B2') => c.repeat(n).slice(0, n);
const keys = {
  anthropic: ['sk', 'ant', fill(30)].join('-'),
  openai: ['sk', 'proj', fill(30, 'b')].join('-'),
  aws: `AK${'IA'}${fill(16, 'Q')}`,
  github: ['ghp', fill(36, 'c')].join('_'),
  twilio: `auth_token = "${fill(32, 'd')}"`,
  pem: ['-----BEGIN', 'RSA PRIVATE', 'KEY-----'].join(' '),
  assigned: `db_password: "${fill(12, 'e')}"`,
  'url-password': ['postgres://app', `${fill(12, 'f')}@db.invalid/x`].join(':'),
  google: `AI${'za'}${mix(35)}`,
  slack: ['xoxb', '123456789012', mix(24)].join('-'),
  sendgrid: ['SG', mix(22), mix(43)].join('.'),
  telegram: ['123456789', `AA${mix(33)}`].join(':'),
  jwt: [`ey${'J'}${mix(30)}`, `ey${'J'}${mix(40)}`, mix(43)].join('.'),
  bearer: ['Authorization: Bearer', mix(40)].join(' '),
  'env-line': ['DB_PASSWORD', mix(14)].join('='),
};
// Services that put their own short name in front of the key.
const prefixed = [['sk_live', 24], ['whsec', 32], ['sk', 48], ['hf', 34], ['npm', 36], ['gsk', 52], ['r8', 37], ['vcp', 40], ['sbp', 40]].map(([name, n]) => [name, mix(n)].join('_')).concat(['glpat', mix(20)].join('-'));

test('values read from the environment are not findings', (t) => {
  const { put, scan } = inTemp(t);
  put('a.js', 'const apiKey = process.env.OPENAI_API_KEY;\nconst token = `${session.token}`;\nconst url = `postgres://app:${pw}@db/x`;\n');
  assert.equal(scan().status, 0);
});

test('each kind is found with file and line, and the value is masked', (t) => {
  for (const [kind, value] of Object.entries(keys)) {
    const { put, scan } = inTemp(t);
    put('src/a.js', `ok\n${value}\n`);
    const r = scan();
    assert.equal(r.status, 1, kind);
    assert.match(r.stdout, new RegExp(`src/a\\.js:2 ${kind} `), kind);
    assert.ok(!r.stdout.includes(value.slice(-12)), kind);
  }
});

test('allow needs a reason', (t) => {
  const { put, scan } = inTemp(t);
  put('a.js', `${keys.aws} // secret-gate: allow documented sample value\n`);
  assert.equal(scan().status, 0);
  put('a.js', `${keys.aws} // secret-gate: allow\n`);
  assert.equal(scan().status, 1);
  put('a.js', `<!-- ${keys.aws} secret-gate: allow -->\n`);
  assert.equal(scan().status, 1);
});

test('a plain folder flags .env, skips .git and node_modules, keeps .env.example', (t) => {
  const { put, scan } = inTemp(t);
  put('node_modules/x.js', keys.aws);
  put('sub/.git/config', keys.aws);
  put('.env.example', 'API_KEY=\n');
  assert.equal(scan().status, 0);
  put('.env', 'A=1\n');
  assert.match(scan().stdout, /\.env:0 env-file/);
});

test('in a repository an ignored .env is fine and a tracked one is not', (t) => {
  const { dir, put, scan } = inTemp(t);
  const git = (...args) => execFileSync('git', args, { cwd: dir, env });
  git('init', '-q');
  git('config', 'user.name', 'Test User');
  git('config', 'user.email', 'test@example.invalid');
  put('.env', `KEY=${keys.openai}\n`);
  put('.gitignore', '.env\n');
  assert.equal(scan().status, 0);
  git('add', '-f', '.env');
  const r = scan();
  assert.equal(r.status, 1);
  assert.match(r.stdout, /env-file[\s\S]*openai|openai[\s\S]*env-file/);
});

test('a path that does not exist is an error, never a pass', (t) => {
  const { dir, scan } = inTemp(t);
  assert.equal(scan(path.join(dir, 'nope')).status, 2);
});

test('keys that start with the short name of a service are found', (t) => {
  for (const value of prefixed) {
    const { put, scan } = inTemp(t);
    put('a.js', `call('${value}')\n`);
    assert.match(scan().stdout, /a\.js:1 prefixed /, value.slice(0, 6));
  }
});

test('a password without quotes counts in a settings file, not in code', (t) => {
  const { put, scan } = inTemp(t);
  put('a.ts', 'type User = { password: string2text };\npassword: hunter2hunter2\n');
  assert.equal(scan().status, 0);
  put('compose.yml', 'db:\n  password: hunter2hunter2\n');
  assert.match(scan().stdout, /compose\.yml:2 config-line/);
});

test('stand-ins, names and ordinary code are not findings', (t) => {
  const { put, scan } = inTemp(t);
  put('.env.example', 'API_KEY=your_key_goes_here1\nDB_PASSWORD=change-me-please\nNEXT_PUBLIC_MAP_KEY=pk1234567890\nSTRIPE_SECRET_KEY=\n');
  put('a.py', 'API_KEY = os.environ["API_KEY"]\nSECRET_KEY = settings.secret_key\nheaders = {"Authorization": f"Bearer {token}"}\n');
  put('a.js', 'const agent = process.env.npm_config_user_agent;\nel.className = "sk-loading-spinner-with-a-long-name";\nconst password = "your-password-here";\n');
  put('package-lock.json', `{ "integrity": "sha512-${mix(86)}==" }\n`);
  const r = scan();
  assert.equal(r.status, 0, r.stdout);
});

test('a key that was deleted is still found in its old commit, and a live one is reported once', (t) => {
  const { dir, put, scan } = inTemp(t);
  const git = (...args) => execFileSync('git', args, { cwd: dir, env });
  git('init', '-q');
  assert.equal(scan().status, 0, 'a repository without commits');
  git('config', 'user.name', 'Test User');
  git('config', 'user.email', 'test@example.invalid');
  put('src/my file.js', `ok\n${keys.aws}\n`);
  git('add', '.');
  git('commit', '-qm', 'one');
  assert.match(scan().stdout, /STOP: 1 findings in 1 files and 1 commits/);
  put('src/my file.js', 'ok\n');
  git('commit', '-qam', 'two');
  const r = scan();
  assert.equal(r.status, 1);
  assert.match(r.stdout, /src\/my file\.js in commit [0-9a-f]+ aws /);
  assert.match(r.stdout, /Change it at the service/);
});
