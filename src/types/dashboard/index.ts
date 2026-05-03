export type IntegrationKey =
  | "meta_ads"
  | "meta_posts"
  | "substack"
  | "gsc"
  | "ga4"
  | "threads"
  | "instagram"
  | "youtube";

export type ContentPlatform =
  | "Threads"
  | "Substack"
  | "Facebook"
  | "Instagram"
  | "Google Search"
  | "Blog"
  | "Meta Ads";

export type FunnelStage = "awareness" | "engagement" | "conversion" | "retention";

export interface DashboardKpi {
  label: string;
  value: string;
  delta: string;
  deltaDirection: "up" | "down" | "flat";
  helper: string;
  sparkline: number[];
}

export interface DailyImpactPoint {
  date: string;
  traffic: number;
  revenue: number;
  leads: number;
  publishedCount: number;
  paidTraffic: number;
  organicTraffic: number;
  socialTraffic: number;
}

export interface ContentImpactItem {
  id: string;
  platform: ContentPlatform;
  tag: string;
  title: string;
  publishedAt: string;
  views: number;
  clicks: number;
  sales: number;
  subscribers: number;
  roi: number;
  engagementRate: number;
  assistedRevenue: number;
  funnelStage: FunnelStage;
  campaign: string;
  contentType: "post" | "newsletter" | "article" | "ad";
  status: "hot" | "steady" | "watch";
}

export interface PlatformPerformance {
  platform: string;
  published: string;
  outputMetric: string;
  supportMetric: string;
  recommendation: string;
  shareOfTraffic: number;
}

export interface MonthlyReportItem {
  month: string;
  revenue: number;
  adSpend: number;
  orders: number;
  leads: number;
  roas: number;
}

export interface SubscriberSeriesPoint {
  date: string;
  gained: number;
  churned: number;
}

export interface InsightCard {
  title: string;
  body: string;
}

export interface IntegrationStatus {
  key: IntegrationKey;
  label: string;
  status: "ready" | "needs-access" | "planned";
  description: string;
  mode?: "mock" | "configured" | "live";
  lastSyncedAt?: string;
}

export interface SourceTrafficItem {
  source: string;
  sessions: number;
  revenue: number;
  leads: number;
  conversionRate: number;
}

export interface ActionPlanItem {
  id: string;
  title: string;
  owner: string;
  dueLabel: string;
  priority: "critical" | "high" | "medium";
  rationale: string;
}

export interface PermissionChecklistItem {
  service: string;
  accessLevel: string;
  whyItMatters: string;
}

export interface DashboardSnapshot {
  kpis: DashboardKpi[];
  dailyImpact: DailyImpactPoint[];
  topContent: ContentImpactItem[];
  platformPerformance: PlatformPerformance[];
  monthlyReports: MonthlyReportItem[];
  subscriberSeries: SubscriberSeriesPoint[];
  insights: InsightCard[];
  integrations: IntegrationStatus[];
  sourceBreakdown: SourceTrafficItem[];
  actionPlan: ActionPlanItem[];
  permissionChecklist: PermissionChecklistItem[];
}
