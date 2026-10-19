import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
type Value = string | { light: string; dark: string };
const tokens = JSON.parse(read('../../docs/brand/floe-tokens.json')) as {
  color: { tokens: { name: string; value: Value }[] };
  radius: { tokens: { name: string; value: string }[] };
  spacing: { tokens: { name: string; value: string }[] };
};
const css = read('./theme.css');
/** The custom properties of the first block of theme.css that opens with `selector {`, as written. */
function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return {};
  const body = css.slice(start + selector.length + 2, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim().toLowerCase()]));
}
const light = block(':root');
const darkByChoice = block(':root[data-theme="dark"]');
const darkBySystem = block(':root:not([data-theme="light"])');
/** A token's CSS value: its hex, or `var(--other)` for an alias such as `{brand}`. */
const cssValue = (value: string) => (value.startsWith('{') ? `var(--${value.slice(1, -1)})` : value).toLowerCase();

describe('theme.css', () => {
  it('has every colour of floe-tokens.json in the light theme', () => {
    for (const { name, value } of tokens.color.tokens) {
      expect(light[name], name).toBe(cssValue(typeof value === 'string' ? value : value.light));
    }
  });

  it('has every colour of floe-tokens.json in the dark theme, by the system setting or by choice', () => {
    for (const { name, value } of tokens.color.tokens) {
      if (typeof value === 'string') continue;
      expect(darkBySystem[name], name).toBe(cssValue(value.dark));
      expect(darkByChoice[name], name).toBe(cssValue(value.dark));
    }
  });

  it('has every radius and spacing of floe-tokens.json', () => {
    for (const { name, value } of [...tokens.radius.tokens, ...tokens.spacing.tokens]) expect(light[name], name).toBe(value);
  });
});
