# Knotes2 Local Import

這份文件把「改從本機 Knotes2 抓資料」先收斂成第一版可執行需求。

## 目標

- 以本機 Knotes2 資料為主來源，不依賴 Yinxiang / Evernote China 雲端 API。
- 匯入流程必須可重跑、可去重、可產出檢查報表。
- 先輸出可人工檢查的 local manifest，再接 raw / payload / Notion。
- 最終輸出格式：每本書一個 Markdown 檔，包含書名、作者、書摘。

## 已確認的本機資料位置

- Knotes2 app data: `~/Library/Application Support/Knotes2`
- IndexedDB / LevelDB: `~/Library/Application Support/Knotes2/IndexedDB/file__0.indexeddb.leveldb`
- Images: `~/Library/Application Support/Knotes2/images`

## 第一版匯入範圍

第一版先抽取 LevelDB 裡穩定可讀的 metadata：

- 書名 / note title
- OneNote page id
- OneNote section id
- OneNote web URL
- Evernote note id
- Knotes local id
- 出現於哪些 LevelDB 檔案

輸出位置：

- `imports/knotes2-local/manifest.json`
- `imports/knotes2-local/manifest.csv`
- `imports/knotes2-local/REPORT.md`

## 內容檢查

執行：

```bash
npm run check:knotes-local-content
```

目前檢查結果：

- 預期書本數：`1189`
- 本機 IndexedDB 已解析唯一 book id：`864`
- 已解析書摘段落：`1879`
- 有書摘內容的 book id：`771`
- 有書名的 book id：`230`
- 有作者的 book id：`236`
- 同時有書名與書摘、可直接輸出 Markdown：`147`
- 距離 `1189` 仍缺：`325`

輸出：

- `imports/knotes2-local/content-check.json`
- `imports/knotes2-local/CONTENT-CHECK.md`

判讀：

- 本機 Knotes2 確實有實際書摘內容可抓。
- 目前還不能宣稱已完整抓到 `1189` 本。
- 最大缺口不是書摘，而是 book id 對應書名/作者的完整 metadata 解碼。
- 下一步要先完整還原 Knotes `book` 表，再批次產生每本書一個 Markdown。

## 暫不承諾的部分

Knotes2 的 LevelDB 是 Chromium IndexedDB 格式，純文字書摘內容有些存在於二進位 record 中，但不是每筆都能只靠字串掃描可靠還原。第一版先不把它當成完整書摘來源，避免產生看似成功、其實缺段或亂序的資料。

後續若要完整匯入書摘，有三條路：

- 找到 Knotes app 內建 export 功能產出的 Markdown / HTML / TXT。
- 解析 IndexedDB record schema，把 book / clipping / content 的關聯正式還原。
- 以 OneNote 本機或 Graph 匯出作為內容來源，Knotes 本機 metadata 作為去重與對照索引。

## 執行方式

```bash
node scripts/import-knotes-local.mjs
```

可指定來源與輸出：

```bash
node scripts/import-knotes-local.mjs \
  --indexeddb-dir "$HOME/Library/Application Support/Knotes2/IndexedDB/file__0.indexeddb.leveldb" \
  --output-dir imports/knotes2-local
```

## 驗收條件

- `manifest.json` 能穩定列出唯一書名與 OneNote / Evernote 對照 ID。
- 重跑不應新增重複列。
- 後續 raw / payload 匯入只使用 manifest 中尚未處理的唯一紀錄。
