import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const defaultOutputDir = path.join(process.cwd(), "imports", "new-book-inbox");

const bookProfiles = new Map([
  [
    "經濟戰爭時代",
    {
      author: "Edward Fishman",
      category: "科技商管",
      compareTags: ["地緣政治", "供應鏈", "半導體", "中國"],
      issueIndex: [
        "經濟安全新秩序：美元、晶片、供應鏈與出口管制如何變成國家競爭工具。",
        "鎖喉點策略：金融網路、技術標準與關鍵供應鏈如何形成非軍事戰場。",
        "企業風險管理：制裁、投資禁令與地緣政治衝突如何影響產業布局。",
        "台灣與半導體：台積電與晶片政策如何牽動全球科技業與國家安全。",
      ],
    },
  ],
  [
    "金錢陷阱",
    {
      author: "Alok Sama",
      category: "科技商管",
      compareTags: ["投資與資本", "AI", "半導體", "企業戰略"],
      issueIndex: [
        "軟銀與願景基金：巨型資本如何推動、放大或扭曲科技創新。",
        "AI 資本循環：OpenAI、星門計畫、安謀與輝達如何連成新一輪投資敘事。",
        "風險與泡沫：WeWork、FTX 等案例可用來比較估值、治理與創辦人風險。",
        "半導體與算力：AI 投資從軟體走向晶片、資料中心與能源基礎設施。",
      ],
    },
  ],
  [
    "蘋果到特斯拉",
    {
      title: "從蘋果到特斯拉，我學會駕馭人生",
      author: "박규하",
      category: "職涯成長",
      compareTags: ["職涯", "產品策略", "企業戰略", "供應鏈"],
      issueIndex: [
        "工程師職涯轉型：從研發、商品企劃到全球商務的能力遷移。",
        "電動車產業視角：電池、演算法、供應鏈與客戶協作如何形成產品價值。",
        "產品與商務翻譯：技術能力如何轉化成市場需求、企劃語言與決策影響力。",
        "職涯選擇方法：面對不確定路徑時，如何用行動推進角色與能力。",
      ],
    },
  ],
  [
    "體驗設計",
    {
      title: "「體驗設計」創意思考術",
      author: "玉樹真一郎",
      category: "科技商管",
      compareTags: ["產品策略", "人性", "商業模式", "制度設計"],
      issueIndex: [
        "體驗設計方法：從任天堂 Wii 與遊戲案例拆解如何觸動使用者。",
        "產品策略：高功能、高性能之外，如何設計讓人忍不住使用與分享的體驗。",
        "人性與行為：把規則、回饋、目標與沉浸感轉化為產品吸引力。",
        "企劃工作流：把遊戲設計思維延伸到商業、教育與服務設計。",
      ],
    },
  ],
  [
    "科技共和國",
    {
      author: "Alexander C. Karp, Nicholas W. Zamiska",
      category: "科技商管",
      compareTags: ["AI", "地緣政治", "制度設計", "企業戰略"],
      issueIndex: [
        "科技與國家能力：Palantir 如何把軟體、AI 與治理現場結合。",
        "矽谷價值轉向：從消費產品與流量經濟，轉向國防、情報與公共問題。",
        "制度設計：工程師如何參與政府、國家安全與集體目標的重建。",
        "AI 時代的企業責任：科技公司應如何處理市場、民主與國家利益的張力。",
      ],
    },
  ],
  [
    "極客之道",
    {
      author: "Andrew McAfee",
      category: "科技商管",
      compareTags: ["數位轉型", "企業戰略", "產品策略", "制度設計"],
      issueIndex: [
        "極客文化：速度、實驗、證據與開放辯論如何成為現代企業優勢。",
        "數位轉型：企業如何在快速變動的技術環境中維持創新節奏。",
        "組織設計：文化不是口號，而是決策流程、回饋迴路與權力配置。",
        "案例比較：Amazon、Netflix、Google、SpaceX 等案例可用於跨書比較。",
      ],
    },
  ],
  [
    "十個小國智慧",
    {
      author: "Armen Sarkissian",
      category: "人文思辨",
      compareTags: ["地緣政治", "制度設計", "科技史", "企業戰略"],
      issueIndex: [
        "小國生存策略：小規模如何轉化為靈活、適應與制度創新的優勢。",
        "地緣政治：蘇聯解體、亞美尼亞與多極秩序如何重塑小國處境。",
        "智慧國家：科技、外交、教育與國際制度如何補足硬實力不足。",
        "台灣可借鏡：小國案例可用來比較台灣的產業安全與國家定位。",
      ],
    },
  ],
  [
    "決戰半導體",
    {
      author: "菊地正典",
      category: "科技商管",
      compareTags: ["半導體", "供應鏈", "中國", "地緣政治"],
      issueIndex: [
        "半導體供需：車用、家電、資料中心與成熟製程短缺如何牽動產業。",
        "美中科技戰：華為、中芯國際與出口管制如何改變晶片供應鏈。",
        "日本半導體史：日本從高市占衰退的過程，可作為台灣產業警訊。",
        "產業基礎設施：EDA、OSAT、晶圓代工與成熟製程是理解晶片戰的關鍵。",
      ],
    },
  ],
  [
    "挑戰蘋果規則",
    {
      author: "未知作者",
      category: "科技商管",
      compareTags: ["平台權力", "商業模式", "制度設計", "產品策略"],
      issueIndex: [
        "平台抽成與通路控制：App Store、Google Play 如何用規則、支付與審核塑造開發者經濟。",
        "封閉生態系的產品策略：安全、體驗與壟斷之間的邊界如何被企業敘事重新包裝。",
        "反壟斷與制度設計：Epic、Spotify、Facebook 等案例可用來比較平台治理與監管策略。",
        "商業模式飛輪：硬體、服務、搜尋分潤、內購與訂閱如何互相強化。",
      ],
    },
  ],
  [
    "蘋果在中國",
    {
      author: "Patrick McGee",
      category: "科技商管",
      compareTags: ["供應鏈", "中國", "地緣政治", "企業戰略"],
      issueIndex: [
        "中國供應鏈依賴：蘋果、富士康與地方政府如何共同塑造超大規模製造能力。",
        "技術轉移與國家能力：外商工程能力、台商管理與中國政策如何累積紅色供應鏈。",
        "地緣政治風險：美中衝突、華為、資料在地化與去風險化如何改變企業策略。",
        "平台與硬體權力：蘋果的設計、採購、成本控制與供應商治理如何形成不可替代性。",
      ],
    },
  ],
  [
    "科技造浪者",
    {
      author: "Honghong Tinn",
      category: "科技商管",
      compareTags: ["台灣", "半導體", "科技史", "供應鏈"],
      issueIndex: [
        "台灣科技史：從冷戰、交大、聯合國技術支援到本土電腦與半導體產業的形成。",
        "後進者創新：模仿、改造、相容與在地製造如何變成工程能力與企業競爭力。",
        "半導體與供應鏈：台積電、聯電、宏碁、廣達等案例可串接全球科技產業位置。",
        "地緣政治與產業政策：美台關係、國防需求與中國威脅如何影響科技能力建構。",
      ],
    },
  ],
  [
    "台灣AI大未來",
    {
      author: "簡立峰（Chien Lee-feng）, 蕭玉品",
      category: "科技商管",
      compareTags: ["AI", "台灣", "數位轉型", "商業模式"],
      issueIndex: [
        "AI 產業落地：電商、醫療、自駕、AI 代理與企業流程自動化如何進入商業場景。",
        "台灣定位：硬體、代工、半導體與軟體能力落差如何影響 AI 時代競爭力。",
        "AI 商業模式：從模型能力轉向應用、平台、代理協定與生態系競爭。",
        "人機協作：AI 摘要、判斷、驗證與創新能力的邊界，適合放入公司知識管理工作流。",
      ],
    },
  ],
  [
    "百年並不孤寂",
    {
      title: "百年，並不孤寂",
      author: "黃欽勇",
      category: "科技商管",
      compareTags: ["台灣", "半導體", "AI", "地緣政治"],
      issueIndex: [
        "台灣電子業百年脈絡：從代工、PC、EMS 到晶圓製造與 AI 伺服器供應鏈。",
        "半導體與國家戰略：台積電、先進製程、設備與晶片政策如何牽動全球權力。",
        "AI 時代的產業定位：主權 AI、邊緣運算、智慧製造與資料中心如何重塑台灣機會。",
        "地緣政治與供應鏈風險：美中競逐、紅色供應鏈、台韓比較與全球製造重組。",
      ],
    },
  ],
  [
    "醉漢漫步效應",
    {
      author: "雷納．曼羅迪諾（Leonard Mlodinow）",
      publisher: "樂金文化",
      published: "2026-03",
      category: "人文思辨",
      compareTags: ["人性", "投資與資本", "商業模式", "制度設計"],
      issueIndex: [
        "隨機性與因果誤判：成功、失敗、投資績效與職場評價常被錯誤歸因。",
        "機率思維：均值回歸、小數法則、賭徒謬誤與貝氏定理如何修正直覺。",
        "決策與風險：在資訊不完整時，用樣本、基準率與條件機率避免過度解讀。",
        "人性偏誤：大腦如何自動尋找故事、規律與可得證據，進而扭曲判斷。",
      ],
    },
  ],
  [
    "加密貨幣的真相",
    {
      author: "曲建仲（曲博）",
      publisher: "先覺",
      published: "2022-11",
      category: "科技商管",
      compareTags: ["區塊鏈", "投資與資本", "制度設計", "商業模式"],
      issueIndex: [
        "區塊鏈爭議：加密貨幣到底是金融創新、監管套利，還是敘事包裝。",
        "穩定幣與跨境支付：效率、合規、清算成本與開放式金融的差異。",
        "監管與風險：詐騙、洗錢、駭客與金融監管如何重新定義數位資產。",
        "Web3 商業模式：交易所、礦工、穩定幣與上市公司之間的利益鏈條。",
      ],
    },
  ],
  [
    "在蘋果",
    {
      title: "在蘋果，我們以簡單為主",
      author: "박지수",
      publisher: "方舟文化",
      published: "2025-03",
      category: "職涯成長",
      compareTags: ["職涯", "產品策略", "企業戰略", "人性"],
      issueIndex: [
        "蘋果工作法：用簡單原則處理高壓、高協作與高複雜度決策。",
        "職能式組織：設計、工程、製造、行銷如何圍繞公司整體利益運作。",
        "產品與可靠度：從設計到量產，如何用跨部門磨合打造使用者體驗。",
        "矽谷職涯：在頂尖企業中建立競爭力、承壓能力與專家型工作方式。",
      ],
    },
  ],
  [
    "奇點已近",
    {
      author: "Ray Kurzweil",
      publisher: "經濟新潮社",
      published: "2025-06",
      category: "科技商管",
      compareTags: ["AI", "科技史", "數位轉型", "人性"],
      issueIndex: [
        "科技奇點：AI、腦機介面與奈米科技如何推動人機融合。",
        "指數式成長：資訊處理、運算能力與生物科技如何改變文明演化。",
        "AI 能力邊界：圖靈測試、深度學習、黑箱模型與可解釋性的挑戰。",
        "社會風險：勞動、倫理、政治與生存風險如何伴隨超人 AI 出現。",
      ],
    },
  ],
  [
    "科技泡沫",
    {
      author: "Emmanuel Maggiori",
      publisher: "商周出版",
      published: "2025-02",
      category: "科技商管",
      compareTags: ["投資與資本", "商業模式", "AI", "企業戰略"],
      issueIndex: [
        "科技泡沫循環：低利資金、創投敘事與新創估值如何製造狂熱。",
        "無效創新：Juicero、Quibi、WeWork 等案例如何暴露假問題與假需求。",
        "投資判斷：盡職調查退化、人才迷信與資金氾濫如何放大風險。",
        "AI 投資熱潮：從裁員、生產力到估值，判斷下一波泡沫與真價值。",
      ],
    },
  ],
  [
    "造光者",
    {
      author: "Marc Hijink",
      publisher: "天下雜誌",
      published: "2025-09",
      category: "科技商管",
      compareTags: ["半導體", "供應鏈", "地緣政治", "科技史"],
      issueIndex: [
        "ASML 崛起：微影設備如何成為全球半導體供應鏈的關鍵瓶頸。",
        "EUV 與摩爾定律：極紫外光技術如何推動先進製程與晶片密度。",
        "供應商生態系：ASML 如何靠專注、協作與複雜系統建立護城河。",
        "科技地緣政治：美中科技戰、歐洲自主與台灣矽盾如何交織。",
      ],
    },
  ],
  [
    "AI的無煙硝戰場",
    {
      title: "AI的無硝煙戰場",
      author: "Paul Scharre",
      publisher: "好優文化",
      published: "2024-06",
      category: "科技商管",
      compareTags: ["AI", "地緣政治", "中國", "美國"],
      issueIndex: [
        "AI 四大戰場：資料、運算、人才與制度如何決定國家競爭力。",
        "軍事 AI：無人機、自主武器、情報監控與戰場決策如何改變戰爭。",
        "美中競爭：AI 生態系、晶片供應鏈與軍民融合如何牽動全球秩序。",
        "治理與風險：深偽、核生化風險與全球 AI 管制機制的必要性。",
      ],
    },
  ],
]);

