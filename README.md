# Yendor Baws

A static blog built with [Bongo](https://bongo.build/) and published to GitHub Pages via GitHub Actions.

## Writing posts

Add Markdown files to the top-level [`posts/`](posts/) directory:

```markdown
---
title: Post Title
author: Yendor Baws
date: 2026-12-21
summary: Short summary for the index and RSS feed.
epigraph: Optional epigraph displayed beneath the title.
epigraph_attribution: Optional attribution
---

Your essay here.
```

## Development

Uses `nvm`, `corepack`, and `pnpm` (Node 24+):

```sh
nvm use
corepack enable
pnpm install
pnpm dev
```

Run a production build or typecheck:

```sh
pnpm typecheck
pnpm build
```

## Custom domain

Currently configured to deploy to `https://tehshrike.github.io/yendorbaws/`. When ready to move to a custom domain:

1. Update the fallback URL in `site/bongo.config.ts` (or set a `SITE_URL` repository variable in GitHub Actions, e.g. `https://example.com/`).
2. Configure the custom domain in the repository's GitHub Pages settings.
