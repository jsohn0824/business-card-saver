/**
 * ocrParser.js
 * ──────────────────────────────────────────────────────────────────
 * Parses raw OCR text from a business card into structured fields.
 *
 * Strategy:
 * 1. Split raw text into lines and clean each line.
 * 2. Use regex patterns to extract high-confidence fields
 *    (email, phone, website, etc.).
 * 3. Use heuristics on remaining lines to identify name,
 *    job title, company, and address.
 *
 * Returns an object with these keys (all optional strings):
 *   name, position, affiliation, department, email, phone, website, address
 */

// ──────────────────────────────────────────────────────────────────
// PATTERNS
// ──────────────────────────────────────────────────────────────────

const PATTERNS = {
  email: /[\w.+\-]+@[\w\-]+\.[a-z]{2,}/i,
  phone: /(?:\+?\d[\d\s\-().]{6,}\d)/,
  url: /(?:https?:\/\/)?(?:www\.)?[\w\-]+\.(?:com|org|net|io|co|kr|jp|edu|gov|me|app|dev)(\/[\w\-._~:/?#[\]@!$&'()*+,;=%]*)?/i,
  zipCode: /\b\d{5}(?:-\d{4})?\b|\b\d{3}-\d{3,4}\b/,
  // Common Korean postal code format too
  addressKeywords: /\b(st|street|ave|avenue|blvd|road|rd|lane|ln|drive|dr|suite|ste|floor|fl|po box|p\.o\.box)\b/i,
  titleKeywords: /\b(ceo|cto|cfo|coo|vp|president|director|manager|engineer|developer|designer|analyst|consultant|officer|head|lead|principal|associate|senior|junior|intern|coordinator|specialist|advisor|founder|partner|executive|architect|scientist|researcher|professor|dr\.?|ph\.?d\.?)\b/i,
  companyKeywords: /\b(inc\.?|llc\.?|ltd\.?|corp\.?|co\.?|company|group|lab|labs|solutions|services|technologies|tech|systems|international|global|korea|japan|america|asia|ventures|studio|studios)\b/i,
  // Skip noise lines
  noise: /^[\s\W]+$|^(tel|fax|mobile|cell|ph|email|web|www|address)[\s:]+$/i,
};

// Job title fragments that strongly suggest a title line
const TITLE_FRAGMENTS = [
  'manager', 'director', 'officer', 'engineer', 'developer', 'designer',
  'analyst', 'consultant', 'coordinator', 'specialist', 'advisor', 'architect',
  'scientist', 'researcher', 'professor', 'associate', 'senior', 'junior',
  'president', 'founder', 'partner', 'executive', 'lead', 'head', 'principal',
  'intern', 'ceo', 'cto', 'cfo', 'coo', 'vp',
];

// ──────────────────────────────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────────────────────────────

function cleanLine(line) {
  return line.replace(/\s+/g, ' ').trim();
}

function isNoiseLine(line) {
  return !line || PATTERNS.noise.test(line) || line.length < 2;
}

function scoreAsName(line) {
  // A name is usually 2-4 words, Title Case, no digits, not too long
  const words = line.split(/\s+/);
  if (words.length < 1 || words.length > 5) return 0;
  if (/\d/.test(line)) return 0;
  if (line.length > 50) return 0;
  if (PATTERNS.titleKeywords.test(line)) return -5; // likely a title
  if (PATTERNS.companyKeywords.test(line)) return -5; // likely a company

  let score = 5;
  // Prefer Title Case
  const isTitleCase = words.every((w) => /^[A-ZÀ-ÖØ-ÝÄÖÜa-z]/.test(w));
  if (isTitleCase) score += 3;
  // Prefer 2 words (first + last name)
  if (words.length === 2) score += 4;
  if (words.length === 3) score += 2;
  // Penalise lines that look like company (all caps often)
  if (line === line.toUpperCase() && line.length > 10) score -= 3;

  return score;
}

function scoreAsTitle(line) {
  const lower = line.toLowerCase();
  let score = 0;
  if (PATTERNS.titleKeywords.test(line)) score += 8;
  if (TITLE_FRAGMENTS.some((t) => lower.includes(t))) score += 4;
  if (/\d/.test(line)) score -= 2; // titles rarely have digits
  if (line.length > 60) score -= 3;
  return score;
}

function scoreAsCompany(line) {
  let score = 0;
  if (PATTERNS.companyKeywords.test(line)) score += 8;
  if (line === line.toUpperCase() && line.replace(/\s/g, '').length > 3) score += 3; // all-caps logos
  if (line.length > 3 && line.length < 60) score += 1;
  if (/\d/.test(line)) score -= 1;
  return score;
}

// ──────────────────────────────────────────────────────────────────
// MAIN EXPORT
// ──────────────────────────────────────────────────────────────────

/**
 * Parse raw OCR text from a business card into structured fields.
 * @param {string} rawText - Combined OCR output from front + back
 * @returns {Object} Structured card info
 */
export function parseBusinessCardText(rawText) {
  if (!rawText || !rawText.trim()) return {};

  const result = {
    name:        '',
    position:    '',
    affiliation: '',
    department:  '',
    email:       '',
    phone:       '',
    website:     '',
    address:     '',
  };

  const lines = rawText
    .split('\n')
    .map(cleanLine)
    .filter((l) => !isNoiseLine(l));

  const remainingLines = [];

  // ── Pass 1: Extract definite fields via regex ──
  for (const line of lines) {
    const emailMatch = line.match(PATTERNS.email);
    if (emailMatch && !result.email) {
      result.email = emailMatch[0].toLowerCase();
      continue;
    }

    const phoneMatch = line.match(PATTERNS.phone);
    if (phoneMatch && !result.phone) {
      // Only accept if the matched part looks like a phone number
      const candidate = phoneMatch[0].replace(/\s+/g, ' ').trim();
      if (candidate.replace(/\D/g, '').length >= 7) {
        result.phone = candidate;
        continue;
      }
    }

    // URL — exclude email-like strings already captured
    const urlMatch = line.match(PATTERNS.url);
    if (urlMatch && !result.website && !line.includes('@')) {
      // Clean the URL
      let url = urlMatch[0].replace(/^https?:\/\//i, '').replace(/^www\./i, '');
      // Remove trailing punctuation
      url = url.replace(/[,;]+$/, '').trim();
      if (url.length > 4 && url.includes('.')) {
        result.website = url;
        continue;
      }
    }

    remainingLines.push(line);
  }

  // ── Pass 2: Score remaining lines for name / title / company / address ──
  const addressCandidates = [];

  for (const line of remainingLines) {
    // Address indicators
    if (
      PATTERNS.zipCode.test(line) ||
      PATTERNS.addressKeywords.test(line) ||
      /\d+\s+\w+/.test(line) // starts with number — likely an address
    ) {
      addressCandidates.push(line);
      continue;
    }

    const nameScore    = scoreAsName(line);
    const titleScore   = scoreAsTitle(line);
    const companyScore = scoreAsCompany(line);

    const maxScore = Math.max(nameScore, titleScore, companyScore);

    if (maxScore <= 0) {
      addressCandidates.push(line); // fallback: might be address
      continue;
    }

    if (nameScore >= titleScore && nameScore >= companyScore && !result.name) {
      if (nameScore >= 3) {
        result.name = line;
        continue;
      }
    }

    if (titleScore >= companyScore && titleScore >= nameScore && !result.position) {
      if (titleScore >= 3) {
        result.position = line;
        continue;
      }
    }

    if (companyScore >= titleScore && companyScore >= nameScore && !result.affiliation) {
      if (companyScore >= 3) {
        result.affiliation = line;
        continue;
      }
    }

    // If we already have name & affiliation, second "company-like" line might be department
    if (result.affiliation && companyScore >= 2 && !result.department) {
      result.department = line;
      continue;
    }

    addressCandidates.push(line);
  }

  // ── Pass 3: Compose address from candidates ──
  if (addressCandidates.length > 0) {
    result.address = addressCandidates.join(', ');
  }

  // ── Pass 4: Fallback — if name not found, take shortest line with ≥2 words ──
  if (!result.name) {
    const candidates = remainingLines.filter((l) => {
      const words = l.split(/\s+/);
      return words.length >= 2 && words.length <= 4 && !/\d/.test(l);
    });
    if (candidates.length > 0) {
      result.name = candidates[0];
    }
  }

  // ── Cleanup: trim all fields ──
  Object.keys(result).forEach((k) => {
    if (result[k]) result[k] = result[k].trim();
  });

  return result;
}
