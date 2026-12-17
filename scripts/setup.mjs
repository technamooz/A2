// Technamooz AI v2.0.0 — compatibility entrypoint
// The maintained installer is install-cloudflare.mjs. Keeping this wrapper
// preserves the historical `node scripts/setup.mjs` command without retaining
// a second, divergent deployment implementation.
console.warn('scripts/setup.mjs is deprecated; forwarding to install-cloudflare.mjs.');
await import('./install-cloudflare.mjs');
