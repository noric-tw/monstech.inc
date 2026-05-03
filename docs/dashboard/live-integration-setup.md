# 怪獸科技內部後台 Live Data Setup

這份文件是工程端接真實資料時使用的最短說明。現在 `/ops` 已經能根據設定自動切換：

- `mock`：尚未提供任何憑證或匯入檔
- `hybrid`：已提供部分平台憑證，或已有部分平台資料檔
- `live`：所有核心平台都已具備可讀取資料來源

## 目前支援的接法

### 1. 直接授權設定

請在專案根目錄建立 `.env.local`，並填入：

- `META_ACCESS_TOKEN`
- `META_AD_ACCOUNT_ID`
- `META_PAGE_ID`
- `SUBSTACK_PUBLICATION_ID`
- `SUBSTACK_API_KEY`
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`
- `GA4_PROPERTY_ID`
- `GSC_PROPERTY_SITE_URL`

參考欄位可看：

- `.env.example`

### 2. 匯入檔模式

若暫時還不方便用 API token，也可以先放匯出 JSON 檔，讓後台切到 `hybrid / live` 狀態。

可用欄位：

- `META_REPORT_PATH`
- `META_POSTS_EXPORT_PATH`
- `SUBSTACK_REPORT_PATH`
- `GA4_EXPORT_PATH`
- `GSC_EXPORT_PATH`

每個 JSON 檔建議至少包含：

```json
{
  "generatedAt": "2026-04-16T12:00:00+08:00"
}
```

若有提供 `generatedAt` 或 `lastSyncedAt`，系統會在後台畫面顯示最近同步時間。

## 系統如何判斷模式

系統會檢查：

1. 是否有對應平台的必要 env
2. 是否有對應平台的匯入 JSON 檔

判斷規則：

- 沒有設定：顯示 `mock`
- 有憑證但還沒資料：顯示 `configured`
- 有資料檔可讀：顯示 `live`

## 已完成的程式位置

- `src/app/ops/page.tsx`
- `src/components/dashboard/operations-dashboard.tsx`
- `src/app/api/dashboard/route.ts`
- `src/lib/dashboard/build-dashboard-snapshot.ts`

## 下一步建議

1. 先把 `.env.local` 建好
2. 先接 `GA4` 與 `GSC`
3. 再補 `Meta` 與 `Substack`
4. 最後把 mock snapshot 中對應欄位逐步換成真實聚合資料
