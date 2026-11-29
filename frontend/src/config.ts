/** Mocks are on when VITE_USE_MOCKS=true; if unset, on in dev and off in production. */
export const USE_MOCKS: boolean =
  (import.meta.env.VITE_USE_MOCKS ?? (import.meta.env.DEV ? 'true' : 'false')) === 'true';
