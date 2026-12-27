# Cloud development for Music Flashcards

## Prepare a reusable environment

In Codex Cloud, create a private environment with only this repository.
Use Node.js 24 on Linux. Allow access to package registries, Chromium
downloads and the system package mirror during installation. No Cloudflare
credentials are needed. Run these commands from the repository root.

```sh
npm install --global pnpm@11.17.0
pnpm install --frozen-lockfile
pnpm --dir apps/flashcards exec playwright install --with-deps chromium
pnpm generate:decks
```

If the image already provides pnpm, verify its version instead of reinstalling
it. System dependencies for Chromium need an image with the libraries installed
or a setup phase permitted to install them. Restrict outbound access after setup.
Refresh dependencies when the lockfile changes.

Save the prepared environment for future tasks. From desktop or mobile, choose
Cloud, this environment and the intended branch. Check the starting commit.
Run the checks in [AGENTS.md](../AGENTS.md). Use `pnpm dev` for interactive work.
Test with disposable browser storage. Review the changes and CI before merging.

## Prepare production once

1. The published [notation atlas](../tools/musescore-atlas/README.md) is outside Git.
   Attach `music-notation-examples.tar.gz` to the GitHub release tagged `atlas-v1`.
   The archive must contain the top-level directory `music-notation-examples/`.
   CI verifies its SHA-256 before extraction. To refresh the atlas, use a new
   tag and update the URL and digest together in [CI](../.github/workflows/ci.yml).
   Create the archive from the reviewed public assets using GNU tar.
2. Create the GitHub environment `flashcards-production` with a required human
   reviewer and allow deployments only from the branch `main`. Configure
   these rules **before** adding credentials. For a solo maintainer who
   dispatches and approves releases, allow self-review.
3. Store `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` as environment
   secrets only. Scope the Workers deployment token to the target account
   and zone. Review workflow and Wrangler configuration changes carefully.

```sh
tar --sort=name --mtime=@0 --owner=0 --group=0 --numeric-owner -czf music-notation-examples.tar.gz -C apps/flashcards/public music-notation-examples
sha256sum music-notation-examples.tar.gz
```

## Release from a phone or desktop

Under Actions → CI → Run workflow, select main and request deployment.
Check the commit and test results before approving the pending deployment.
The deploy job uses the same run's build artifact on a fresh runner.
Push and pull request runs never request deployment. Check both the study
page and the notation atlas after release. Keep the local deployment path
available until the first cloud release is verified.
