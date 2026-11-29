// Issue a Pro licence token (run offline by RRR Tech Limited only).
// Usage: node tools/license-sign.mjs RRR26-XXXXX-XXXXX-XXXXX-XXXXX "Customer Name" email@x.com [YYYY-MM-DD expiry] [Pro|Business]
import { sign, createPrivateKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
const [key, name = '', email = '', expires, edition = 'Pro'] = process.argv.slice(2);
if (!key) { console.error('Usage: node tools/license-sign.mjs <product-key|*> "Name" email [expires] [edition]'); process.exit(1); }
const pk = createPrivateKey(readFileSync(new URL('../keys/license-private.pem', import.meta.url)));
const payload = { v: 1, key, edition, name, email, issued: new Date().toISOString().slice(0, 10), ...(expires ? { expires } : {}) };
const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
const sig = sign(null, Buffer.from(p), pk).toString('base64url');
console.log(p + '.' + sig);
