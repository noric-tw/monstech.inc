# Knotes2 Local Sync Progress

Updated: 2026-04-28 11:55 Asia/Taipei

## Source

- Current source: Knotes local login token + Knotes sync API payload.
- Raw payload directory: `/Users/noricwang/Downloads/llm-knowledge-base-main/imports/knotes2-local/sync-api`
- Complete Markdown export directory: `/Users/noricwang/Downloads/llm-knowledge-base-main/imports/knotes2-complete-md-2026-04-28`
- Desktop export was attempted but blocked by Codex sandbox permission (`EPERM`).

## Counts

- Raw payload: 1242 books, 11721 clippings, 7197 notes.
- Active records: 1189 books, 11565 clippings, 7095 notes.
- Active book records: 1189.
- Logical books after same-title/same-author merge: 1188.
- Books with usable content: 1159.
- Books without usable clipping/note content: 29.
- Exported Markdown book files: 1188.
- Support files: `INDEX.md`, `BOOKS_WITHOUT_CONTENT.md`, `SUMMARY.json`.
- Content coverage check: exported clipping total = 11565; exported note total = 7095.

## Duplicate Title Review

One true same-title/same-author duplicate was merged:

- `原子技巧`
- Merged Book IDs: `6773596a45bbc28ed89b518b`, `677358dc61c3b650e534d300`
- Export file: `原子技巧.md`
- Preserved content: 2 clippings, 0 notes.

Only 2 remaining duplicate title groups were found. They are not safe-delete duplicates because the authors and content differ, so the exporter keeps them as separate Markdown files.

- `沉思錄`
- Marcus Aurelius: `沉思錄 - Marcus Aurelius.md`, 7 clippings, 1 note.
- Blaise Pascal: `沉思錄 - Blaise Pascal.md`, 4 clippings, 0 notes.
- `策略思考`
- Greg Githens: `策略思考 - Greg Githens.md`, 5 clippings, 3 notes.
- 御立尚資: `策略思考 - 御立尚資.md`, 9 clippings, 2 notes.

## Spot Check

- `黑馬思維` is present as `黑馬思維.md`.
- `黑馬思維` contains 16 clippings and 16 notes, matching the expected app-internal count.

## Fit Status And Category Breakdown

- Not available from the Knotes sync payload. The sync API provides book, clipping, and note records but not the previous Yinxiang fit-status/category classification fields.
- Previous Yinxiang status counts should not be reused for this Knotes local sync run because they came from a different pipeline and smaller source set.

## Latest Imported Titles

- 當客戶說不
- 如何讓人聽你的
- 如何過你想要的生活？
- 如何改變一個人
- 認知破局
- 如何避免下一場大流行病
- 日本頂尖知識YouTuber資訊彙整術
- 人生沒有理所當然
- 人生算法
- 人生有限，你要玩出無限
- 人生路引
- 人文學科的逆襲
- 人生賽道，勇敢試也要勇敢放棄
- 人生成為
- 人慈
- 讓人一搜尋就找到你
- 人際的法則
- 讓人3秒窩心、10分鐘信賴的50個說話技巧
- 讓你一下筆就能變現
- 全球頂尖領袖親授的17堂課

## Re-run Commands

```bash
cd /Users/noricwang/Downloads/llm-knowledge-base-main
npm run fetch:knotes-sync
npm run export:knotes-sync-md
npm run export:knotes-sync-md -- --output-dir "$HOME/Desktop/knotes2-sync-md"
```
