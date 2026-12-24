/**
 * Pagination helpers: parse page/limit from query and build response meta.
 */
function getPagination(query = {}, defaults = {}) {
  const defaultLimit = defaults.limit || 20;
  const maxLimit = defaults.maxLimit || 50;
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

function buildMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

module.exports = { getPagination, buildMeta };
