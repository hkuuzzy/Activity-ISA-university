function getPagination(query) {
  const parsedPage = Number.parseInt(query.page, 10);
  const parsedPageSize = Number.parseInt(query.pageSize, 10);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const pageSize = Number.isInteger(parsedPageSize)
    ? Math.max(1, Math.min(parsedPageSize, 100))
    : 20;
  return { page, pageSize, skip: (page - 1) * pageSize };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getSearch(query) {
  return typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
}

module.exports = { escapeRegex, getPagination, getSearch };
