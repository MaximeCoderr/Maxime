import { MODE_IDS, type ModeId } from "@/lib/constants";

export interface ModeDetection {
  mode: ModeId;
  confidence: "high" | "medium" | "low";
  scores: Record<ModeId, number>;
}

const KEYWORDS: Record<ModeId, { english: string[]; hindi: string[] }> = {
  general: { english: [], hindi: [] },
  code: {
    english: [
      "code",
      "coding",
      "debug",
      "error",
      "bug",
      "react",
      "javascript",
      "typescript",
      "python",
      "java",
      "css",
      "html",
      "sql",
      "api",
      "database",
      "function",
      "component",
      "git",
      "deploy",
      "server",
      "algorithm",
      "regex",
      "npm",
      "docker",
    ],
    hindi: ["कोड", "प्रोग्राम", "बग", "एरर", "डिबग", "जावास्क्रिप्ट", "पायथन", "वेबसाइट"],
  },
  build: {
    english: [
      "deploy",
      "deployment",
      "build",
      "docker",
      "ci/cd",
      "architecture",
      "server",
      "database",
      "schema",
      "hosting",
      "vercel",
      "github",
      "pipeline",
      "infrastructure",
      "scaling",
      "monitoring",
      "api",
      "backend",
      "frontend",
      "environment",
    ],
    hindi: ["डिप्लॉय", "बिल्ड", "सर्वर", "डेटाबेस", "आर्किटेक्चर", "होस्टिंग", "एपीआई"],
  },
  cook: {
    english: [
      "recipe",
      "cook",
      "cooking",
      "ingredient",
      "dinner",
      "breakfast",
      "lunch",
      "meal",
      "food",
      "onion",
      "rice",
      "chicken",
      "paneer",
      "egg",
      "spinach",
      "oven",
      "bake",
      "curry",
      "snack",
      "kitchen",
      "vegetarian",
      "vegan",
      "protein",
    ],
    hindi: ["रेसिपी", "खाना", "पकाना", "सामग्री", "नाश्ता", "दोपहर", "रात", "सब्ज़ी", "आटा", "चावल", "अंडा", "पनीर"],
  },
  earn: {
    english: [
      "money",
      "income",
      "salary",
      "freelance",
      "freelancing",
      "client",
      "customer",
      "budget",
      "price",
      "pricing",
      "invest",
      "investment",
      "job",
      "business",
      "earn",
      "earning",
      "side hustle",
      "tax",
      "savings",
      "invoice",
      "payment",
      "career",
      "interview",
    ],
    hindi: ["पैसा", "पैसे", "कमाई", "आय", "वेतन", "नौकरी", "बजट", "निवेश", "व्यवसाय", "ग्राहक", "कीमत", "बचत"],
  },
  life: {
    english: [
      "routine",
      "plan",
      "planning",
      "trip",
      "travel",
      "pack",
      "packing",
      "habit",
      "schedule",
      "clean",
      "cleaning",
      "shopping",
      "home",
      "study",
      "school",
      "morning",
      "evening",
      "weekly",
      "checklist",
      "organize",
      "family",
      "commute",
      "week",
    ],
    hindi: ["योजना", "रूटीन", "यात्रा", "सफर", "पैकिंग", "आदत", "सफाई", "खरीदारी", "घर", "पढ़ाई", "सुबह", "शाम", "सप्ताह", "परिवार"],
  },
  move: {
    english: [
      "workout",
      "exercise",
      "stretch",
      "stretching",
      "yoga",
      "breathing",
      "breathe",
      "relax",
      "relaxation",
      "meditation",
      "sleep",
      "gym",
      "squat",
      "pushup",
      "push-up",
      "run",
      "walk",
      "pain",
      "posture",
      "mobility",
      "warm up",
      "cool down",
      "stress",
    ],
    hindi: ["व्यायाम", "योग", "स्ट्रेच", "सांस", "श्वास", "आराम", "नींद", "दर्द", "चलना", "दौड़ना", "जिम", "मेडिटेशन"],
  },
};

function countEnglishMatches(text: string, words: string[]) {
  let count = 0;
  for (const word of words) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`\\b${escaped}\\b`, "i");
    if (pattern.test(text)) count += 1;
  }
  return count;
}

function countHindiMatches(text: string, words: string[]) {
  return words.reduce((count, word) => (text.includes(word) ? count + 1 : count), 0);
}

export function detectMode(message: string): ModeDetection {
  const lower = message.toLowerCase();
  const scores = Object.fromEntries(MODE_IDS.map((id) => [id, 0])) as Record<ModeId, number>;

  for (const id of MODE_IDS) {
    if (id === "general") continue;
    const english = countEnglishMatches(lower, KEYWORDS[id].english);
    const hindi = countHindiMatches(message, KEYWORDS[id].hindi);
    scores[id] = english + hindi;
  }

  const ranked = [...MODE_IDS].sort((a, b) => scores[b] - scores[a]);
  const top = ranked[0];
  const topScore = scores[top];
  const secondScore = scores[ranked[1]];

  if (topScore === 0) {
    return { mode: "general", confidence: "low", scores };
  }

  const confidence: ModeDetection["confidence"] =
    topScore >= 2 && topScore >= secondScore + 2
      ? "high"
      : topScore > secondScore
        ? "medium"
        : "low";

  return { mode: top, confidence, scores };
}

const COMPLEXITY_PATTERNS = [
  /\bstep[- ]by[- ]step\b/i,
  /\bplan\b/i,
  /\bstrategy\b/i,
  /\bdebug\b/i,
  /\barchitecture\b/i,
  /\bcompare\b/i,
  /\btrade[- ]?offs?\b/i,
  /\bexplain why\b/i,
  /\bin detail\b/i,
  /\bdeep dive\b/i,
  /\bmulti[- ]step\b/i,
  /\bbusiness plan\b/i,
  /\bmeal plan\b/i,
  /\bworkout plan\b/i,
  /\bfrom scratch\b/i,
  /\boptimi[sz]e\b/i,
  /\brisk/i,
  /\btimeline\b/i,
];

export function suggestDeepAnswer(message: string) {
  const trimmed = message.trim();
  if (trimmed.length > 280) return true;
  return COMPLEXITY_PATTERNS.some((pattern) => pattern.test(trimmed));
}
