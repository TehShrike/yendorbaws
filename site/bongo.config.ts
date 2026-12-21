import { feed } from '@bongo/feed';
import { markdown } from '@bongo/markdown';
import type { Config, Template } from 'bongo';

declare module 'bongo' {
  namespace Template {
    interface Site {
      author: string;
    }
  }
}

const isDev = process.env.NODE_ENV === 'development';

// Update SITE_URL (or set the SITE_URL repository variable in GitHub Actions) when switching to a custom domain.
const siteUrl =
  process.env.SITE_URL ||
  (isDev ? 'http://localhost:3000/' : 'https://tehshrike.github.io/yendorbaws/');

export default {
  $site: {
    title: 'Yendor Baws',
    url: siteUrl,
    lang: 'en',
    description: 'Notes, essays, and dispatches.',
    author: 'Yendor Baws',
  },

  $utils: {
    posts(pages: Template.PageInfo[]) {
      return pages
        .filter((page) => page.section === 'posts' && page.params.date)
        .toSorted((a, b) =>
          String(b.params.date).localeCompare(String(a.params.date)),
        );
    },
  },

  plugins: [
    markdown({
      headingIds: true,
    }),
    feed(),
  ],
} satisfies Config;
