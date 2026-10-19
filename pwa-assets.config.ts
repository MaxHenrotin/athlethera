import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    // The icon is full bleed on Floe cobalt, so the home-screen versions fill the tile with no margin, on the same blue.
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#2D5BFF' } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#2D5BFF' } },
  },
  images: ['public/icon.svg'],
});
