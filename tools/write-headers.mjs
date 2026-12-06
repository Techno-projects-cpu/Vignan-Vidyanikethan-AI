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
const own = new Set(security.map((header) => header.key.toLowerCase()));
const others = (config.headers || []).filter(
  (block) => !(block.headers || []).every((header) => own.has(header.key.toLowerCase())),
);
config.headers = [...others, { source: '/(.*)', headers: security }];
await fs.writeFile(file, `${JSON.stringify(config, null, 2)}\n`);
console.log(`vercel.json now carries the CSP (${security[0].value.length} chars).`);
