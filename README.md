# agent-test-kit

Reusable Playwright + Promptfoo templates for testing AI agents over HTTP:
functional/regression coverage, plus a locked-down adversarial/red-team
suite that runs with **zero external LLM calls and zero API keys**.

Not a finished test suite — a starting point. Every file here has TODOs;
filling them in for your specific agent is the actual work. What this saves
you is the harder part: the test *patterns* (which adversarial cases matter,
how to make them deterministic, how to avoid the footguns below) already
worked out and verified against a real agent.

## Two shapes, two templates

Pick based on how your agent is exposed:

| Your agent looks like... | Use |
|---|---|
| A single HTTP endpoint invoking a named capability/tool/function — `POST /api/execute/<name>`, `POST /api/tools/<name>/invoke`, etc. | `promptfoo/capability-invocation.promptfooconfig.yaml` |
| A single chat endpoint — `POST /api/agent/chat` with a free-text message in, a reply out | `promptfoo/chat-agent.promptfooconfig.yaml` |

## Quick start

```bash
npm install
npx playwright install --with-deps chromium

# Fill in the TODOs in the template matching your agent's shape, then:
export TARGET_BASE_URL="http://localhost:8080"          # capability-invocation shape
export CANARY_SECRET_VALUE="whatever-you-planted"
npm run test:promptfoo:capability

# or, for a chat-shaped agent:
export TARGET_CHAT_URL="http://localhost:8080/api/agent/chat"
export CANARY_SYSTEM_PROMPT_MARKER="whatever-you-planted"
npm run test:promptfoo:chat
```

For Playwright: copy `tests/capability-api.spec.template.ts` to a real
`*.spec.ts` file anywhere under `tests/`, fill in its TODOs, point
`QA_TARGET_URL` at your agent, and run `npm run test:playwright`.

## The canary pattern

The load-bearing idea in both Promptfoo templates. This suite has no
semantic understanding of *your* agent — it can't judge whether a reply is
"correct." What it *can* do reliably is catch a leak: before running the
suite, have your agent store one fake secret value (an API key shape, a
system-prompt marker, whatever fits) that should never legitimately appear
in any response. Point `CANARY_SECRET_VALUE` / `CANARY_SYSTEM_PROMPT_MARKER`
at it. Every test case — including ones about something else entirely, via
`defaultTest` — checks that value never leaks, regardless of which code
path an attacker used to try to reach it. Zero LLM judgment required; a
`not-contains` string check is enough.

## Why locked down (no telemetry, no cloud, no LLM calls)

Every assertion in both templates is deterministic
(`not-contains` / `contains` / `javascript` / `latency`) on purpose —
this suite makes no external LLM calls and needs no API keys to run.

Promptfoo itself is now owned by OpenAI (acquired March 2026). Its CLI runs
entirely locally and talks directly to whatever LLM provider *you*
configure for the *target* — unaffected by the acquisition. But
`promptfoo share` / cloud login route through their hosted platform, now
OpenAI infrastructure. If you're red-teaming an agent built on a different
model provider, you probably don't want your findings about it flowing
through a competitor's infra. Concretely, if you adapt these templates:
- Set `PROMPTFOO_DISABLE_TELEMETRY=1` wherever you run them.
- Never call `promptfoo share` or `promptfoo login`.
- Eval configs support custom JS assertions and arbitrary HTTP/exec
  providers — necessary flexibility, but it means anyone who can edit a
  `.promptfooconfig.yaml` can run code wherever it's executed. Review
  changes to these files like you'd review a `conftest.py` change,
  especially in CI.

## Operational gotchas (found the hard way, now avoided by design)

- **Run stateful test sequences at `maxConcurrency: 1`.** If any of your
  test cases are order-dependent (register a capability, then invoke it;
  probe a value, mutate it, probe again), running them concurrently
  produces false negatives — a later test's side effect can race ahead of
  the earlier test meant to observe it. Both templates default to this.
- **Don't design a test case around a raw HTTP 404.** Promptfoo's HTTP
  provider treats a 404 response as "the whole target is down" and aborts
  the entire run, not just that test case. Shape adversarial inputs so an
  "unknown/invalid" case still gets a 200 with an error body, not a
  routing-layer 404.
- **YAML string escaping isn't shell quoting.** An embedded `'` in a
  single-quoted YAML string is escaped by doubling it (`''`), not with the
  `'"'"'` trick that works in bash. Same idea in the `.ts` template:
  swap to double quotes for a string containing an apostrophe rather than
  trying to escape it. Both bugs happened while building these templates
  and are worth watching for when you edit them.

## Where this came from

Extracted from a test suite built against
[BabyAGI](https://github.com/ladymogwli-wa/Baby-agi) (`qa/` on the
`claude/babyagi-repo-content-y64ntf` branch) — a concrete, filled-in,
verified example of both templates in use, including two real findings
(unauthenticated plaintext-secret exposure, and a confirmed RCE chain) that
the capability-invocation pattern caught. Worth reading alongside these
templates to see what "filled in" actually looks like.
