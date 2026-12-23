/**
 * Every path a view opens at under the base (`route.ts`), the retired occasions included. The build writes the app
 * out as each one's page (`all.html`), so a static host answers a deep link with the app and a 200 rather than with
 * 404.html. No imports: `vite.config.ts` reads it.
 */
export const PAGES = ['all', 'favorites', 'mine', 'import', 'edit', 'travel', 'people', 'object', 'general', 'pet', 'milestone', 'everyday']
