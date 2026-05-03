# Email Import Setup

這份文件是給「把 Mail 裡的歷史電子報匯入 Monstech 知識庫」使用的第一版操作說明。

如果你想要最低摩擦版本，優先使用：

```bash
npm run sync:apple-mail
```

這個指令會：

- 呼叫 Apple Mail 自動化
- 搜尋 `M觀點` 與 `曼報` 相關信件
- 先輸出到 `imports/apple-mail-export.json`
- 再自動同步進知識庫快照

如果你要走 Gmail 網頁版自動化，現在也支援：

- Google Apps Script Web App 輸出 JSON
- 專案端直接抓遠端 JSON URL

目前同步腳本已支援：

- `.mbox` 匯出檔
- `.json` 匯出檔
- Apple Mail 原生 `.mbox` bundle
- Apple Mail 原生 `.emlx` 郵件
- 預設辨識 `M觀點` 與 `曼報`
- 將 email 內容轉成與 Vocus / YouTube / Substack 同一份 `synced-content.json`

## 1. 設定匯入路徑

在專案根目錄建立 `.env.local`：

```bash
EMAIL_EXPORT_PATHS=./imports/mail
```

如果你走 Gmail Apps Script Web App，改填：

```bash
EMAIL_EXPORT_URLS=https://script.google.com/macros/s/你的部署ID/exec
```

也可以同時放多個檔案或資料夾：

```bash
EMAIL_EXPORT_PATHS=./imports/mail,./imports/gmail-takeout/monstech.mbox,/Users/you/Desktop/man-report.json
```

系統會遞迴掃描資料夾內的 `.mbox` 與 `.json`。

如果你要直接讀 Apple Mail，本機可改用：

```bash
APPLE_MAIL_PATHS=~/Library/Mail
```

也可以只指定某個 mailbox bundle：

```bash
APPLE_MAIL_PATHS=~/Library/Mail/V10/Mailboxes/Archive.mbox
```

系統會自動遞迴找出 Apple Mail 裡的 `.mbox` bundle、`.emlx` 郵件，以及一般 `.mbox` / `.json` 檔。

## 1.1 macOS 權限提醒

Apple Mail 資料通常位於：

- `~/Library/Mail`

macOS 會保護這個資料夾。如果你用終端或 Codex 來讀取它，通常需要對對應 App 開啟：

- `System Settings`
- `Privacy & Security`
- `Full Disk Access`

把你現在執行這個專案的終端 App 或 Codex Desktop 加進去之後，再重開該 App。

## 2. 執行同步

```bash
npm run sync:content
```

如果你要讓 Apple Mail 自動匯出再同步，直接跑：

```bash
npm run sync:apple-mail
```

第一次執行時，macOS 可能會跳出 Automation 權限視窗，請允許目前的終端或 Codex 控制 Mail。

成功後會更新：

- `src/data/generated/synced-content.json`

前端頁面與 `/api/content` 都會直接吃到新的 email 內容。

## 2.1 Gmail 網頁版自動化

如果你想用 Gmail 網頁版，不碰 Apple Mail：

