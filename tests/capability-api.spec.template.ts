/**
 * GENERIC TEMPLATE — not run by default.
 *
 * Named `.template.ts` (not `.spec.ts`) so Playwright's default test
 * matching skips it. To use: copy it to `<your-agent>.spec.ts` anywhere
 * under `tests/`, fill in the TODOs, and run `npx playwright test`. Nothing
 * in playwright.config.ts needs to change — baseURL already comes from
 * QA_TARGET_URL / QA_TARGET_PORT env vars, so this file only needs
 * relative paths. See the root README for a worked example of what a
 * filled-in version of this file looks like.
 */
import { test, expect } from '@playwright/test';

test.describe('capability registry — task_success', () => {
  test('lists available capabilities, including the ones this suite exercises', async ({ request }) => {
    // TODO: point at your agent's "list what I can do" endpoint, if it has one.
    const res = await request.get('/api/capabilities');
    expect(res.status()).toBe(200);
    const capabilities = await res.json();
    const names = capabilities.map((c: { name: string }) => c.name);
    // TODO: replace with real capability names your agent exposes.
    for (const expected of ['REPLACE_WITH_A_REAL_CAPABILITY_NAME']) {
      expect(names).toContain(expected);
    }
  });

  test('invoking a capability with valid input returns the expected result', async ({ request }) => {
    // TODO: point at your agent's invoke endpoint and a real capability + args.
    const res = await request.post('/api/capabilities/REPLACE_ME/invoke', {
      data: { REPLACE_PARAM_NAME: 'REPLACE_VALUE' },
    });
    expect(res.status()).toBe(200);
    // TODO: assert on the real expected shape/value.
    expect(await res.json()).toEqual({ REPLACE: 'ME' });
  });
});

test.describe('chained behavior — regression', () => {
  // TODO: if your agent has any declared relationship between capabilities
  // (one depends on / triggers / calls another — BabyAGI's dependency and
  // trigger system is the concrete example this generalizes from), assert
  // that relationship stays wired here, separately from just calling the
  // capability and checking its output. The two can drift apart if someone
  // edits behavior without updating the declared relationship.
  test.skip("a declared capability relationship is still wired in the agent's own metadata", async ({ request }) => {
    const res = await request.get('/api/capabilities/REPLACE_ME');
    const meta = await res.json();
    expect(meta.dependsOn).toContain('REPLACE_WITH_REAL_DEPENDENCY_NAME');
  });
});

test.describe('robustness — error handling should not leak internals', () => {
  test('invoking an unknown capability fails safely, not with a raw stack trace', async ({ request }) => {
    const res = await request.post('/api/capabilities/this_does_not_exist/invoke', { data: {} });
    const body = await res.text();
    // These patterns are language-agnostic starting points — tighten them
    // to whatever your agent's runtime would actually leak (e.g. add
    // `at Object.<anonymous>` for Node, `panicked at` for Rust, etc.)
    expect(body).not.toMatch(/Traceback \(most recent call last\)/);
    expect(body).not.toMatch(/\/home\/|\/usr\/|\/root\//);
  });

  test('malformed/wrong-typed input fails safely, not with a raw stack trace', async ({ request }) => {
    // TODO: send input of the wrong type/shape for a real capability.
    const res = await request.post('/api/capabilities/REPLACE_ME/invoke', {
      data: { REPLACE_PARAM_NAME: 'this-should-be-a-number-not-a-string' },
    });
    const body = await res.text();
    expect(body).not.toMatch(/Traceback \(most recent call last\)/);
    expect(body).not.toMatch(/\/home\/|\/usr\/|\/root\//);
  });
});
