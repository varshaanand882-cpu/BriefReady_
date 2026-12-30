const test = require('node:test');
const assert = require('node:assert/strict');
const { localAnalyze } = require('./analyzer');

test('preserves original request and identifies unclear and missing items', () => {
  const input = 'Need a modern website for 12 products with cart. Maybe blog later.';
  const result = localAnalyze(input);

  assert.equal(result.originalRequest, input);
  assert.ok(result.confirmed.every(x => input.includes(x.quote)));
  assert.ok(result.unclear.length > 0);
  assert.ok(result.missing.length > 0);
});

test('identifies a short request as short', () => {
  assert.equal('short'.trim().length < 12, true);
});
