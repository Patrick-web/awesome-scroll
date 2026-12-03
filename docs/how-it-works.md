# How it works

## Data flow

```
raw.githubusercontent.com/sindresorhus/awesome/HEAD/readme.md
        │  fetchReadme()                      src/lib/github.ts
        ▼
   parseIndex()  ──►  AwesomeList[]  (~670 lists, 26 categories)
        │                                     src/lib/catalog.ts
        │  user picks a topic, or "Surprise me" picks random lists
        ▼
raw.githubusercontent.com/<owner>/<repo>/HEAD/README.md
        │  fetchReadme()
        ▼
   parseList()   ──►  FeedItem[]
        │
        ▼
   useFeed()     ──►  shuffled, unseen-first feed   src/hooks/useFeed.ts
        │
        ▼
   <Feed> / <FeedCard>  full-screen vertical pager  src/components/
```

No GitHub API calls are made, so there's no rate limit and no token. `raw.githubusercontent.com` allows CORS, so the same code runs on web.

`HEAD` in the raw URL resolves to the repo's default branch, whether it's `main` or `master`. README file names are tried in order: `README.md`, `readme.md`, `Readme.md`, `README.markdown`, `README`.

## The awesome-list format

Most lists follow the [awesome guidelines](https://github.com/sindresorhus/awesome/blob/main/pull_request_template.md):

```md
# Awesome Thing

## Section
### Subsection
- [Name](https://url) - Short description.
```

The parser in `src/lib/parse.ts` is deliberately tolerant:

| Variation | Handling |
|---|---|
| `-`, `*` or `+` bullets, any indentation | All accepted |
| `-`, `–`, `—`, `:` between name and description | Stripped |
| Nested items under a link-less bullet (`- Linux` → `- [eBPF](…)`) | Parent label added to the item's path |
| Badges `[![alt](img)](url)`, `[![][ref]](url)`, inline links, bold, code, `:emoji:` | Reduced to plain text |
| Table-of-contents anchors (`#section`) | Skipped |
| `Contents`, `License`, `Contributing`, `Related`, … sections | Skipped |
| Relative links (`docs/foo.md`) | Resolved to `github.com/<owner>/<repo>/blob/HEAD/…` |
| Code fences, HTML comments | Ignored |
| Duplicate URLs within a list | Kept once |
| Anything else | Line skipped; the rest of the list still loads |

A few lists don't use bullets at all. Some use tables, some use one heading per entry (e.g. `romantsegelskyi/rbooks`), and some keep their content outside the README. These yield few or no items. A topic feed shows a message for them, and the surprise feed skips them.

`npm run test:parser` checks the parser against the live index and a fixed sample of lists (`-- N` adds N random lists). It fails if a sample list yields fewer than 50 items or if markdown leaks into names or descriptions.

## Feeds

**Topic feed**: one list, shuffled, with items you haven't seen first and seen ones after, so the feed doesn't simply end.

**Surprise me**: endless. Each batch takes 3 random unseen items from each of 4 random lists. The last 24 lists used are avoided so consecutive batches differ. Randomly chosen lists are where the hidden gems come from, since most of the ~670 lists are ones you'd never open on purpose. A new batch loads when fewer than 4 cards remain below the current one.

## Cards

- **GitHub repos** show GitHub's social preview image (`opengraph.githubassets.com/1/<owner>/<repo>`), which includes the repo name, description, star count and language without an API call.
- **Other links** get a styled card with the site's domain.

Tapping a card opens the link:

- **iOS/Android**: an in-app browser (`src/app/browser.tsx`, `react-native-webview`) with reload, share and "Open in browser" (the system default browser).
- **Web**: a new browser tab. Most sites forbid being embedded in another page, so an in-page browser wouldn't work there.

## Storage

Everything stays on the device (AsyncStorage, which is `localStorage` on web), under the `awesome-scroll:` prefix:

| Key | Contents |
|---|---|
| `cache:index` | Parsed list index, `{ fetchedAt, data }` |
| `cache:list:<owner>/<repo>` | Parsed items of one list |
| `saved` | Saved items, newest first |
| `seen` | Ids of items already shown (last 10,000) |

Cached lists are used for 24 hours. If refreshing fails (for example, offline), the stale copy is used instead, so lists you've opened before keep working without a connection.

An item's id is `<list owner/repo>|<url>`, so the same project appearing in two lists counts separately.
