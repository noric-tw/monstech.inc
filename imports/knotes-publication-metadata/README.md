# Knotes Publication Metadata

This folder is intentionally metadata-only. It lowers token usage by querying public bibliographic sources with title and author, caching query results, then only sending ambiguous candidate JSON to AI review.

- `metadata.json`: high-confidence accepted metadata, keyed by Knotes book id.
- `candidates.json`: all local candidates and scores from the latest run.
- `ai-review.jsonl`: compact low-confidence cases from the latest run for later AI/manual review.
- `query-cache.json`: reusable query cache to avoid repeated network calls.
- `attempted.json`: attempted book ids, so normal runs skip books already tried.

Useful flags:

- `--offset 200 --limit 200`: start from the 201st book in the vault order.
- `--retry-attempted`: intentionally revisit books already attempted.
