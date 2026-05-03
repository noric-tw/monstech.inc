ObjC.import("Foundation");

function run(argv) {
  const fs = $.NSFileManager.defaultManager;
  const [outputPath, keywordsArg, limitArg] = argv;
  const keywords = String(keywordsArg || "M觀點,曼報")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const limit = Math.max(1, Number(limitArg || 200));
  const mail = Application("/System/Applications/Mail.app");
  mail.includeStandardAdditions = true;

  try {
    mail.launch();
  } catch (error) {
    // Mail may already be running or require user approval; continue and let the next call surface issues.
  }

  let messages = [];

  try {
    const accounts = mail.accounts();
    for (let i = 0; i < accounts.length; i += 1) {
      messages = messages.concat(collectMessages(accounts[i], keywords, limit));
      if (messages.length >= limit) break;
    }
  } catch (error) {
    throw new Error(`Unable to read Mail accounts. macOS may be waiting for Automation permission: ${error}`);
  }

  messages.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const deduped = dedupeMessages(messages).slice(0, limit);

  ensureDirectory(fs, outputPath);
  const payload = JSON.stringify({
    generatedAt: new Date().toISOString(),
    source: "apple-mail-automation",
    keywords,
    messages: deduped,
  }, null, 2) + "\n";

  $(payload).writeToFileAtomicallyEncodingError($(outputPath), true, $.NSUTF8StringEncoding, null);
  return `Exported ${deduped.length} Apple Mail messages to ${outputPath}`;
}

function collectMessages(container, keywords, limit) {
  const results = [];

  try {
    const directMessages = safeCall(container, "messages");
    if (directMessages && directMessages.length) {
      for (let index = 0; index < directMessages.length && results.length < limit; index += 1) {
        const message = directMessages[index];
        const normalized = normalizeMessage(message, keywords);
        if (normalized) results.push(normalized);
      }
    }
  } catch (error) {
    // Skip mailboxes that fail; the export should keep going for the rest.
  }

  try {
    const mailboxes = safeCall(container, "mailboxes");
    if (mailboxes && mailboxes.length) {
      for (let index = 0; index < mailboxes.length && results.length < limit; index += 1) {
        results.push.apply(results, collectMessages(mailboxes[index], keywords, limit - results.length));
      }
    }
  } catch (error) {
    // Some containers do not expose nested mailboxes.
  }

  return results;
}

function normalizeMessage(message, keywords) {
  const subject = safeValue(message, "subject");
  const sender = safeValue(message, "sender");
  const plainContent = firstNonEmpty([
    safeValue(message, "content"),
    safeValue(message, "source"),
  ]);
  const dateSent = safeDate(message);
  const haystack = [subject, sender, plainContent].join(" ").toLowerCase();

  if (!subject || !sender || !dateSent) return null;
  if (!keywords.some((keyword) => haystack.includes(keyword.toLowerCase()))) return null;

  return {
    subject,
    from: sender,
    date: dateSent,
    text: summarize(plainContent),
    url: extractFirstUrl(plainContent),
    mailbox: firstNonEmpty([
      safeValue(safeCall(message, "mailbox"), "name"),
      "",
    ]),
  };
}

function safeDate(message) {
  const raw = safeCall(message, "dateSent");
  if (!raw) return null;

  try {
    return new Date(raw.toString()).toISOString();
  } catch (error) {
    return null;
  }
}

function safeValue(target, property) {
  try {
    const value = typeof target[property] === "function" ? target[property]() : target[property];
    if (value === undefined || value === null) return "";
    return String(value);
  } catch (error) {
    return "";
  }
}

function safeCall(target, method) {
  try {
    if (!target || typeof target[method] !== "function") return null;
    return target[method]();
  } catch (error) {
    return null;
  }
}

function firstNonEmpty(values) {
  for (let index = 0; index < values.length; index += 1) {
    const value = String(values[index] || "").trim();
    if (value) return value;
  }

  return "";
}

function summarize(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/https?:\/\/\S+/g, "")
    .trim()
    .slice(0, 220);
}

function extractFirstUrl(value) {
  const match = String(value || "").match(/https?:\/\/[^\s<>"')]+/i);
  return match ? match[0] : "";
}

function dedupeMessages(messages) {
  const seen = {};
  const deduped = [];

  for (let index = 0; index < messages.length; index += 1) {
    const item = messages[index];
    const key = [item.subject, item.from, item.date].join("::");
    if (seen[key]) continue;
    seen[key] = true;
    deduped.push(item);
  }

  return deduped;
}

function ensureDirectory(fs, outputPath) {
  const directory = $(outputPath).stringByDeletingLastPathComponent;
  if (!fs.fileExistsAtPath(directory)) {
    fs.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(directory, true, null, null);
  }
}
