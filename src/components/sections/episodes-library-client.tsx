"use client";

import { useMemo, useState } from "react";

import { EpisodeCard } from "@/components/ui/episode-card";
import { SearchBar } from "@/components/ui/search-bar";
import { Episode, SyncedContentItem } from "@/types/content";
import { cn } from "@/lib/utils";
import { SyncedContentCard } from "@/components/ui/synced-content-card";

type SortMode = "Newest" | "Oldest" | "Longest";

const contentTabs = ["All", "Deep Dive", "Field Note", "Briefing", "Book Signal", "Video", "Article", "Newsletter", "Podcast"] as const;

export function EpisodesLibraryClient({
  episodes,
  syncedItems,
}: {
  episodes: Episode[];
  syncedItems: SyncedContentItem[];
}) {
  const [query, setQuery] = useState("");
  const [activeType, setActiveType] = useState<(typeof contentTabs)[number]>("All");
  const [topicFilter, setTopicFilter] = useState("All topics");
  const [companyFilter, setCompanyFilter] = useState("All companies");
  const [peopleFilter, setPeopleFilter] = useState("All people");
  const [countryFilter, setCountryFilter] = useState("All countries");
  const [seriesFilter, setSeriesFilter] = useState("All series");
  const [yearFilter, setYearFilter] = useState("All years");
  const [sortMode, setSortMode] = useState<SortMode>("Newest");

  const filterConfig = useMemo(
    () => ({
      topics: Array.from(
        new Set([
          ...episodes.flatMap((episode) => episode.topics),
          ...syncedItems.flatMap((item) => [item.taxonomy.primaryTopic, ...item.taxonomy.secondaryTopics]),
        ]),
      ).sort(),
      companies: Array.from(
        new Set([...episodes.flatMap((episode) => episode.company), ...syncedItems.flatMap((item) => item.taxonomy.companies)]),
      ).sort(),
      people: Array.from(
        new Set([...episodes.flatMap((episode) => episode.people), ...syncedItems.flatMap((item) => item.taxonomy.people)]),
      ).sort(),
      countries: Array.from(
        new Set([...episodes.flatMap((episode) => episode.countries), ...syncedItems.flatMap((item) => item.taxonomy.countries)]),
      ).sort(),
      series: Array.from(new Set([...episodes.map((episode) => episode.series), ...syncedItems.map((item) => item.seriesHint)])).sort(),
      years: Array.from(
        new Set([...episodes.map((episode) => episode.year), ...syncedItems.map((item) => Number(item.publishedAt.slice(0, 4)))]),
      ).sort((a, b) => b - a),
    }),
    [episodes, syncedItems],
  );

  const filteredArchive = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const internalMatches = episodes
      .filter((episode) => {
        const searchTarget = [
          episode.title,
          episode.subtitle,
          episode.summary,
          episode.topics.join(" "),
          episode.company.join(" "),
          episode.people.join(" "),
          episode.countries.join(" "),
          episode.series,
        ].join(" ").toLowerCase();

        const matchesQuery = normalizedQuery.length === 0 || searchTarget.includes(normalizedQuery);
        const matchesType = activeType === "All" || episode.type === activeType;
        const matchesTopic = topicFilter === "All topics" || episode.topics.includes(topicFilter);
        const matchesCompany = companyFilter === "All companies" || episode.company.includes(companyFilter);
        const matchesPeople = peopleFilter === "All people" || episode.people.includes(peopleFilter);
        const matchesCountry = countryFilter === "All countries" || episode.countries.includes(countryFilter);
        const matchesSeries = seriesFilter === "All series" || episode.series === seriesFilter;
        const matchesYear = yearFilter === "All years" || String(episode.year) === yearFilter;

        return matchesQuery && matchesType && matchesTopic && matchesCompany && matchesPeople && matchesCountry && matchesSeries && matchesYear;
      })
      .map((episode) => ({
        id: episode.slug,
        kind: "episode" as const,
        date: episode.date,
        durationValue: Number.parseInt(episode.duration, 10),
        node: episode,
      }));

    const externalMatches = syncedItems
      .filter((item) => {
        const searchTarget = [
          item.title,
          item.summary,
          item.taxonomy.primaryTopic,
          item.taxonomy.secondaryTopics.join(" "),
          item.taxonomy.companies.join(" "),
          item.taxonomy.people.join(" "),
          item.taxonomy.countries.join(" "),
          item.taxonomy.concepts.join(" "),
          item.seriesHint,
          item.sourceLabel,
        ].join(" ").toLowerCase();

        const typeLabel = item.contentType.charAt(0).toUpperCase() + item.contentType.slice(1);
        const matchesQuery = normalizedQuery.length === 0 || searchTarget.includes(normalizedQuery);
        const matchesType = activeType === "All" || typeLabel === activeType;
        const matchesTopic =
          topicFilter === "All topics" ||
          item.taxonomy.primaryTopic === topicFilter ||
          item.taxonomy.secondaryTopics.includes(topicFilter);
        const matchesCompany = companyFilter === "All companies" || item.taxonomy.companies.includes(companyFilter);
        const matchesPeople = peopleFilter === "All people" || item.taxonomy.people.includes(peopleFilter);
        const matchesCountry = countryFilter === "All countries" || item.taxonomy.countries.includes(countryFilter);
        const matchesSeries = seriesFilter === "All series" || item.seriesHint === seriesFilter;
        const matchesYear = yearFilter === "All years" || item.publishedAt.startsWith(yearFilter);

        return matchesQuery && matchesType && matchesTopic && matchesCompany && matchesPeople && matchesCountry && matchesSeries && matchesYear;
      })
      .map((item) => ({
        id: item.id,
        kind: "synced" as const,
        date: item.publishedAt,
        durationValue: 0,
        node: item,
      }));

    return [...internalMatches, ...externalMatches]
      .sort((a, b) => {
        if (sortMode === "Oldest") return a.date.localeCompare(b.date);
        if (sortMode === "Longest") return b.durationValue - a.durationValue;
        return b.date.localeCompare(a.date);
      });
  }, [activeType, companyFilter, countryFilter, episodes, peopleFilter, query, seriesFilter, sortMode, syncedItems, topicFilter, yearFilter]);

  return (
    <div className="space-y-8">
      <SearchBar
        placeholder="Search companies, topics, people, countries, books"
        value={query}
        onChange={setQuery}
        showFiltersButton
        tone="light"
      />

      <div className="flex flex-wrap gap-3">
        {contentTabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveType(tab)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm transition",
              activeType === tab
                ? "border-[#1F63D8]/20 bg-[#1F63D8]/8 text-[#111111]"
                : "border-black/10 bg-white text-[#6b655f] hover:text-[#111111]",
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid gap-4 rounded-[1.8rem] border border-black/10 bg-white p-5 shadow-[0_18px_50px_rgba(16,24,40,0.05)] md:grid-cols-2 xl:grid-cols-7">
        <FilterSelect label="Topic" value={topicFilter} onChange={setTopicFilter} options={["All topics", ...filterConfig.topics]} />
        <FilterSelect
          label="Company"
          value={companyFilter}
          onChange={setCompanyFilter}
          options={["All companies", ...filterConfig.companies]}
        />
        <FilterSelect label="Person" value={peopleFilter} onChange={setPeopleFilter} options={["All people", ...filterConfig.people]} />
        <FilterSelect
          label="Country"
          value={countryFilter}
          onChange={setCountryFilter}
          options={["All countries", ...filterConfig.countries]}
        />
        <FilterSelect label="Series" value={seriesFilter} onChange={setSeriesFilter} options={["All series", ...filterConfig.series]} />
        <FilterSelect label="Year" value={yearFilter} onChange={setYearFilter} options={["All years", ...filterConfig.years.map(String)]} />
        <FilterSelect label="Sort" value={sortMode} onChange={(value) => setSortMode(value as SortMode)} options={["Newest", "Oldest", "Longest"]} />
      </div>

      <div className="flex items-center justify-between text-sm text-[#7a746d]">
        <span>{filteredArchive.length} results</span>
        <span>Search across Monstech episodes, YouTube, Vocus, and Substack by shared taxonomy</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {filteredArchive.map((entry) => (
          entry.kind === "episode" ? (
            <EpisodeCard key={entry.id} episode={entry.node} tone="light" />
          ) : (
            <SyncedContentCard key={entry.id} item={entry.node} tone="light" />
          )
        ))}
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="text-sm">
      <span className="mb-2 block text-xs uppercase tracking-[0.24em] text-[#9AA6BC]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border border-black/10 bg-[#f8f5ef] px-4 py-3 text-sm text-[#111111] outline-none"
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
