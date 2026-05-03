import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, "..");
const outputDir = path.join(projectRoot, "imports");
const outputPath = path.join(outputDir, "apple-mail-export.json");
const scriptPath = path.join(__dirname, "apple-mail-export.js");

const keywords = (process.env.APPLE_MAIL_KEYWORDS || "M觀點,曼報").trim();
const limit = String(process.env.APPLE_MAIL_LIMIT || "200");

await mkdir(outputDir, { recursive: true });

const result = await runOsaScript([
  "-l",
  "JavaScript",
  scriptPath,
  outputPath,
  keywords,
  limit,
]);

if (result.code !== 0) {
  const help = [
    "Apple Mail export failed.",
    "If this is the first run, macOS may be waiting for Automation permission.",
    "Please allow the terminal or Codex app to control Mail, then run `npm run sync:apple-mail` again.",
    "",
    result.stderr.trim() || result.stdout.trim(),
  ].join("\n");

  throw new Error(help);
}

if (!process.env.EMAIL_EXPORT_PATHS) {
  const envHintPath = path.join(outputDir, "apple-mail.env-hint");
  await writeFile(envHintPath, `EMAIL_EXPORT_PATHS=${outputPath}\n`, "utf8");
}

console.log(result.stdout.trim() || `Exported Apple Mail messages to ${outputPath}`);
console.log(`Use EMAIL_EXPORT_PATHS=${outputPath} or run npm run sync:apple-mail.`);

function runOsaScript(args) {
  return new Promise((resolve) => {
    const child = spawn("osascript", args, {
      cwd: projectRoot,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("close", (code) => {
      resolve({
        code: code ?? 1,
        stdout,
        stderr,
      });
    });
  });
}
