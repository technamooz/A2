import { readFile, writeFile } from 'node:fs/promises';

const sourcePath = new URL('../wrangler.json', import.meta.url);
const outputPath = new URL('../wrangler.deploy.json', import.meta.url);

const kvId = String(process.env.CLOUDFLARE_KV_NAMESPACE_ID || '').trim();
const d1Id = String(process.env.CLOUDFLARE_D1_DATABASE_ID || '').trim();
const accountId = String(process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();

function required(name, value) {
  if (!value || value.includes('REPLACE_WITH') || value.includes('YOUR_')) {
    throw new Error(`${name} is missing or still contains a placeholder`);
  }
  return value;
}

required('CLOUDFLARE_KV_NAMESPACE_ID', kvId);
required('CLOUDFLARE_D1_DATABASE_ID', d1Id);
required('CLOUDFLARE_ACCOUNT_ID', accountId);

const config = JSON.parse(await readFile(sourcePath, 'utf8'));
config.kv_namespaces[0].id = kvId;
config.d1_databases[0].database_id = d1Id;

await writeFile(outputPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
console.log('Generated wrangler.deploy.json with validated GitHub deployment bindings.');
