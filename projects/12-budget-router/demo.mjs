// Asks until five cents are gone. The answers are made up, no model is called.
// Run: node projects/12-budget-router/demo.mjs
import { readFile } from 'node:fs/promises';
import { createRouter } from './router.mjs';

const models = JSON.parse(await readFile(new URL('models.json', import.meta.url), 'utf8'));
const call = async ({ model }) => ({ text: model.includes('haiku') ? 'maybe' : 'yes', usage: { input_tokens: 1000, output_tokens: 200 } });
const router = createRouter({ models, budgetUsd: 0.05, call });

const { text, model } = await router.ask({ prompt: 'Is this a booking? Answer yes or no.', validate: (t) => ['yes', 'no'].includes(t) });
console.log(`"${text}" from ${model}, $${router.spent().toFixed(4)} spent`);
try {
  for (;;) await router.ask({ prompt: 'A hard question', hard: true });
} catch (refused) {
  console.log(refused.message);
}