1. 打開 [Google Apps Script](https://script.google.com/)
2. 建立一個新專案
3. 把 [scripts/gmail-export-apps-script.js](/Users/noricwang/Downloads/llm-knowledge-base-main/scripts/gmail-export-apps-script.js:1) 的內容整份貼進去
4. 按 `Deploy > New deployment`
5. 類型選 `Web app`
6. `Execute as` 選你自己
7. `Who has access` 建議先選 `Only myself`
8. 完成授權後，複製 Web App URL
9. 在專案 `.env.local` 填入：

```bash
EMAIL_EXPORT_URLS=https://script.google.com/macros/s/你的部署ID/exec
```

10. 執行：

```bash
npm run sync:content
```

這樣本地同步器會先抓 Web App 回傳的 JSON，再直接合進知識庫。

如果你希望只靠 Gmail，不碰任何本機信箱，這就是目前最接近全自動的方案。

## 3. JSON 匯出格式

如果你不是用 `.mbox` / `.emlx`，也可以提供 JSON。支援以下其中一種外層格式：

```json
[
  {
    "subject": "M觀點｜本週半導體觀察",
    "from": "M觀點 <newsletter@example.com>",
    "date": "2026-04-01T08:00:00+08:00",
    "text": "本週重點...",
    "url": "https://example.com/archive/123"
  }
]
```

或：

```json
{
  "messages": [
    {
      "subject": "曼報：AI 供應鏈更新",
      "from": "曼報 <hello@example.com>",
      "date": "2026-04-02T09:00:00+08:00",
      "html": "<p>本週內容...</p>"
    }
  ]
}
```

可辨識欄位：

- `subject` 或 `title`
- `from` / `sender` / `author`
- `date` / `sentAt` / `publishedAt` / `createdAt`
- `text` / `body` / `snippet`
- `html` / `bodyHtml`
- `url` / `permalink`

遠端 Web App 只要回傳同樣結構的 JSON，也能直接被同步器吃進來。

## 4. 自訂辨識規則

目前內建會用關鍵字辨識：

- `M觀點`
- `曼報`

如果你的寄件者名稱、主旨格式不同，可以另外建立一個 JSON 規則檔，然後在 `.env.local` 指定：

```bash
EMAIL_SOURCE_RULES_PATH=./imports/email-source-rules.json
```

範例格式：

```json
[
  {
    "id": "m-viewpoint",
    "sourceLabel": "M觀點",
    "author": "M觀點",
    "tags": ["Email", "M觀點"],
    "match": ["M觀點", "M觀點電子報", "newsletter@mdigital.com.tw"]
  },
  {
    "id": "man-report",
    "sourceLabel": "曼報",
    "author": "曼報",
    "tags": ["Email", "曼報"],
    "match": ["曼報", "hello@manreport.tw"]
  }
]
```

## 5. 建議你怎麼完善

- 優先先從 Apple Mail 直接指到 `~/Library/Mail` 或某個 `.mbox` bundle，抓 3 到 5 封 `M觀點` 與 `曼報` 檢查主旨與寄件者格式，再把 `match` 規則補準。
- 如果你不想自己找路徑，先直接跑 `npm run sync:apple-mail`，它會透過 Mail 自動化輸出 `imports/apple-mail-export.json`。
- 如果你想完全走 Gmail 網頁版，優先用 Google Apps Script Web App，再把 URL 填到 `EMAIL_EXPORT_URLS`。
- 若信件正文常有 HTML 模板、廣告或轉寄雜訊，下一步可以加入 `EMAIL_CLEANUP_RULES_PATH` 做正文清洗。
- 若你希望完全自動化，現在已可直接讀 Apple Mail；下一階段再接 Gmail API 或 IMAP，讓多來源併進同一條同步 pipeline。
- 若要真正變成 RAG 知識庫，下一步不是只有顯示列表，而是把 email 轉成 chunk、摘要、embedding，並保留 `sourceLabel`, `publishedAt`, `url`, `author` 當 metadata。
- 若你想做得更準，可以把 `M觀點`、`曼報` 各自加上 `seriesHint` override，讓它們在站內更容易和同主題的影片/文章互相串起來。

## 5.1 Apple Mail 自動化設定

可在 `.env.local` 額外調整：

```bash
APPLE_MAIL_KEYWORDS=M觀點,曼報
APPLE_MAIL_LIMIT=200
```

- `APPLE_MAIL_KEYWORDS`：逗號分隔，會拿來比對主旨、寄件者與內容
- `APPLE_MAIL_LIMIT`：最多匯出幾封

## 6. 建議匯出來源

- Apple Mail：可直接讀 `~/Library/Mail`，也可匯出 mailbox 成 `.mbox`
- Gmail：Google Takeout 匯出 `.mbox`
- 其他工具：只要能整理成上述 JSON 結構也能吃
