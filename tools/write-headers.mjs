/**
 * Write the security headers into `vercel.json`, from the policy both hosts use.
 *
 * Run after editing any inline script in the repository, because the policy
 * lists a SHA-256 hash per inline script and a changed script changes its hash.
 * `npm run check` fails when this has not been run, so the stale state cannot be
 * committed and cannot reach a deploy.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contentSecurityPolicy } from '../js/security-policy.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const file = path.join(root, 'vercel.json');
const config = JSON.parse(await fs.readFile(file, 'utf8'));

const security = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy() },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];
// Only headers this tool owns are replaced; anything added by hand is kept.
const own = new Set(security.map((header) => header.key.toLowerCase()));
const others = (config.headers || []).filter(
  (block) => !(block.headers || []).every((header) => own.has(header.key.toLowerCase())),
);
config.headers = [...others, { source: '/(.*)', headers: security }];
await fs.writeFile(file, `${JSON.stringify(config, null, 2)}\n`);
console.log(`vercel.json now carries the CSP (${security[0].value.length} chars).`);
