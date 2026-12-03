# Awesome Scroll

[![CI](https://github.com/Patrick-web/awesome-scroll/actions/workflows/ci.yml/badge.svg)](https://github.com/Patrick-web/awesome-scroll/actions/workflows/ci.yml) [![Android build](https://github.com/Patrick-web/awesome-scroll/actions/workflows/android.yml/badge.svg)](https://github.com/Patrick-web/awesome-scroll/actions/workflows/android.yml)

Scroll GitHub's [awesome lists](https://github.com/sindresorhus/awesome) like a TikTok feed.

Awesome lists are great for discovering projects, but reading long markdown READMEs gets tiring. Awesome Scroll turns every entry into a full-screen card: swipe up for the next one, tap to open, double-tap to save. A **Surprise** feed mixes random items from random lists, so you run into hidden gems from lists you'd never open on purpose.

Built with [Expo](https://expo.dev) (SDK 58), [Expo Router](https://docs.expo.dev/router/introduction/) and [Expo UI](https://docs.expo.dev/versions/v58.0.0/sdk/ui/). It runs in Expo Go on iOS and Android, and on web.

## Features

- **Surprise feed**: endless. Each batch takes a few random unseen items from a few random lists.
- **Topics**: all ~670 awesome lists from the master index, with search, a category picker and a 🎲 random pick. Opening one gives a shuffled feed of that list, unseen items first.
- **Cards**: GitHub repos show GitHub's preview image (name, description, stars, language). Other links get a tinted card with the domain.
- **In-app browser** (iOS/Android): opens links without leaving the app, with back, reload, share and **Open in browser** (system default). On web, links open in a new tab.
- **Saved tab**: double-tap a card or press Save.
- **Seen tracking**: items you've already scrolled past are skipped (resettable).
- **Offline**: parsed lists are cached for 24 hours, and the stale copy is used when there's no connection.
- **No GitHub token or API**: READMEs come from `raw.githubusercontent.com`, which has no API rate limit.

## Download (Android)

Get the APK from the [**latest** release](https://github.com/Patrick-web/awesome-scroll/releases/tag/latest), which is rebuilt on every push to `main`, or from a [versioned release](https://github.com/Patrick-web/awesome-scroll/releases). Open it on your phone and allow installs from unknown sources.

## Getting started

Requirements: Node 22.15+ (the parser script uses `module.registerHooks`), and the [Expo Go](https://expo.dev/go) app on your phone, or a browser.

```bash
npm install
npm start          # then scan the QR code with Expo Go
npm run web        # or open in the browser
```

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Start the Expo dev server |
| `npm run web` | Start and open on web |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `expo lint` |
| `npm run test:parser` | Parse the live index and a sample of lists, and fail on regressions. `npm run test:parser -- 10` also checks 10 random lists. |

## CI and releases

| Workflow | Trigger | What it does |
|---|---|---|
| [`ci.yml`](.github/workflows/ci.yml) | push to `main`, pull requests | typecheck, lint, parser smoke test, web export |
| [`android.yml`](.github/workflows/android.yml) | push to `main` (code changes), `v*` tags, manual | `expo prebuild` + Gradle `assembleRelease` → APK |

The Android build runs on GitHub's runners, so no EAS account or secrets are needed. It targets `arm64-v8a`, which covers practically all current phones. A push to `main` replaces the `latest` pre-release. To cut a versioned release, tag it:

```bash
git tag v1.0.0 && git push origin v1.0.0
```

Release APKs are signed with the Expo template's debug keystore. That's fine for sideloading but not for the Play Store, which needs your own upload key (see [signed APKs](https://reactnative.dev/docs/signed-apk-android)) or EAS Build.

## Project structure

```
src/
  app/                       Expo Router routes
    _layout.tsx              root stack, dark theme
    (tabs)/_layout.tsx       native tabs: Surprise / Topics / Saved
    (tabs)/index.tsx         Surprise feed
    (tabs)/topics.tsx        list browser (search, category, random)
    (tabs)/saved.tsx         saved items, reset seen history, clear cache
    topic/[owner]/[repo].tsx feed for one awesome list
    browser.tsx              in-app browser route
  components/
    Feed.tsx                 full-screen vertical pager
    FeedCard.tsx             one card (tap opens, double-tap saves)
    InAppBrowser.tsx         WebView browser (iOS/Android)
    InAppBrowser.web.tsx     web fallback (new tab)
  hooks/
    useIndex.ts              master list index
    useFeed.ts               topic and surprise feeds
  lib/
    parse.ts                 tolerant awesome-list markdown parser
    catalog.ts               index → lists, README → feed items
    github.ts                raw README fetch, repo URL parsing, preview images
    lists.ts                 cached loaders
    feed.ts                  shuffling and batch mixing
    store.ts                 saved and seen state (useSyncExternalStore)
    storage.ts               AsyncStorage helpers and the cache
    links.ts                 open, share, haptics
  constants/theme.ts         colors
scripts/check-parser.ts      parser smoke test against live READMEs
.github/workflows/           CI and Android APK builds
docs/how-it-works.md         data flow, parser rules, feeds, storage
```

## UI approach

Text, buttons, lists, the search field and the picker use **Expo UI's universal components** (`import { … } from '@expo/ui'`). They render SwiftUI on iOS, Jetpack Compose on Android, and React Native views on web. React Native is used where Expo UI has no equivalent: the paging `FlatList` behind the feed, `expo-image` for previews, and `react-native-webview`. Tabs use Expo Router's `NativeTabs`.

Button labels use Unicode glyphs (♥ ↗ ⟳) rather than `Icon`, because Expo UI's `Icon` renders nothing on web.

See [docs/how-it-works.md](docs/how-it-works.md) for the details.

## Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, and so on, with an optional scope such as `feat(parser): …`.
