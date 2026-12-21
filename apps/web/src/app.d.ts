// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    interface Locals {
      /** The anonymous player of the session; undefined for a form sent without a known cookie (cookies blocked). */
      playerId: number | undefined;
    }
  }
}

export {};
