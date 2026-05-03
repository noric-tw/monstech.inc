import { mkdir, readFile, writeFile } from "node:fs/promises";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const defaultOutputDir = path.join(projectRoot, "imports", "knotes2-local", "sync-api");

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    outputDir: process.env.KNOTES_SYNC_OUTPUT_DIR || defaultOutputDir,
    baseUrl: process.env.KNOTES_SYNC_BASE_URL || "https://knotesapp.com",
    models: ["Book", "Clipping", "Note"],
    timeoutMs: Number(process.env.KNOTES_SYNC_TIMEOUT_MS || 15000),
    maxPages: Number(process.env.KNOTES_SYNC_MAX_PAGES || 1000),
  };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--output-dir") {
      options.outputDir = args[index + 1];
      index += 1;
    } else if (args[index] === "--base-url") {
      options.baseUrl = args[index + 1].replace(/\/$/, "");
      index += 1;
    } else if (args[index] === "--models") {
      options.models = args[index + 1].split(",").map((model) => model.trim()).filter(Boolean);
      index += 1;
    } else if (args[index] === "--timeout-ms") {
      options.timeoutMs = Number(args[index + 1]);
      index += 1;
    } else if (args[index] === "--max-pages") {
      options.maxPages = Number(args[index + 1]);
      index += 1;
    }
  }
  return options;
}

async function readLocalKnotesUser() {
  const files = [
    path.join(process.env.HOME ?? "", "Library", "Application Support", "Knotes2", "Local Storage", "leveldb", "000004.log"),
    path.join(process.env.HOME ?? "", "Library", "Application Support", "Knotes2", "Local Storage", "leveldb", "000005.ldb"),
  ];
  let user = null;
  for (const file of files) {
    let text = "";
    try {
      text = await readFile(file, "utf8");
    } catch {
      continue;
    }
    for (const match of text.matchAll(/\{"app":\{\},"user":\{[^\0]+?\}\}/g)) {
      try {
        const parsed = JSON.parse(match[0]);
        if (parsed.user?.id && parsed.user?.token) user = parsed.user;
      } catch {
        // Ignore stale fragmented Local Storage values.
      }
    }
  }
  return user;
}

function postJson(url, token, payload, timeoutMs) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const request = https.request(
      url,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "content-length": Buffer.byteLength(body),
          authorization: `Bearer ${token}`,
        },
        timeout: timeoutMs,
      },
      (response) => {
        let responseBody = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          responseBody += chunk;
        });
        response.on("end", () => {
          resolve({ status: response.statusCode, body: responseBody });
        });
      },
    );
    request.on("error", reject);
    request.on("timeout", () => request.destroy(new Error("timeout")));
    request.write(body);
    request.end();
  });
}

async function fetchModel({ baseUrl, outputDir, user, model, timeoutMs, maxPages }) {
  const chunks = [];
  let updateSequence = 0;
  let page = 0;
  while (true) {
    page += 1;
    if (page > maxPages) {
      throw new Error(`${model} sync exceeded max pages (${maxPages}); last updateSequence=${updateSequence}`);
    }
    console.error(`[${model}] requesting page ${page}, updateSequence=${updateSequence}`);
    const response = await postJson(`${baseUrl}/api/v1/sync/chunk`, user.token, {
      user: user.id,
      updateSequence,
      model,
    }, timeoutMs);
    console.error(`[${model}] HTTP ${response.status}, ${response.body.length} bytes`);
    if (response.status !== 200) {
      throw new Error(`${model} sync returned HTTP ${response.status}: ${response.body.slice(0, 200)}`);
    }
    const payload = JSON.parse(response.body);
    chunks.push(payload);
    const data = payload.data?.[model] ?? [];
    const total = Number(payload.total ?? data.length ?? 0);
    const next = Number(payload.end ?? updateSequence);
    console.error(`[${model}] received ${data.length} items, total=${total}, next=${next}`);
    if (!total || next <= updateSequence) break;
    updateSequence = next;
  }
  await writeFile(path.join(outputDir, `${model}.json`), `${JSON.stringify(chunks, null, 2)}\n`, "utf8");
  return chunks.reduce((sum, chunk) => sum + ((chunk.data?.[model] ?? []).length), 0);
}

async function main() {
  const options = parseArgs();
  console.error(`Reading Knotes local login token...`);
  const user = await readLocalKnotesUser();
  if (!user) throw new Error("No Knotes local login token found in Local Storage.");
  console.error(`Using Knotes user ${user.id}; baseUrl=${options.baseUrl}; outputDir=${options.outputDir}`);
  await mkdir(options.outputDir, { recursive: true });
  const counts = {};
  for (const model of options.models) {
    counts[model] = await fetchModel({ ...options, user, model });
  }
  await writeFile(
    path.join(options.outputDir, "SUMMARY.json"),
    `${JSON.stringify({ generatedAt: new Date().toISOString(), user: user.id, counts }, null, 2)}\n`,
    "utf8",
  );
  console.log(JSON.stringify({ outputDir: options.outputDir, counts }, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
