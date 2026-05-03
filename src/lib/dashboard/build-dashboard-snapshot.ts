import { access, readFile } from "fs/promises";
import path from "path";

import { dashboardSnapshot as mockSnapshot } from "@/data/dashboard/mock-dashboard";
import type { DashboardSnapshot, IntegrationKey, IntegrationStatus } from "@/types/dashboard";

type DashboardSourceMode = "mock" | "hybrid" | "live";

type ProviderConfig = {
  key: IntegrationKey;
  label: string;
  envKeys: string[];
  fileEnvKey?: string;
  description: string;
};

type ProviderState = {
  key: IntegrationKey;
  mode: "mock" | "configured" | "live";
  hasCredentials: boolean;
  hasImportFile: boolean;
  lastSyncedAt?: string;
};

const providerConfigs: ProviderConfig[] = [
  {
    key: "meta_ads",
    label: "Meta Ads",
    envKeys: ["META_ACCESS_TOKEN", "META_AD_ACCOUNT_ID"],
    fileEnvKey: "META_REPORT_PATH",
    description: "Meta 廣告花費、ROAS 與 campaign 成效",
  },
  {
    key: "meta_posts",
    label: "Facebook / Instagram 內容",
    envKeys: ["META_ACCESS_TOKEN", "META_PAGE_ID"],
    fileEnvKey: "META_POSTS_EXPORT_PATH",
    description: "Facebook 粉專與 Instagram 內容表現",
  },
  {
    key: "substack",
    label: "Substack Publication",
    envKeys: ["SUBSTACK_PUBLICATION_ID", "SUBSTACK_API_KEY"],
    fileEnvKey: "SUBSTACK_REPORT_PATH",
    description: "電子報開信、點擊、訂閱與退訂",
  },
  {
    key: "gsc",
    label: "Google Search Console",
    envKeys: ["GSC_PROPERTY_SITE_URL", "GOOGLE_SERVICE_ACCOUNT_EMAIL"],
    fileEnvKey: "GSC_EXPORT_PATH",
    description: "自然搜尋查詢、頁面、曝光、點擊",
  },
  {
    key: "ga4",
    label: "Google Analytics 4",
    envKeys: ["GA4_PROPERTY_ID", "GOOGLE_SERVICE_ACCOUNT_EMAIL"],
    fileEnvKey: "GA4_EXPORT_PATH",
    description: "流量來源、landing page、事件與營收歸因",
  },
];

async function fileExists(targetPath: string) {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function readTimestampFromFile(filePath: string) {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as { generatedAt?: string; lastSyncedAt?: string };
    return parsed.lastSyncedAt ?? parsed.generatedAt;
  } catch {
    return undefined;
  }
}

async function getProviderState(config: ProviderConfig): Promise<ProviderState> {
  const hasCredentials = config.envKeys.every((envKey) => Boolean(process.env[envKey]));
  const configuredPath = config.fileEnvKey ? process.env[config.fileEnvKey] : undefined;
  const normalizedPath = configuredPath
    ? path.isAbsolute(configuredPath)
      ? configuredPath
      : path.join(process.cwd(), configuredPath)
    : undefined;
  const hasImportFile = normalizedPath ? await fileExists(normalizedPath) : false;
  const lastSyncedAt = hasImportFile && normalizedPath ? await readTimestampFromFile(normalizedPath) : undefined;

  return {
    key: config.key,
    mode: hasImportFile ? "live" : hasCredentials ? "configured" : "mock",
    hasCredentials,
    hasImportFile,
    lastSyncedAt,
  };
}

function withProviderModes(snapshot: DashboardSnapshot, providerStates: ProviderState[]): DashboardSnapshot {
  const stateMap = new Map(providerStates.map((item) => [item.key, item]));

  return {
    ...snapshot,
    integrations: snapshot.integrations.map((integration): IntegrationStatus => {
      const providerState = stateMap.get(integration.key);

      if (!providerState) {
        return integration;
      }

      if (providerState.mode === "live") {
        return {
          ...integration,
          status: "ready",
          mode: "live",
          lastSyncedAt: providerState.lastSyncedAt,
          description: `${integration.description} 已偵測到可用資料來源，進入 live sync 準備狀態。`,
        };
      }

      if (providerState.mode === "configured") {
        return {
          ...integration,
          status: integration.status === "planned" ? "planned" : "ready",
          mode: "configured",
          description: `${integration.description} 已偵測到授權設定，等待首次資料同步。`,
        };
      }

      return {
        ...integration,
        mode: "mock",
      };
    }),
  };
}

export async function buildDashboardSnapshot() {
  const providerStates = await Promise.all(providerConfigs.map(getProviderState));
  const liveCount = providerStates.filter((item) => item.mode === "live").length;
  const configuredCount = providerStates.filter((item) => item.mode === "configured").length;
  const source: DashboardSourceMode =
    liveCount === providerStates.length && liveCount > 0
      ? "live"
      : liveCount > 0 || configuredCount > 0
        ? "hybrid"
        : "mock";

  return {
    generatedAt: new Date().toISOString(),
    source,
    snapshot: withProviderModes(mockSnapshot, providerStates),
    providerStates,
  };
}
