/**
 * vitest global setup, run before any test module is imported.
 *
 * Tests never call a model. They run as the home server, so a mocked call about a learner is allowed (`aiProvider/router.ts`); a
 * test of that rule sets its own values. (The `server-only` import is replaced by an alias in vitest.config.ts.)
 */
process.env.LUMINA_HOME_SERVER ||= 'yes';
process.env.OPENAI_API_KEY ||= 'test-key-vitest';
