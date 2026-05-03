import syncedContent from "@/data/generated/synced-content.json";
import { SyncedContentItem, SyncedContentSnapshot } from "@/types/content";

const snapshot = syncedContent as SyncedContentSnapshot;

export function getSyncedSnapshot() {
  return snapshot;
}

export function getSyncedItems(limit?: number) {
  const sorted = [...snapshot.items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return typeof limit === "number" ? sorted.slice(0, limit) : sorted;
}

export function getSyncedItemsByPlatform(platform: SyncedContentItem["platform"], limit?: number) {
  const filtered = getSyncedItems().filter((item) => item.platform === platform);
  return typeof limit === "number" ? filtered.slice(0, limit) : filtered;
}

export function getRelatedSyncedItems(itemId: string, limit = 6) {
  const item = snapshot.items.find((entry) => entry.id === itemId);
  if (!item) return [];

  const related = snapshot.items.filter((entry) => item.relatedIds.includes(entry.id));
  return related.slice(0, limit);
}

export function getSyncedItemsByTopic(topic: string, limit?: number) {
  const filtered = getSyncedItems().filter(
    (item) =>
      item.taxonomy.primaryTopic === topic || item.taxonomy.secondaryTopics.includes(topic),
  );
  return typeof limit === "number" ? filtered.slice(0, limit) : filtered;
}

export function getSyncedItemsByEntities({
  companies = [],
  people = [],
  countries = [],
  limit,
}: {
  companies?: string[];
  people?: string[];
  countries?: string[];
  limit?: number;
}) {
  const filtered = getSyncedItems().filter((item) => {
    const companyMatch = companies.some((company) => item.taxonomy.companies.includes(company));
    const peopleMatch = people.some((person) => item.taxonomy.people.includes(person));
    const countryMatch = countries.some((country) => item.taxonomy.countries.includes(country));
    return companyMatch || peopleMatch || countryMatch;
  });

  return typeof limit === "number" ? filtered.slice(0, limit) : filtered;
}
