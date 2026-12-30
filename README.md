# Yendor Baws

A static blog built with [Bongo](https://bongo.build/) and published to GitHub Pages via GitHub Actions.

## Writing posts

Add Markdown files to the top-level [`posts/`](posts/) directory:

```markdown
---
title: Post Title
author: Yendor Baws
date: 2026-12-21
summary: Optional summary/deck displayed on the index page, beneath the post title, and in RSS.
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

Deploys to `https://www.yendorbaws.com/`. The production URL is the fallback in `site/bongo.config.ts`; a `SITE_URL` repository variable in GitHub Actions overrides it. The domain itself is set in the repository's GitHub Pages settings (no `CNAME` file is needed with Actions-based deploys).
