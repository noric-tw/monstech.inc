# 怪獸知識庫新書匯入流程

目標：你之後丟未整理書摘時，先轉成既有 Knotes 書摘/筆記格式，再重建 Obsidian vault，讓書庫本數、分類、作者索引、比較標籤、關聯資料一起更新。

## 資料夾

- Inbox：`imports/new-book-inbox`
- Inbox Archive：`imports/new-book-inbox-archive`
- Canonical Markdown：`imports/knotes2-complete-md-2026-04-28`
- Obsidian Vault：`imports/monster-knowledge-obsidian`
- App data：`imports/monster-knowledge-obsidian/90-Data`

## 你給我的格式

最省人工的格式如下；`category` 和 `compare_tags` 可先空著，由我讀書摘後補。

```markdown
---
title: 書名
author: 作者
publisher:
published:
category:
compare_tags:
---

第一則原始書摘。

筆記：這則書摘的個人筆記，可省略。

第二則原始書摘。
```

書名寫入規則：只保留主書名，不寫副標。若來源是 `百年，並不孤寂：台灣電子業的逆襲`，匯入時統一寫成 `百年，並不孤寂`；中英文冒號 `：` / `:` 後面的副標會自動移除。

也可以直接貼散亂文字，但至少要有書名與書摘。沒有作者時會用書名去重；有作者時用「書名 + 作者」去重。

## 指令

1. 把新書檔案放進 `imports/new-book-inbox`，副檔名用 `.md` 或 `.txt`。
2. 先 dry run 檢查：

```bash
npm run import:rough-book -- --dry-run
```

3. 確認無誤後，一次跑完整流程：

```bash
npm run process:new-books
```

這會依序匯入新書、重建 Obsidian vault、產生資料庫健檢報告。

若只要重建既有書庫與健檢，跑：

```bash
npm run refresh:knowledge
```

## 拆解指令

寫入 canonical Markdown：

```bash
npm run import:rough-book
```

成功匯入後，來源檔會自動移到 `imports/new-book-inbox-archive/YYYY-MM-DD`，讓 inbox 永遠只放待處理檔案。若要保留在 inbox，可加 `-- --keep-inbox`。

重建 Obsidian vault 與索引：

```bash
npm run export:knotes-obsidian
```

最後做資料庫健檢：

```bash
npm run audit:knowledge
```

## 去重規則

- 同書名 + 同作者：視為同一本，跳過，不新增。
- 只有書名、沒有作者：若同書名已存在，跳過，避免誤新增。
- 同書名但作者不同：保留，檔名會自動加作者，例如 `策略思考 - 御立尚資.md`。

## 我之後會幫你做的事

- 把未整理書摘整理成 `### n. 書摘` 與 `#### 筆記`。
- 若一本書超過 20 則書摘，主書頁只保留 20 則內的核心書摘，完整原文移到 `15-Raw-Excerpts` 並從主書頁連回。
- 從內容判斷主分類與 compare_tags，最多 4 個。
- 保留必要屬性：作者、分類、比較標籤、來源、書摘數、筆記數。
- 出版社、出版年月、ISBN 是選填 enrichment；只有高價值書、新書或需要年代判斷時才補，避免為全量補齊浪費網路查詢與 token。
- 重建作者索引、分類索引、標籤索引、主題地圖、跨書關聯資料。
- 回報新增幾本、跳過哪些重複、目前總書數與 `90-Data/books.json` 位置。
