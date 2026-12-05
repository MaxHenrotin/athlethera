// Inlines the wordmark (header, so the ball can hop) and the celebrate seal (success state, so the ball can bounce)
// into index.html. Run again after replacing an asset: node scripts/inline-svgs.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const clean = (s) => s.replace(/<metadata>[\s\S]*?<\/metadata>/, '').replace(/\s*xmlns:c2pa="[^"]*"/, '');
const wm = clean(readFileSync('assets/floe-wordmark.svg', 'utf8'))
  .replace(/ aria-label="Floe"/, ' aria-hidden="true" focusable="false"')
  .replace(/(<circle[^>]*fill="#FF6B57"[^>]*><\/circle><path[^>]*><\/path>)/, '<g class="wm-ball">$1</g>');
const seal = clean(readFileSync('assets/seal-celebrate.svg', 'utf8'))
  .replace('<svg ', '<svg role="img" aria-label="The seal celebrating, with its ball in the air" ');
let html = readFileSync('index.html', 'utf8');
html = html.replace(/<!--WORDMARK-->[\s\S]*?<!--\/WORDMARK-->|<!--WORDMARK-->/, `<!--WORDMARK-->${wm}<!--/WORDMARK-->`);
html = html.replace(/<!--SEAL_CELEBRATE-->[\s\S]*?<!--\/SEAL_CELEBRATE-->|<!--SEAL_CELEBRATE-->/, `<!--SEAL_CELEBRATE-->${seal}<!--/SEAL_CELEBRATE-->`);
writeFileSync('index.html', html);
console.log('inlined', wm.length, seal.length, wm.includes('wm-ball'));
