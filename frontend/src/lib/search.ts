// Same robust search as backend (Bangla/Banglish/English/Arabic) for offline PWA use.
export interface SearchableProduct {
  name?: string; nameEn?: string; nameAr?: string;
  description?: string; descriptionEn?: string; descriptionAr?: string;
  category?: string; slug?: string; size?: string; bestSelling?: boolean;
}
// Robust product search: Bangla / Banglish / English / Arabic,
// partial words, punctuation ignored, synonyms + light fuzzy matching.
// Example: "হলুদের গুড়া," , "holud", "turmeric", "كركم" all find turmeric powder.

const CONCEPTS = {
  mustard: ["mustard", "sorisha", "shorisha", "sorsha", "সরিষা", "সরিষার", "خردل"],
  oil: ["oil", "tel", "তেল", "زيت"],
  turmeric: ["turmeric", "holud", "halud", "haldi", "হলুদ", "হলুদের", "كركم"],
  chilli: ["chilli", "chili", "morich", "mirch", "মরিচ", "মরিচের", "فلفل", "حار"],
  coriander: ["coriander", "dhonia", "dhone", "ধনিয়া", "ধনিয়ার", "كزبره", "كزبرة"],
  cumin: ["cumin", "jira", "jeera", "জিরা", "জিরার", "كمون"],
  panch: ["panch", "pach", "পাঁচ", "পাচ", "بانش"],
  phoron: ["phoron", "foron", "ফোড়ন", "ফোড়ন", "فورون"],
  rice: ["rice", "chal", "চাল", "চালের", "ارز", "أرز"],
  flour: ["flour", "ata", "atta", "আটা", "دقيق"],
  red: ["red", "lal", "লাল", "احمر", "أحمر"],
  sesame: ["sesame", "til", "তিল", "তিলের", "سمسم"],
  blackseed: ["kalojira", "kalojera", "nigella", "কালোজিরা", "কালোজিরার", "حبه", "حبة", "بركه", "بركة"],
  coconut: ["coconut", "narikel", "narkel", "নারিকেল", "নারিকেলের", "جوز", "هند"],
  powder: ["powder", "gura", "guro", "গুড়া", "গুঁড়া", "গুড়া", "مسحوق"],
  combo: ["combo", "কম্বো", "كومبو", "حزمه", "حزمة"],
  spice: ["spice", "spices", "mosla", "masala", "মসলা", "توابل"],
  special: ["special", "স্পেশাল", "خاصه", "خاصة", "خاص"],
  pure: ["pure", "khati", "খাঁটি", "খাটি", "نقي"],
  khales: ["khales", "খালেস", "خالص"],
  gram: ["gram", "grams", "gm", "গ্রাম", "غرام", "g"],
  kg: ["kg", "kilo", "কেজি", "كجم"],
  litre: ["litre", "liter", "litter", "লিটার", "لتر", "l"],
  ml: ["ml", "মিলি", "مل"],
  black: ["black", "kalo", "কালো"],
  seed: ["seed", "seeds", "বীজ"],
  offer: ["offer", "অফার", "عرض"],
};

const STOP = new Set([
  "er", "ar", "ebong", "and", "the", "of", "a", "an", "chai", "lagbe", "kinbo",
  "kinte", "price", "dam", "please", "এর", "আর", "এবং", "চাই", "লাগবে", "কিনতে", "দাম",
  "في", "من", "الى", "إلى",
]);

function normalizeText(value: unknown): string {
  let s = String(value || "").normalize("NFC").toLowerCase();
  // Bengali + Arabic-Indic digits -> ASCII
  s = s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  s = s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  // Latin accents only (do not strip Bengali vowel signs)
  s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
  // Bengali: chandrabindu is often typed/omitted differently (গুঁড়া vs গুড়া)
  s = s.replace(/\u0981/g, "");
  // Arabic normalization
  s = s
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي");
  // Punctuation / symbols -> space (comma, dot in মি.লি. etc.)
  s = s.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ");
  return s.replace(/\s+/g, " ").trim();
}

function stem(token: string): string {
  let t = token;
  // Bengali possessive/plural suffixes: হলুদের->হলুদ, সরিষার->সরিষা, মরিচের->মরিচ
  for (const suf of ["গুলো", "গুলি", "খানা", "দের", "এর", "টা", "টি", "র"]) {
    if (t.length > suf.length + 2 && t.endsWith(suf)) { t = t.slice(0, -suf.length); break; }
  }
  // Banglish possessive: holuder->holud, tiler->til, sorishar->sorisha
  if (/^[a-z]+$/.test(t)) {
    if (t.length > 5 && t.endsWith("er")) t = t.slice(0, -2);
    else if (t.length > 5 && t.endsWith("ar")) t = t.slice(0, -1);
  }
  // English plural
  if (/^[a-z]+s$/.test(t) && t.length > 3) t = t.slice(0, -1);
  return t;
}

