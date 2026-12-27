# Web Music

- Use Node.js 24 and the pnpm version in package.json. Install at the workspace root with `pnpm install --frozen-lockfile`.
- For Music Flashcards, run `pnpm generate:decks` before starting the dev server or Playwright. Regenerate after changes to a deck generator.
- Run `pnpm --dir apps/flashcards check`, `pnpm --dir apps/flashcards test` and relevant Chromium tests with `pnpm --dir apps/flashcards exec playwright test --project=chromium` followed by the test paths. Use `pnpm build:flashcards` for the production build.
- Keep the question visible and stable when revealing an answer. For UI changes, check a phone viewport on both sides of the card and include before and after screenshots in the review. Keep test outputs out of Git.
- Check consumers of shared packages. Limit changes to the requested app and preserve unrelated edits.
- In cloud tasks, work on a feature branch and return changes for review. Leave merging and production approval to the maintainer. Never copy personal credentials or production secrets into a development environment.

See [Cloud development](docs/cloud-development.md) for setup and release steps.
