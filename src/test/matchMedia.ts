// jsdom has no matchMedia: every media query is false there (a browser tab, not the installed app).
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (media) => ({ matches: false, media } as MediaQueryList);
}