function tokensOf(value: unknown): string[] {
  const raw = normalizeText(value).split(" ").filter(Boolean);
  const out = [];
  for (const tok of raw) {
    out.push(stem(tok));
    // split 500g / 1l / 250ml into number + unit too
    const m = tok.match(/^(\d+)([a-z]+)$/);
    if (m) { out.push(m[1], stem(m[2])); }
    const m2 = tok.match(/^([a-z]+)(\d+)$/);
    if (m2) { out.push(stem(m2[1]), m2[2]); }
  }
  return out;
}

// variant (normalized+stemmed) -> concept name
const VARIANT_TO_CONCEPT = new Map<string, string>();
for (const [concept, variants] of Object.entries(CONCEPTS)) {
  VARIANT_TO_CONCEPT.set(concept, concept);
  for (const v of variants) for (const t of tokensOf(v)) VARIANT_TO_CONCEPT.set(t, concept);
}

const conceptCache = new Map<string, string | null>();
function conceptForToken(t: string): string | null {
  if (conceptCache.has(t)) return conceptCache.get(t) ?? null;
  let found: string | null = VARIANT_TO_CONCEPT.get(t) || null;
  if (!found && t.length >= 3) {
    for (const [variant, concept] of VARIANT_TO_CONCEPT) {
      if (variant.startsWith(t) || t.startsWith(variant)) { found = concept; break; }
    }
  }
  if (!found && t.length >= 4) {
    let bestD = 99;
    for (const [variant, concept] of VARIANT_TO_CONCEPT) {
      const d = editDistance(t, variant);
      if (d < bestD) { bestD = d; found = concept; }
    }
    if (!(bestD === 1 || (bestD === 2 && t.length >= 7))) found = null;
  }
  conceptCache.set(t, found);
  return found;
}

function conceptsOf(tokens: string[]): Set<string> {
  const set = new Set<string>();
  for (const t of tokens) {
    const c = VARIANT_TO_CONCEPT.get(t);
    if (c) set.add(c);
  }
  return set;
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}


function productFields(p: SearchableProduct) {
  return [
    { text: [p.name, p.nameEn, p.nameAr].filter(Boolean).join(" "), weight: 3 },
    { text: [p.category, p.slug, p.size].filter(Boolean).join(" "), weight: 2 },
    { text: [p.description, p.descriptionEn, p.descriptionAr].filter(Boolean).join(" "), weight: 1 },
  ];
}

// Score one query token against a product's weighted tokens/concepts. 0 = no match.
function tokenScore(qToken: string, weightedTokens: { token: string; weight: number }[], productConcepts: Set<string>): number {
  const qConcept = conceptForToken(qToken);
  let best = 0;
  for (const { token, weight } of weightedTokens) {
    let s = 0;
    if (token === qToken) s = 10;
    else if (qConcept && VARIANT_TO_CONCEPT.get(token) === qConcept) s = 9;
    else if (qToken.length >= 3 && (token.startsWith(qToken) || qToken.startsWith(token))) s = 6;
    else if (qToken.length >= 4) {
      const d = editDistance(qToken, token);
      if (d === 1) s = 4;
      else if (d === 2 && qToken.length >= 7) s = 3;
    }
    if (s) best = Math.max(best, s * weight);
  }
  if (!best && qConcept && productConcepts.has(qConcept)) best = 9;
  return best;
}

export function searchProducts<T extends SearchableProduct>(products: T[], query: string): T[] {
  let qTokens = tokensOf(query);
  const meaningful = qTokens.filter((t) => !STOP.has(t));
  if (meaningful.length) qTokens = meaningful;
  if (!qTokens.length) return products;

  const scored = products.map((p: T) => {
    const weightedTokens = [];
    for (const f of productFields(p)) {
      for (const token of tokensOf(f.text)) weightedTokens.push({ token, weight: f.weight });
    }
    const productConcepts = conceptsOf(weightedTokens.map((w) => w.token));
    let score = 0, matched = 0;
    for (const qt of qTokens) {
      const s = tokenScore(qt, weightedTokens, productConcepts);
      if (s > 0) { matched++; score += s; }
    }
    return { p, score, matched };
  }).filter((r) => r.matched > 0);

  // Prefer products matching every word; fall back to partial matches
  // (extra/typo word in query should not give zero results).
  const full = scored.filter((r) => r.matched === qTokens.length);
  const pool = full.length ? full : scored;
  pool.sort((a, b) =>
    b.matched - a.matched || b.score - a.score ||
    (b.p.bestSelling ? 1 : 0) - (a.p.bestSelling ? 1 : 0));
  return pool.map((r) => r.p);
}


