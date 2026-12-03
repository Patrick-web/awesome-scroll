/** A GitHub repository reference. */
export type RepoRef = {
  owner: string;
  repo: string;
};

/** One awesome list: from the master index (sindresorhus/awesome), the GitHub topic, or a pasted link. */
export type AwesomeList = RepoRef & {
  /** Stable key, `owner/repo` lowercased. */
  key: string;
  /** Display name from the index, e.g. "React Native". */
  title: string;
  description: string;
  /** Index section, e.g. "Platforms" or "Front-End Development". */
  category: string;
  /** The list's logo (first non-badge image in its README), when it has one. */
  logo?: string;
  /** Where the list came from: the curated index (default) or the GitHub `awesome` topic. */
  source?: 'index' | 'github';
  /** GitHub stars, for lists from the topic. */
  stars?: number;
  /** Last push, ISO date, for lists from the topic. */
  pushedAt?: string;
};

/** One entry parsed out of an awesome list's README. */
export type FeedItem = {
  /** Unique across lists: `<listKey>|<url>`. */
  id: string;
  name: string;
  url: string;
  description: string;
  /** Heading path inside the list, e.g. ["UI Components", "Buttons"]. */
  path: string[];
  /** The list this item came from: its "channel" in the feed. */
  list: Pick<AwesomeList, 'key' | 'title' | 'owner' | 'repo' | 'logo'>;
  /** Set when `url` points at a GitHub repository. */
  github?: RepoRef;
};