const noteRules = [
  {
    pattern: /(?:^|[^A-Za-z])AI(?:[^A-Za-z]|$)|人工智慧|ChatGPT|DeepSeek|大型語言模型|語言模型|AI\s*代理|代理協定|MCP|Transformer|Gemini|Grok|Siri|演算法/u,
    note: "AI與數位轉型：此段可用來判斷模型能力、應用落地、AI代理或企業流程重組。",
  },
  {
    pattern: /App Store|Google Play|平台|生態系|抽成|內購|訂閱|開發者|上架|審核|支付|搜尋|Spotlight/u,
    note: "平台權力：此段涉及通路、規則、抽成、搜尋入口或開發者依附關係。",
  },
  {
    pattern: /反壟斷|壟斷|監管|法院|訴訟|判決|國會|法案|歐盟|數位市場法|DMA|遊說|合約/u,
    note: "制度設計：此段可用來比較監管、訴訟、政策工具與企業規則的邊界。",
  },
  {
    pattern: /商業模式|分潤|營收|利潤|訂單|獲利|成本|定價|市場|市占|現金|投資|收購/u,
    note: "商業模式：此段適合拆解收入結構、成本控制、定價權或資本配置。",
  },
  {
    pattern: /產品|體驗|設計|API|硬體|軟體|功能|使用者|iPhone|Android|Mac|應用程式/u,
    note: "產品策略：此段涉及使用者體驗、產品架構、軟硬整合或競品路線。",
  },
  {
    pattern: /供應鏈|製造|代工|富士康|鴻海|廣達|英業達|立訊|工廠|組裝|庫存|採購|供應商|產線/u,
    note: "供應鏈：此段可用來分析製造能力、供應商治理、產能配置與依賴風險。",
  },
  {
    pattern: /中國|北京|華為|小米|騰訊|百度|共產黨|中南海|紅色供應鏈|上海|深圳/u,
    note: "中國與地緣政治：此段涉及中國市場、政策、產業能力或政治風險。",
  },
  {
    pattern: /台灣|台積電|聯電|宏碁|華碩|交大|交通大學|新竹|施振榮|張忠謀|林百里|溫世仁/u,
    note: "台灣科技定位：此段可串接台灣工程人才、產業聚落、半導體或代工能力。",
  },
  {
    pattern: /半導體|晶片|晶圓|積體電路|電晶體|Intel|RCA|IBM|輝達|NVIDIA/u,
    note: "半導體與科技史：此段可用來追蹤晶片、電腦產業與技術轉移脈絡。",
  },
  {
    pattern: /美國|川普|華府|冷戰|軍方|國防|聯合國|日本|印度|歐洲|全球/u,
    note: "地緣政治：此段涉及國家力量、國際分工、戰略競爭或外交約束。",
  },
  {
    pattern: /隱私|個人資料|用戶資料|資料中心|iCloud|加密|資安|防詐|數據/u,
    note: "資料治理：此段可用來分析隱私、安全、資料主權與平台責任。",
  },
  {
    pattern: /人才|工程師|創業|組織|文化|管理|訓練|學習|協作|團隊|主管/u,
    note: "組織能力：此段可用來比較人才養成、管理方法、工程文化與學習曲線。",
  },
];

