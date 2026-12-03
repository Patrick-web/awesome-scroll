# How it works

## Data flow

```
raw.githubusercontent.com/sindresorhus/awesome/HEAD/readme.md
        │  fetchReadme()                      src/lib/github.ts
        ▼
   parseIndex()  ──►  AwesomeList[]  (~670 lists, 26 categories)
        │  + api.github.com search topic:awesome  ──►  ~155 more (src/lib/githubTopic.ts)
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

READMEs and the index never touch the GitHub API, so they have no rate limit and need no token. `raw.githubusercontent.com` allows CORS, so the same code runs on web.

### More on GitHub (the `awesome` topic)

Once the index has loaded, `useIndex` appends community lists from `loadCommunityLists()` (`src/lib/githubTopic.ts`). It's one GitHub search, `topic:awesome stars:>=200 pushed:>{2 years ago} archived:false fork:false` sorted by stars, fetched as 3 pages of 100 without a token and cached for a day. That stays far below the unauthenticated limit of 10 searches a minute, and `api.github.com` allows CORS. If the search fails and there's no cache, there are simply no community lists.

`toCommunityLists()` (`src/lib/githubTopicMeta.ts`, pure, tested by `npm run test:community`) drops repos already in the index, the index repo itself, archived repos and forks. It also drops repos that don't look like lists: the name must contain "awesome", or the description must say curated / list of / collection / resources. It strips emoji and `:shortcode:`s from descriptions. Each remaining repo becomes an `AwesomeList` with `category: "More on GitHub"`, `source: 'github'` and `stars`.

Some tagged repos still aren't lists the parser can read; about a third of the top 300 parse to fewer than 5 items, mostly tables. `loadList()` remembers any list with fewer than 5 items for a week (`empty-lists`), and `useIndex` leaves those out of the community lists. They drop out of Topics and Surprise after their first open. Surprise takes 3 curated lists and 1 community list per batch (`pickSurpriseLists`).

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

**Pasted links**: `parseRepoInput()` (`src/lib/github.ts`) finds a repo in pasted or shared text. It accepts github.com URLs with any sub-path, scheme-less URLs, `raw.githubusercontent.com`, `owner.github.io/repo`, and bare `owner/repo` when that's all that was pasted. `useList()` returns a made-up list (category `Pasted`) for repos that aren't in the index, so any repo opens through the normal topic feed and parser. Repos that turn out to have entries go into a "recently pasted" list (last 10, in storage) shown at the top of Topics. There are three ways in:

- the Topics search field (a pasted URL adds an "open as feed" card)
- the paste button in the search field (`expo-clipboard`)
- the OS share sheet (`expo-share-intent`, `src/components/ShareIntentHandler.tsx`)

The share sheet is native code, so it's switched off in Expo Go and on web. It works in development and release builds. On iOS the share extension reopens the app with a `dataUrl=` deep link, which `src/app/+native-intent.ts` sends to `/`. Building the iOS extension on EAS needs a single extension target (see the expo-share-intent README).

**Surprise me**: endless. Each batch takes 3 random unseen items from each of 4 random lists. The last 24 lists used are avoided so consecutive batches differ. Randomly chosen lists are where the hidden gems come from, since most of the ~670 lists are ones you'd never open on purpose. A new batch loads when fewer than 4 cards remain below the current one.

## Cards

Each slide is full screen, in three layers:

1. `FeedCard`: the background artwork and the tap target (tap expands, double-tap saves with a bookmark burst).
2. `PreviewPool`: the live README or site, filling the slide (below).
3. `SlideOverlay`: scrims, the name and description at the bottom left, and the right rail (channel avatar with follow badge, which opens the list, then Save, Share, Open, GitHub). `Feed` draws overlays for the previous, current and next slide and moves them with the same scroll offset as the pool. Empty overlay areas pass touches through, so swiping still works.

**Channels.** An item's channel is the awesome list it came from. Repos have no logo field, so `findReadmeLogo()` (`src/lib/github.ts`) takes the first non-badge image near the top of the list's README while parsing it, and stores it as `list.logo`. Lists without one get a tinted letter. Following a list stores it under `followed`; the Following tab (`src/app/(tabs)/following.tsx`) feeds from all followed lists, mixed and unseen first.

Artwork:


- **GitHub repos** show GitHub's social preview image (`opengraph.githubassets.com/1/<owner>/<repo>`), which includes the repo name, description, star count and language without an API call.
- **Other links** get a styled card with the site's domain.

That artwork is the fallback. On top of it, `PreviewPool` (`src/components/preview/`) shows the real content:

- A fixed set of WebViews is layered over the feed and moved with the scroll offset (native-driver `Animated`), so each sits over a card's artwork. Cards never own a WebView; swiping re-targets the slots, so no native view is created or destroyed while scrolling.
- **3 README slots** hold the previous, current and next card (slot = index % 3). Each loads one HTML shell once; READMEs are swapped in with injected JS, with no page load. The next card's README is painted while you look at the current one.
- READMEs are fetched with `fetchReadme()`, kept in an in-memory LRU (`src/lib/readmeCache.ts`), and prefetched as text 3 cards past the next. They aren't persisted, because AsyncStorage is small on Android.
- `src/lib/readmeHtml.ts` renders markdown with `marked` (previews only render the first 20 KB), rewrites relative URLs (images → `raw.githubusercontent.com`, links → `github.com/.../blob/HEAD/`) and drops obvious active content. That regex pass is tidying, not the security boundary:
  - **Sanitizing** is done by [DOMPurify](https://github.com/cure53/DOMPurify) in a real DOM. On iOS/Android, React Native has no DOM, so the WebView shell embeds DOMPurify (`src/lib/generated/purify.ts`, regenerated with `npm run gen:purify`) and sanitizes inside the page before `innerHTML`; it shows nothing if DOMPurify failed to load. On web, `sanitize.web.ts` runs it in the app's page. Settings are in `src/lib/purifyConfig.ts`: no forms, frames, plugins or styles, only http(s)/mailto/# links.
  - **CSP**: only the shell's own nonce'd scripts, no plugins, no form submission, no `<base href>`.
  - **Navigation**: README WebViews only allow their own `about:blank` document and in-page anchors (`src/lib/readmeNavigation.ts`); link taps go through the bridge to `openLink`.
- **1 site slot** loads a non-GitHub link only after the card has been current for 350 ms, and drops it to `about:blank` as soon as you leave. Sites are never preloaded.
- The layer ignores touches, so swipes, taps and double-taps still reach the cards. A slot fades in only after it reports that it has painted.
- **Loading veil** (`src/components/preview/LoadingVeil.tsx`, shaders in `src/components/preview/veils/`): while a slide's preview hasn't painted, a Skia shader plays over it in one of eight two-colour palettes, picked per item by `auroraFor`. Two styles, switched with the Effect pill on the Saved tab (`veil` in the store): **Scanlines** (default; CRT lines, rolling bands, a sweep, the odd glitching row; dissolves row by row) and **Aurora** (domain-warped noise with film grain; burns away along a noise field). When the pool reports the preview as shown (`onShown`), or that there is none (`onFailed`, or 12 s pass), the slide opens (`useSlideOpen`): the veil dissolves, then unmounts, and `SlideOverlay` moves the name and description from the middle of the slide to the bottom left while the rail slides in from the right, over the same 750 ms. Slides that were ready before you reached them never show it. Not on web (Skia there needs a CanvasKit download).
- On web, README slots are sandboxed `<iframe srcdoc>` (no scripts); other links keep the placeholder, since sites refuse framing.
- READMEs in other formats (`README.rst`, etc.) aren't fetched, so those cards keep the image.

Tapping a card expands it: GitHub repos open the full README reader (`src/app/readme.tsx`, instant because the text is cached); other links open the browser:

- **iOS/Android**: an in-app browser (`src/app/browser.tsx`, `react-native-webview`). The header (`SheetHeader`) has close, page title and host; a progress bar shows loading; the bottom toolbar has back, forward, reload, share and "Open in browser" (the system default browser). The README reader uses the same header, with Save, Share and Open on GitHub as icons.
- **Web**: a new browser tab. Most sites forbid being embedded in another page, so an in-page browser wouldn't work there.

## Storage

Everything stays on the device (AsyncStorage, which is `localStorage` on web), under the `awesome-scroll:` prefix:

| Key | Contents |
|---|---|
| `cache:index` | Parsed list index, `{ fetchedAt, data }` |
| `cache:list:<owner>/<repo>` | Parsed items of one list |
| `cache:community` | GitHub search results for the `awesome` topic (the fields used) |
| `empty-lists` | Lists that parsed to fewer than 5 items, with when (kept a week) |
| `saved` | Saved items, newest first |
| `seen` | Ids of items already shown (last 10,000) |
| `followed` | Followed lists |
| `pasted` | Recently pasted lists (last 10) |

Cached lists are used for 24 hours. If refreshing fails (for example, offline), the stale copy is used instead, so lists you've opened before keep working without a connection.

An item's id is `<list owner/repo>|<url>`, so the same project appearing in two lists counts separately.
