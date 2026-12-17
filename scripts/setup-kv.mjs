// Technamooz AI v2.0.0 — compatibility entrypoint
// KV and D1 provisioning are intentionally handled together by the maintained
// Cloudflare installer; this avoids deploying a partially configured Worker.
console.warn('scripts/setup-kv.mjs is deprecated; forwarding to install-cloudflare.mjs.');
await import('./install-cloudflare.mjs');
