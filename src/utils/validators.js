const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const REFERRAL_FIELDS = [
  { key: "name", type: "name", maxLength: 120 },
  { key: "email", type: "email", maxLength: 255 },
  { key: "refereeName", type: "name", maxLength: 120 },
  { key: "refereeEmail", type: "email", maxLength: 255 },
];

/**
 * Trim outer whitespace from string inputs.
 * @param {unknown} value
 * @returns {string}
 */
function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Normalize an email address by trimming whitespace and lowercasing.
 * @param {unknown} value
 * @returns {string}
 */
function normalizeEmail(value) {
  return normalizeText(value).toLowerCase();
}

/**
 * Validate standard email syntax.
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  return EMAIL_REGEX.test(email);
}

/**
 * Parse a positive integer identifier from route params.
 * @param {unknown} rawId
 * @returns {number | null}
 */
function parsePositiveId(rawId) {
  if (rawId === undefined || rawId === null) {
    return null;
  }
  const str = String(rawId).trim();
  if (!/^\d+$/.test(str)) {
    return null;
  }
  const parsed = Number.parseInt(str, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Validate and normalize referral fields for creation (partial=false) or updates (partial=true).
 * @param {Record<string, unknown>} payload
 * @param {{ partial?: boolean }} [options]
 * @returns {{ data: Record<string, string>, errors: string[] }}
 */
function validateReferralFields(payload, { partial = false } = {}) {
  const source = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {};
  const data = {};
  const errors = [];

  for (const field of REFERRAL_FIELDS) {
    const hasField = Object.prototype.hasOwnProperty.call(source, field.key) && source[field.key] !== undefined;
    if (!hasField) {
      if (!partial) {
        errors.push(`${field.key} is required`);
      }
      continue;
    }

    const raw = source[field.key];
    if (typeof raw !== "string") {
      errors.push(`${field.key} must be a string`);
      continue;
    }

    const normalized = field.type === "email" ? normalizeEmail(raw) : normalizeText(raw);
    if (!normalized) {
      errors.push(`${field.key} cannot be empty`);
      continue;
    }
    if (normalized.length > field.maxLength) {
      errors.push(`${field.key} must be at most ${field.maxLength} characters`);
      continue;
    }
    if (field.type === "email" && !isValidEmail(normalized)) {
      errors.push(`${field.key} must be a valid email address`);
      continue;
    }

    data[field.key] = normalized;
  }

  if (partial && errors.length === 0 && Object.keys(data).length === 0) {
    errors.push("At least one updatable field (name, email, refereeName, refereeEmail) is required");
  }

  if (data.email && data.refereeEmail && data.email === data.refereeEmail) {
    errors.push("Referrer email and referee email cannot be the same");
  }

  return { data, errors };
}

/**
 * Parse pagination and search parameters when explicitly supplied in query string.
 * @param {Record<string, unknown>} [query]
 */
function parseListQuery(query = {}) {
  const hasPagination = query.page !== undefined || query.limit !== undefined;
  const search = typeof query.search === "string" ? query.search.trim() : "";

  if (!hasPagination && !search) {
    return { paginated: false, search: "", page: 1, limit: null, offset: 0, error: null };
  }

  let page = 1;
  if (query.page !== undefined) {
    const parsedPage = parsePositiveId(query.page);
    if (!parsedPage) {
      return { paginated: true, error: "page must be a positive integer" };
    }
    page = parsedPage;
  }

  let limit = 20;
  if (query.limit !== undefined) {
    const parsedLimit = parsePositiveId(query.limit);
    if (!parsedLimit || parsedLimit > 100) {
      return { paginated: true, error: "limit must be an integer between 1 and 100" };
    }
    limit = parsedLimit;
  }

  return {
    paginated: true,
    search,
    page,
    limit,
    offset: (page - 1) * limit,
    error: null,
  };
}

module.exports = {
  normalizeText,
  normalizeEmail,
  isValidEmail,
  parsePositiveId,
  validateReferralFields,
  parseListQuery,
};
