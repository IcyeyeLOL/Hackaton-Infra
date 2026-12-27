import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createRouter, priceOf } from './router.mjs';

const models = JSON.parse(await readFile(path.join(import.meta.dirname, 'models.json'), 'utf8'));
const usage = { input_tokens: 1000, output_tokens: 200 };
const stub = (answer = () => 'yes') => {
  const seen = [];
  const call = async ({ model }) => {
    seen.push(model);
    return { text: answer(model), usage };
  };
  return { seen, call };
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const worstHaiku = priceOf(models.models['claude-haiku-5-5'], { input_tokens: 0, cache_creation_input_tokens: 1002, output_tokens: 1024 });

test('default is the cheap model, billed from token counts', async () => {
  const { seen, call } = stub();
  const router = createRouter({ models, budgetUsd: 1, call });
  await router.ask({ prompt: 'hi' });
  assert.deepEqual(seen, ['claude-haiku-5-5']);
  near(router.spent(), (1000 * 0.1 + 200 * 0.5) / 1e6);
  near(router.remaining(), 1 - router.spent());
});

test('hard starts one level up, a rejected answer climbs one level once', async () => {
  const { seen, call } = stub(() => 'no');
  const router = createRouter({ models, budgetUsd: 1, call });
  const r = await router.ask({ prompt: 'hi', validate: (t) => t === 'yes' });
  assert.equal(r.ok, false);
  assert.equal(r.model, 'claude-sonnet-5-6');
  await router.ask({ prompt: 'hi', hard: true });
  assert.deepEqual(seen, ['claude-haiku-5-5', 'claude-sonnet-5-6', 'claude-sonnet-5-6']);
});

test('refuses a call that could pass the budget and says what is left', async () => {
  const { seen, call } = stub();
  const router = createRouter({ models, budgetUsd: 0.001, call });
  await assert.rejects(router.ask({ prompt: 'hi', hard: true }), /\$0\.0010 left/);
  await assert.rejects(router.ask({ prompt: 'hi', maxTokens: NaN }), /budget/);
  assert.equal(seen.length, 0);
});

test('a refused escalation keeps the cheap call on the bill', async () => {
  const { seen, call } = stub(() => 'no');
  const router = createRouter({ models, budgetUsd: 0.001, call });
  await assert.rejects(router.ask({ prompt: 'hi', validate: () => false }), /budget: claude-sonnet-5-6/);
  assert.equal(seen.length, 1);
  assert.ok(router.spent() > 0);
});

test('parallel asks cannot overspend together', async () => {
  const { seen, call } = stub();
  const router = createRouter({ models, budgetUsd: 0.001, call });
  const out = await Promise.allSettled([1, 2, 3].map(() => router.ask({ prompt: 'hi' })));
  assert.equal(seen.length, 1);
  assert.equal(out.filter((o) => o.status === 'rejected').length, 2);
});

test('a failed call or missing token counts are billed at the worst case', async () => {
  for (const call of [async () => ({ text: 'yes' }), async () => { throw new Error('boom'); }]) {
    const router = createRouter({ models, budgetUsd: 1, call });
    await router.ask({ prompt: 'hi' }).catch((err) => assert.equal(err.message, 'boom'));
    near(router.spent(), worstHaiku);
  }
});

test('cache tokens are billed and long Haiku prompts use the higher tier', () => {
  const haiku = models.models['claude-haiku-5-5'];
  near(priceOf(haiku, { input_tokens: 10, output_tokens: 0, cache_read_input_tokens: 100000 }), (10 * 0.5 + 100000 * 0.05) / 1e6);
  near(priceOf(haiku, { input_tokens: 100000, output_tokens: 1000 }), (100000 * 0.1 + 1000 * 0.5) / 1e6);
});
