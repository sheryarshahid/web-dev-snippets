/**
 * Next.js: stop the build when environment variables are missing, or when
 * a secret is about to be shipped to the browser.
 *
 * Use: save as check-env.mjs next to next.config.mjs, then at the top of
 * next.config.mjs:
 *
 *   import { checkEnv } from './check-env.mjs';
 *
 *   checkEnv({
 *     server: ['DATABASE_URL', 'CMS_PREVIEW_TOKEN', 'AI_API_KEY'],
 *     public: ['NEXT_PUBLIC_SITE_URL'],
 *   });
 *
 * Next.js loads .env files before it reads the config, so this covers
 * `next dev`, `next build` and `next start`. It lists every problem in one
 * error and prints variable names only, never values.
 *
 * NEXT_PUBLIC_ variables are inlined into the browser bundle at build time.
 * If one is flagged but really is safe to publish, add its name to `allow`.
 */
const PREFIX = 'NEXT_PUBLIC_';
const SECRET_NAME = /SECRET|PASSWORD|PRIVATE_KEY|SERVICE_ROLE/;
// Values that look like server-side keys, whatever the variable is called.
const SECRET_VALUE = /^(sk[-_]|gh[pos]_|github_pat_|AKIA|xox[bp]-|-----BEGIN .*PRIVATE KEY)/;

export function findEnvProblems({ server = [], public: pub = [], allow = [] } = {}, env = process.env) {
  const problems = [];

  for (const name of [...server, ...pub]) {
    if (!env[name]?.trim()) problems.push(`${name} is missing or empty`);
  }
  for (const name of server) {
    if (name.startsWith(PREFIX)) problems.push(`${name} is listed as server-only, but ${PREFIX} makes it public`);
  }
  for (const name of pub) {
    if (!name.startsWith(PREFIX)) problems.push(`${name} is listed as public, but the browser cannot read it without ${PREFIX}`);
  }
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith(PREFIX) || server.includes(name) || allow.includes(name)) continue;
    if (SECRET_NAME.test(name) || SECRET_VALUE.test(value?.trim() ?? '')) {
      problems.push(`${name} looks like a secret and would be readable in the browser`);
    }
  }
  return problems;
}

export function checkEnv(rules, env = process.env) {
  const problems = findEnvProblems(rules, env);
  if (problems.length) {
    throw new Error(`Environment check failed:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  }
}
