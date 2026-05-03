# 怪獸科技營運儀表板權限清單

這份文件是給你或協助開權限的人看的最短版本。系統頁、資料欄位、分析模組與後續 API 接口都已經先排好，所以現在真正需要你提供的，只有外部平台的「唯讀」權限。

## 第一階段必備權限

### 1. Meta Business Manager
- 需要內容：
  - `Meta Business Manager` 可看廣告帳戶的 `Read` 或 `Analyst` 權限
  - 相關 Facebook 粉專與 Instagram 商業帳號的 Insights / 內容成效讀取權限
- 目的：
  - 抓廣告花費、Campaign / Ad Set / Ad 級別成效
  - 抓貼文發佈時間、互動、點擊與導站流量
  - 對齊「哪篇內容帶來多少流量與營收」

### 2. Substack Publication Admin
- 需要內容：
  - 你的 Substack publication 後台可讀取 newsletter analytics
  - 最理想是 admin 或 publication analytics 可讀取權限；若未來有 API / 匯出限制，至少要能匯出電子報數據
- 目的：
  - 抓每封電子報的開信率、CTR、CTOR、訂閱、退訂
  - 與內容主題、GA4 流量、名單淨增長做交叉分析

### 3. Google Search Console
- 需要內容：
  - 網站 property 的 `Read-only` 或以上權限
- 目的：
  - 抓自然搜尋的查詢、頁面、曝光、點擊、CTR、排名
  - 找出長尾熱門內容與可再策展的 evergreen 主題

### 4. Google Analytics 4
- 需要內容：
  - GA4 property 的 `Viewer` 或 `Analyst` 權限
- 目的：
  - 看流量來源、landing page、轉換事件、內容導購路徑
  - 把內容發佈與 sessions / conversions / revenue 放在同一時間軸

## 第二階段建議補齊

### 5. 銷售或訂單來源
- 可用來源：
  - Stripe
  - Shopify
  - Teachable / Kajabi / course 平台
  - Notion / Airtable 訂單表
- 目的：
  - 把銷售金額、商品別、訂單數接回 dashboard
  - 真正算出內容 ROI 與 ROAS

### 6. CRM / 名單系統
- 可用來源：
  - Kit / ConvertKit
  - Beehiiv
  - Ghost
  - Airtable / Notion / HubSpot
- 目的：
  - 區分新訂閱、舊名單、來源渠道與自動化漏斗成效

## 你只需要準備給工程端的資訊

1. Meta Business Manager 帳號邀請
2. Substack publication 可存取權限
3. GSC property 存取
4. GA4 property 存取
5. 若有銷售系統，再提供對應唯讀帳號或 API key
6. 一份簡單對照表：
   - 哪些網站是主站
   - 哪些 Facebook / Instagram / Threads 帳號屬於怪獸科技
   - 哪個 Substack 是主電子報
   - 哪些商品或服務算營收

## 這次已完成的系統範圍

- 獨立後台頁面，不整合進官網內容頁
- 可操作的 dashboard 畫面，已能切換熱門內容與高轉換內容視角
- 統一資料模型：內容、流量、名單、廣告、自然搜尋、營收
- API 入口：後續可把 Meta / Substack / GSC / GA4 真實資料接進同一份 snapshot
- 權限清單模組：登入後可直接對照尚未完成的外部整合

## 建議的實作順序

1. 先接 GA4 + GSC，讓流量與自然搜尋先完整
2. 再接 Substack，把名單成長與電子報表現補齊
3. 再接 Meta Ads / 社群內容，把廣告與貼文影響對齊
4. 最後接訂單 / CRM，把營收與名單品質正式串起來

## 目前這個 repo 已經先完成的骨架

- `src/app/dashboard/page.tsx`
- `src/components/dashboard/operations-dashboard.tsx`
- `src/data/dashboard/mock-dashboard.ts`
- `src/app/api/dashboard/route.ts`

這代表系統頁、資料欄位與未來 API 入口都已經先排好。下一步只需要把真實平台資料接進相同欄位，不必重做整個系統。
