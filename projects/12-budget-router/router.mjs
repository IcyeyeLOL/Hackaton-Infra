// Cheap model first, one level up when hard or rejected, never past the budget.
// Use: createRouter({ models, budgetUsd, call }).ask({ prompt, hard, validate, maxTokens })
// Test: node --test "projects/12-budget-router/*.test.mjs"
// Guide: README.md in this folder

export function priceOf(model, usage) {
  const { input_tokens: fresh, output_tokens: out, cache_creation_input_tokens: write = 0, cache_read_input_tokens: read = 0 } = usage;
  // input_tokens is only the uncached part, so the prompt size is the sum of all three.
  const p = model.longPrompt && fresh + write + read > model.longPrompt.above ? model.longPrompt : model;
  // shortcut: every cache write is billed at the 1 hour rate (2x), split by TTL if that matters.
  return (fresh * p.input + write * p.input * 2 + read * p.cacheRead + out * p.output) / 1e6;
}

export function createRouter({ models, budgetUsd, call }) {
  let spent = 0;
  const remaining = () => budgetUsd - spent;

  async function run(id, prompt, maxTokens) {
    const model = models.models[id];
    // Upper estimate: a token is at least one byte, plus 1000 for framing, all billed as cache writes (the dearest input).
    const worst = priceOf(model, { input_tokens: 0, cache_creation_input_tokens: Buffer.byteLength(prompt) + 1000, output_tokens: maxTokens });
    // Written this way round so that a NaN estimate or budget refuses.
    if (!(worst <= remaining())) {
      throw new Error(`budget: ${id} could cost $${worst.toFixed(4)}, $${remaining().toFixed(4)} left`);
    }
    // Charged up front, so parallel asks cannot overspend together and a failed call stays paid.
    spent += worst;
    const reply = await call({ model: id, prompt, maxTokens });
    const real = reply.usage ? priceOf(model, reply.usage) : NaN;
    if (Number.isFinite(real)) spent += real - worst;
    return reply.text;
  }

  return {
    remaining,
    spent: () => spent,
    async ask({ prompt, hard = false, validate = () => true, maxTokens = 1024 }) {
      let level = hard ? 1 : 0;
      let text = await run(models.ladder[level], prompt, maxTokens);
      let ok = validate(text);
      if (!ok && level + 1 < models.ladder.length) {
        text = await run(models.ladder[++level], prompt, maxTokens);
        ok = validate(text);
      }
      return { ok: Boolean(ok), text, model: models.ladder[level] };
    },
  };
}
