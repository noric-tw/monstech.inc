# Knotes Notion Upsert Progress

Updated: 2026-04-28 Asia/Taipei

## Policy

- Knotes is the source of truth for original excerpts and notes.
- If an exact title already exists in `怪獸知識庫`, update that page with Knotes fields and replace `原始書摘` with the complete Knotes Markdown.
- Preserve existing `主分類`, `比較標籤`, `怪獸契合度`, `閱讀狀態`, and `條列筆記` during the raw Knotes import stage.
- If multiple exact-title pages exist, do not write blindly. Pick the most complete primary page only after inspection, then mark the rest for deletion/merge.
- If no exact title exists, create a new page with `來源系統=Knotes`, `閱讀狀態=待整理`, `AI 摘要狀態=待整理`, and empty classification fields.

## Schema Changes Applied

- Added `Knotes` to `來源系統`.
- Added `Knotes 匯入鍵`.
- Added `Knotes Markdown 路徑`.
- Added `Knotes 書摘數`.
- Added `Knotes 筆記數`.

## Completed Updates

- `10倍成長思維`
- Page: `33b598d88b7c8154ae64d8520d06bcf8`
- Knotes key: `knotes:66542aa7fa1de75e02bb42fe`
- Knotes content: 9 clippings, 4 notes.

- `10倍速時代`
- Page: `33b598d88b7c81a59fccf54060e4f90f`
- Knotes key: `knotes:685cedc02811e79a91596b6d`
- Knotes content: 11 clippings, 4 notes.

- `1小時做完1天工作，亞馬遜怎麼辦到的？`
- Page: `33b598d88b7c81f9bbcde1628592acdd`
- Knotes key: `knotes:61d55dade9c4caa3e82606d3`
- Knotes content: 11 clippings, 11 notes.

- `2025元宇宙趨勢`
- Page: `33b598d88b7c81abb0d5e2a6fa8e59bb`
- Knotes key: `knotes:6344f9841f5da161605c4c90`
- Knotes content: 9 clippings, 8 notes.

- `2030轉職地圖`
- Page: `33b598d88b7c8140a73ae912fb75894e`
- Knotes key: `knotes:64d752fed1de9a0bca852be9`
- Knotes content: 16 clippings, 8 notes.

## Known Tool Limitation

- `notion_query_data_sources` is currently unavailable from the connector, so full-table SQL de-duplication by `Knotes 匯入鍵` cannot be used in this run.
- Current workaround: small-batch exact-title search, update unique exact matches, skip multi-match titles until inspected.