function parseArgs() {
  const args = process.argv.slice(2);
  const options = { outputDir: defaultOutputDir, files: [] };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--output-dir") {
      options.outputDir = path.resolve(args[index + 1]);
      index += 1;
    } else {
      options.files.push(path.resolve(args[index]));
    }
  }
  return options;
}

function clean(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function mainTitle(value) {
  return clean(value).replace(/\s*[：:]\s*.+$/u, "").trim();
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function fileSafe(value) {
  return clean(value)
    .replace(/[\\/:*?"<>|#^[\]]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/-+/g, "-")
    .slice(0, 120)
    .trim() || "未命名";
}

function joinWrappedLines(paragraph) {
  const lines = paragraph
    .split(/\n+/u)
    .map((line) => line.trim())
    .filter(Boolean);
  let output = "";
  for (const line of lines) {
    if (!output) {
      output = line;
      continue;
    }
    const needsSpace = /[A-Za-z0-9)]$/u.test(output) && /^[A-Za-z0-9(]/u.test(line);
    output += `${needsSpace ? " " : ""}${line}`;
  }
  return output;
}

function textFromDocx(filePath) {
  return execFileSync("textutil", ["-convert", "txt", "-stdout", filePath], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024 * 50,
  }).replace(/\r/g, "");
}

function splitParagraphs(text, title, sourceTitle = title) {
  const titleLine = new RegExp(`^\\s*(?:${escapeRegExp(clean(title))}|${escapeRegExp(clean(sourceTitle))})\\s*\\n+`, "u");
  const firstBlocks = text
    .replace(/^\s*[-–—]\s*$/gmu, "\n\n")
    .split(/\n{2,}/u)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  if ([title, sourceTitle].map(clean).includes(clean(firstBlocks[0]))) firstBlocks.shift();
  if (firstBlocks[0] && titleLine.test(firstBlocks[0])) firstBlocks[0] = firstBlocks[0].replace(titleLine, "").trim();

  return firstBlocks
    .map(joinWrappedLines)
    .map((paragraph) => paragraph.replace(/^\s*[-–—]\s*$/u, "").trim())
    .filter((paragraph) => paragraph.length >= 8);
}

function notesFor(paragraph) {
  const notes = [];
  for (const rule of noteRules) {
    if (rule.pattern.test(paragraph)) notes.push(rule.note);
    if (notes.length >= 4) break;
  }
  return notes.length ? notes : ["保留原文：此段作為後續摘要、跨書比較或引用素材。"];
}

function yamlList(values) {
  return values.map((value) => `  - ${value}`).join("\n");
}

function buildMarkdown({ title, profile, sourcePath, paragraphs }) {
  const issueIndex = profile.issueIndex.map((item) => `- ${item}`).join("\n");
  const entries = paragraphs
    .map((paragraph, index) => {
      const quote = paragraph
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n");
      const notes = notesFor(paragraph).map((note) => `- ${note}`).join("\n");
      return [`### ${index + 1}. 書摘`, "", quote, "", "#### 筆記", "", notes].join("\n");
    })
    .join("\n\n");

  return [
    "---",
    `title: ${title}`,
    `author: ${profile.author}`,
    `publisher: ${profile.publisher ?? ""}`,
    `published: ${profile.published ?? ""}`,
    `category: ${profile.category}`,
    "compare_tags:",
    yamlList(profile.compareTags),
    "---",
    "",
    `# ${title}`,
    "",
    `- 作者：${profile.author}`,
    "- 整理方式：全文段落保留為原文書摘；筆記只做議題索引與怪獸科技公司關注點標註，不改寫原文。",
    `- 來源檔案：${sourcePath}`,
    `- 原始段落數：${paragraphs.length}`,
    "",
    "## 書摘與筆記",
    "",
    "### 怪獸科技公司關心的議題索引",
    "",
    issueIndex,
    "",
    entries,
    "",
  ].join("\n");
}

async function main() {
  const options = parseArgs();
  if (!options.files.length) {
    throw new Error("Please provide one or more .docx file paths.");
  }

  await mkdir(options.outputDir, { recursive: true });
  const prepared = [];
  for (const filePath of options.files) {
    const sourceTitle = path.basename(filePath, path.extname(filePath));
    const profile = bookProfiles.get(sourceTitle);
    if (!profile) throw new Error(`Missing book profile for ${sourceTitle}`);
    const title = mainTitle(profile.title ?? sourceTitle);

    const paragraphs = splitParagraphs(textFromDocx(filePath), title, sourceTitle);
    if (!paragraphs.length) throw new Error(`No usable paragraphs extracted from ${filePath}`);

    const outputPath = path.join(options.outputDir, `${fileSafe(title)}.md`);
    await writeFile(outputPath, buildMarkdown({ title, profile, sourcePath: filePath, paragraphs }), "utf8");
    prepared.push({ title, author: profile.author, paragraphs: paragraphs.length, outputPath });
  }

  console.log(JSON.stringify({ outputDir: options.outputDir, prepared }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
