/** The exercise library (`src/assets/exercises/`): a flat picture of each common move, by file name. */
const FILES = import.meta.glob<string>('../assets/exercises/*.svg', { eager: true, import: 'default' });

/** The picture of an exercise from the library, or null when it has none. */
export const illustrationUrl = (name: string | undefined): string | null =>
  (name && FILES[`../assets/exercises/${name}.svg`]) || null;
