// Run with: node --test tests/recovery-link.test.cjs
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const ts = require('typescript');
const source = ts.transpileModule(readFileSync('src/utils/recovery-link.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const compiled = { exports: {} };
new Function('exports', 'module', source)(compiled.exports, compiled);
const { parseRecoveryLink: parse } = compiled.exports;

test('accepts recovery credentials in web email link fragments', () => {
  assert.deepEqual(parse('http://localhost:8081/reset-password#access_token=a&refresh_token=r&type=recovery'),
    { kind: 'tokens', accessToken: 'a', refreshToken: 'r' });
});
test('accepts native and Expo Go recovery links', () => {
  for (const base of ['f26group4://reset-password', 'exp://192.0.2.1:8081/--/reset-password']) {
    assert.equal(parse(base + '#access_token=a&refresh_token=r&type=recovery').kind, 'tokens');
  }
});
test('accepts an auth code on the reset route', () => {
  assert.deepEqual(parse('https://example.com/reset-password?code=test'), { kind: 'code', code: 'test' });
});
test('rejects incomplete tokens, signup links, and expired link errors', () => {
  for (const fragment of [
    'access_token=a&type=recovery',
    'access_token=a&refresh_token=r&type=signup',
    'error=access_denied&error_code=otp_expired',
  ]) assert.equal(parse('https://example.com/reset-password#' + fragment).kind, 'invalid');
});
test('plain reset routes cannot establish a session', () => {
  assert.equal(parse('https://example.com/reset-password').kind, 'empty');
});
test('ignores unrelated and malformed URLs', () => {
  for (const value of [null, 'garbage', 'https://example.com/login#access_token=a&refresh_token=r&type=recovery']) {
    assert.equal(parse(value).kind, 'unrelated');
  }
});
