# Project working agreement

- Keep the interface in Uzbek and preserve every Arabic lesson title byte-for-byte.
- Use `import.meta.env.BASE_URL` for public assets so GitHub Pages subpaths work.
- Do not add fake audio. Missing files must remain clearly unavailable.
- Keep the app mobile-first, keyboard accessible, and compatible with reduced motion.
- Run `pnpm validate:content`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` before handoff.
- Never precache the lesson audio collection in the service worker.

