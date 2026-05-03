export type Topic = {
  slug: string;
  name: string;
  description: string;
  whyItMatters: string;
  signalLabel: string;
};

export type Series = {
  slug: string;
  name: string;
  description: string;
  tone: string;
  accent: string;
  episodeCount: number;
  focus: string[];
};

export type EpisodeType = "Deep Dive" | "Field Note" | "Briefing" | "Book Signal";

export type Chapter = {
  time: string;
  title: string;
  summary: string;
};

export type FAQ = {
  question: string;
  answer: string;
};

export type Quote = {
  quote: string;
  insight: string;
};

export type Episode = {
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  date: string;
  duration: string;
  type: EpisodeType;
  series: string;
  topics: string[];
  company: string[];
  people: string[];
  countries: string[];
  year: number;
  cardMode: "company" | "person" | "concept";
  lead: string;
  keyQuestions: string[];
  chapters: Chapter[];
  quotes: Quote[];
  relatedReading: string[];
  relatedEpisodeSlugs: string[];
  faq: FAQ[];
};

export type ExternalPlatform = "vocus" | "youtube" | "substack" | "email";

export type SyncedContentItem = {
  id: string;
  platform: ExternalPlatform;
  title: string;
  summary: string;
  url: string;
  publishedAt: string;
  author: string;
  thumbnail?: string;
  tags: string[];
  contentType: "article" | "post" | "video" | "podcast" | "newsletter" | "email";
  sourceLabel: string;
  canonicalSlug: string;
  seriesHint: string;
  relatedIds: string[];
  taxonomy: {
    primaryTopic: string;
    secondaryTopics: string[];
    companies: string[];
    people: string[];
    countries: string[];
    concepts: string[];
  };
};

export type SyncedContentSnapshot = {
  generatedAt: string;
  sources: {
    vocus: string;
    youtube: string;
    substack: string;
    email: string[];
  };
  items: SyncedContentItem[];
};
