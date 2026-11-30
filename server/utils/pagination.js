/**
 * Safe pagination parsing for public list endpoints.
 * Invalid, zero or negative values fall back to defaults instead of
 * producing NaN/negative offsets (which made Postgres throw -> HTTP 500).
 */
function parsePagination(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
    const rawPage = parseInt(query.page, 10);
    const rawLimit = parseInt(query.limit, 10);

    const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit > 0
        ? Math.min(rawLimit, maxLimit)
        : defaultLimit;

    return { page, limit, offset: (page - 1) * limit };
}

/**
 * Parse an optional non-negative integer filter (e.g. minSubs).
 * Returns null when the value is missing or not a valid number.
 */
function parseOptionalNonNegativeInt(value) {
    if (value === undefined || value === null || value === '') return null;
    const parsed = parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed < 0) return null;
    return parsed;
}

module.exports = {
    parsePagination,
    parseOptionalNonNegativeInt,
};
