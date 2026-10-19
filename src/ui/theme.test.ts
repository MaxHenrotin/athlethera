import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const tokens = JSON.parse(read('../../docs/brand/tokens.json')) as {
  color: { light: Record<string, string> };
  radius: Record<string, string>;
};
/** The custom properties of the first `:root` block of theme.css, as written. */
const root = Object.fromEntries(
  [...read('./theme.css').match(/:root\s*{([^}]*)}/)![1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
);

describe('theme.css', () => {
  it('has every colour of the Océan palette, as in tokens.json', () => {
    for (const [name, hex] of Object.entries(tokens.color.light)) expect(root[name]?.toLowerCase(), name).toBe(hex.toLowerCase());
  });

  it('has every radius, as in tokens.json', () => {
    for (const [name, size] of Object.entries(tokens.radius)) expect(root[name], name).toBe(size);
  });
});
