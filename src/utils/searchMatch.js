// Smart Search Matcher supporting Sri Lankan Singlish, spaced words, and common phonetic typos

const SYNONYMS = {
  'tooth brash': ['toothbrush', 'tooth brush'],
  'toothbrash': ['toothbrush'],
  'brash': ['toothbrush', 'brush'],
  'dath burusu': ['toothbrush'],
  'dath': ['toothpaste', 'toothbrush'],
  'saman': ['mackerel', 'tuna', 'canned fish', 'tin fish'],
  'salmon': ['mackerel', 'tuna', 'canned fish', 'tin fish'],
  'tin mal': ['mackerel', 'tuna', 'canned fish'],
  'biscut': ['biscuit', 'wafer', 'cookie', 'cracker'],
  'biscurt': ['biscuit', 'wafer', 'cookie', 'cracker'],
  'suger': ['sugar'],
  'seeni': ['sugar'],
  'hal': ['rice', 'samba', 'nadu', 'kakulu', 'basmati'],
  'haal': ['rice', 'samba', 'nadu', 'kakulu', 'basmati'],
  'parippu': ['dhal'],
  'pol thel': ['coconut cooking oil', 'coconut oil'],
  'cocount': ['coconut'],
  'thel': ['oil'],
  'lunu': ['salt'],
  'piti': ['flour', 'milk powder'],
  'kiri piti': ['milk powder'],
  'kiripiti': ['milk powder'],
  'bima': ['soda', 'cola', 'sprite', 'fanta', 'necto', 'ginger beer', 'nectar', 'drink'],
  'sooya': ['soya'],
  'sooyameat': ['soya meat', 'soyameat'],
  'shampu': ['shampoo'],
  'chocalate': ['chocolate', 'choco'],
  'choclate': ['chocolate', 'choco'],
  'yogurt': ['yoghurt'],
  'pampers': ['pampers', 'diaper', 'pants'],
  'maduru': ['mosquito', 'coil'],
  'bottel': ['bottle'],
  'water bottel': ['drinking water', 'mineral water', 'bottle'],
};

function normalizeCompact(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[\s\-_]+/g, '');
}

export function matchesSmartSearch(product, rawQuery) {
  const q = String(rawQuery || '').toLowerCase().trim();
  if (!q) return true;

  const haystack = `${product.name || ''} ${product.sinhalaName || ''} ${product.description || ''} ${product.unit || ''}`.toLowerCase();

  // 1. Direct substring match
  if (haystack.includes(q)) return true;

  // 2. Space-insensitive match (e.g. "tooth brush" matches "toothbrush", "soya meat" matches "soyameat")
  const compactQ = normalizeCompact(q);
  const compactHay = normalizeCompact(haystack);
  if (compactQ.length >= 3 && compactHay.includes(compactQ)) return true;

  // 3. Phonetic / Singlish synonym expansion
  for (const [key, targets] of Object.entries(SYNONYMS)) {
    if (q.includes(key) || compactQ.includes(normalizeCompact(key))) {
      if (targets.some((t) => haystack.includes(t) || compactHay.includes(normalizeCompact(t)))) {
        return true;
      }
    }
  }

  // 4. All tokens match anywhere in product text (handles reversed word order like "signal brush")
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    const tokenHits = tokens.every((tok) => {
      if (haystack.includes(tok) || compactHay.includes(tok)) return true;
      const mapped = SYNONYMS[tok];
      return mapped
        ? mapped.some((t) => haystack.includes(t) || compactHay.includes(normalizeCompact(t)))
        : false;
    });
    if (tokenHits) return true;
  }

  return false;
}
