# Awesome Scroll

[![CI](https://github.com/Patrick-web/awesome-scroll/actions/workflows/ci.yml/badge.svg)](https://github.com/Patrick-web/awesome-scroll/actions/workflows/ci.yml) [![Android build](https://github.com/Patrick-web/awesome-scroll/actions/workflows/android.yml/badge.svg)](https://github.com/Patrick-web/awesome-scroll/actions/workflows/android.yml)

Scroll GitHub's [awesome lists](https://github.com/sindresorhus/awesome) like a TikTok feed.

Awesome lists are great for discovering projects, but reading long markdown READMEs gets tiring. Awesome Scroll turns every entry into a full-screen card: swipe up for the next one, tap to open, double-tap to save. An **Explore** feed mixes random items from random lists, so you run into hidden gems from lists you'd never open on purpose.

Built with [Expo](https://expo.dev) (SDK 58), [Expo Router](https://docs.expo.dev/router/introduction/) and [Expo UI](https://docs.expo.dev/versions/v58.0.0/sdk/ui/). It runs in Expo Go on iOS and Android, and on web.

## Features

- **Explore feed**: endless. Each batch takes a few random unseen items from a few random lists.
- **Topics**: all ~670 awesome lists from the master index, grouped under sticky category headers, with search (one ranked list of results; the tab bar hides while you type), category chips (pull down at the top and they stretch, following your finger, into a paged grid of cards; let go early and they spring back), a random pick, and a follow button on every row. Lists you follow or pasted sit in a strip on top. Opening one gives a shuffled feed of that list, unseen items first.
- **More on GitHub**: popular, recently maintained repos tagged [`awesome`](https://github.com/topics/awesome) that aren't in the index (top 300 by stars, at least 200 stars, pushed in the last two years, filtered to ones that look like lists), shown with star counts as their own Topics section. Explore mixes one of them into each batch of four lists. Repos that turn out not to be lists are hidden for a week after their first open.
- **Paste a link**: open any GitHub repo as a feed, including awesome lists that aren't in the index. Paste a URL or `owner/repo` into the Topics search, tap the paste button in the search field, or share a GitHub link to the app from another app's share sheet (share sheet needs a development or release build, not Expo Go). Recently pasted lists are shown at the top of Topics.
- **Social-style slides**: the live preview fills the whole slide. The name and description sit on top at the bottom left. A rail on the right has the avatar of the list it came from (its **channel**; tap to open it) with a follow badge, then Save, Share, Open and GitHub.
- **Following tab**: follow a list from the rail's avatar badge or a Topics row. The Following tab mixes entries from every list you follow, unseen first. Tap a chip to open that list, long-press it to unfollow.
- **Look**: JetBrains Mono for titles, labels, chips and counts; Google Sans Flex for descriptions and body text. On Android 12+ the colours follow your wallpaper (Material You); elsewhere the app uses its own dark pink palette.
- **Loading animation**: while a slide's page loads, a shader animation plays (CRT scanlines by default, or an aurora; switch in Settings) in a colour palette that differs from slide to slide, and then dissolves into the page (iOS/Android). While it loads, the slide's name and description sit in the middle and the button rail is hidden; as the page appears they move to the bottom left and the rail slides in. Pages start below the status bar and fade out under it.
- **Live previews**: each slide shows the repo's README (rendered in-app, dark theme), or for other links the live website once you stop on the card. The next card's README is already drawn before you swipe. Tap to read the full README; GitHub's preview image shows until the live preview is ready.
- **In-app browser** (iOS/Android): opens links without leaving the app. Close, title and host at the top, a load progress bar, and a toolbar at the bottom with back, forward, reload, share and **Open in browser** (system default). On web, links open in a new tab.
- **Saved tab**: double-tap a card or press Save. Saved links show as link previews (the page's Open Graph image, site name and icon, cached for a week; GitHub repos use GitHub's social card). The gear opens Settings.
- **Settings**: a native settings list (SwiftUI `List` on iOS, Material 3 `ListItem`s on Android) with a screen per category: **General** (which tab the app opens on), **Browsing** (open links in the in-app or system browser; force dark mode for websites, Android only), **Feed** (loading effect, swipe haptics), **Data** (reset seen history, clear cached lists) and **About**.
- **Haptics** (iOS/Android): a tick as each swipe lands on a new slide (switch off in Settings), and distinct feedback for save/follow on and off, double-tap save, long-press, category chips, the random pick, and paste found / not found. Android uses the system's own haptic effects.
- **Seen tracking**: items you've already scrolled past are skipped (resettable).
- **Offline**: parsed lists are cached for 24 hours, and the stale copy is used when there's no connection.
- **No GitHub token**: the index and READMEs come from `raw.githubusercontent.com`, which has no API rate limit. The "More on GitHub" lists come from one cached GitHub search a day (three requests); if it's rate-limited or offline, the curated index works on its own.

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
| `npm run gen:icons` | Regenerate the icon SVGs, tab bar PNGs and Android settings icons |
| `npm run test:community` | Check the "More on GitHub" filter, then parse every community list live and report how many work |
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
    (tabs)/_layout.tsx       native tabs: Explore / Following / Topics / Saved
    (tabs)/index.tsx         Explore feed
    (tabs)/following.tsx     feed mixed from followed lists
    (tabs)/topics.tsx        list browser (search, category, random)
    (tabs)/saved.tsx         saved items; the gear opens Settings
    settings/index.tsx       settings: list of categories
    settings/[section].tsx   one settings category
    topic/[owner]/[repo].tsx feed for one awesome list
    browser.tsx              in-app browser route
    readme.tsx               full-screen README reader
    +native-intent.ts        routes the iOS share-extension deep link home
  components/
    Feed.tsx                 full-screen vertical pager
    FeedCard.tsx             slide background (tap expands, double-tap saves)
    SlideOverlay.tsx         text, channel and right rail drawn over a slide
    RailButton.tsx           icons (Solar, drawn with react-native-svg) and rail buttons
    ChannelChip.tsx          a list's avatar and name (Topics and Following strips)
    CategoryChips.tsx        Topics category chips: a row of pills that morphs into a paged grid of cards
    SheetHeader.tsx          header and icon buttons for the reader and browser
    preview/PreviewPool.tsx  reused WebViews layered over the cards
    preview/ReadmeSlot.tsx   README preview slot (iframe on web)
    preview/SiteSlot.tsx     live-site slot (none on web)
    preview/LoadingVeil.tsx  Skia loading animation over a slide (none on web)
    preview/veils/           its shaders: scanlines, aurora
    LinkPreviewCard.tsx      a saved link drawn as a link preview
    ReadmeView.tsx           full README WebView (iframe on web)
    TopFade.tsx              dark fade under the status bar on feeds
    ShareIntentHandler.tsx   opens links shared from other apps
    settings/                Settings screens (.ios: SwiftUI List, .android: Compose ListItems), categories, actions
    DialogHost(.ios/.android).tsx  native dialogs (SwiftUI alert / Material 3 AlertDialog via Expo UI); open with showDialog()
    InAppBrowser.tsx         WebView browser (iOS/Android)
    InAppBrowser.web.tsx     web fallback (new tab)
  hooks/
    useIndex.ts              master list index
    useFeed.ts               topic and surprise feeds
    useTabBarInset.ts        space to leave for the floating iOS tab bar
    usePullToExpand.ts       pull down at the top of a list to drive an animation with the finger
  lib/
    parse.ts                 tolerant awesome-list markdown parser
    catalog.ts               index → lists, README → feed items
    github.ts                raw README fetch, repo URL / pasted-text parsing, preview images
    lists.ts                 cached loaders, and lists that turned out empty
    githubTopic.ts           "More on GitHub": the cached topic:awesome search
    githubTopicMeta.ts       its query, list filter, emoji cleanup and star formatting
    feed.ts                  shuffling and batch mixing
    dialog.ts                showDialog() and the dialog state
    chipGrid.ts              row and card-grid layout for the category chips
    tabBar.ts                hide/show the tab bar (while searching)
    store.ts                 saved, seen, followed and pasted state (useSyncExternalStore)
    storage.ts               AsyncStorage helpers and the cache
    links.ts                 open, expand, share
    haptics.ts               haptic(kind): one meaning, the right native effect per platform
    linkPreview.ts           Open Graph previews for saved links (fetch, cache, hook)
    linkMeta.ts              Open Graph / icon parsing
    readmeCache.ts           in-memory README cache and prefetch
    readmeHtml.ts            README markdown → HTML document (CSP, bridge, DOMPurify)
    sanitize(.web).ts        README sanitizing on web (DOMPurify); native sanitizes in the WebView
    purifyConfig.ts          DOMPurify settings shared by both
    readmeNavigation.ts      README WebViews may only show their own document
    generated/purify.ts      DOMPurify source for the WebView shell (npm run gen:purify)
  constants/theme.ts         colors (Material You on Android 12+), fonts, slide tints, loading-animation palettes
  constants/fontFaces.ts     font faces: JetBrains Mono (display) and Google Sans Flex (reading)
  constants/veil.ts          loading-animation styles (scanlines default)
  constants/icons.ts         every icon by name (Solar, Broken style), no emoji
  constants/generated/solarIcons.ts  icon SVGs (npm run gen:icons)
assets/tab-icons/            tab bar icons rendered to PNG (npm run gen:icons)
scripts/gen-icons.mjs        picks the Solar icons and renders the tab icons
scripts/check-parser.ts      parser smoke test against live READMEs
scripts/check-community.ts   community-list filter checks and live parse rate
.github/workflows/           CI and Android APK builds
docs/how-it-works.md         data flow, parser rules, feeds, storage
```

## UI approach

Text and buttons in the README reader use **Expo UI's universal components** (`import { … } from '@expo/ui'`). They render SwiftUI on iOS, Jetpack Compose on Android, and React Native views on web. React Native is used where Expo UI has no equivalent or a custom look is needed: the paging `FlatList` behind the feed, the Topics and Saved screens (Topics is a [LegendList](https://legendapp.com/open-source/list/) `SectionList` with sticky headers; Saved is a list of link-preview cards), `expo-image` for previews, `react-native-svg` for icons, `react-native-gesture-handler` for the Topics pull-down, and `react-native-webview`. Tabs use Expo Router's `NativeTabs`.

Icons are the [Solar](https://icon-sets.iconify.design/solar/) set by 480 Design ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), in its Broken style (Bold for the saved state and selected tabs), so they look the same on iOS, Android and web. The GitHub icon is from [Akar Icons](https://akaricons.com) (MIT). To add one, name it in `scripts/gen-icons.mjs` and run `npm run gen:icons`.

See [docs/how-it-works.md](docs/how-it-works.md) for the details.

## Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, and so on, with an optional scope such as `feat(parser): …`.
