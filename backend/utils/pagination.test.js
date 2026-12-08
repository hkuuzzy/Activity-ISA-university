const assert = require("node:assert/strict");
const test = require("node:test");
const { escapeRegex, getPagination, getSearch } = require("./pagination");

test("pagination uses safe defaults and caps page size", () => {
  assert.deepEqual(getPagination({}), { page: 1, pageSize: 20, skip: 0 });
  assert.deepEqual(getPagination({ page: "3", pageSize: "200" }), {
    page: 3,
    pageSize: 100,
    skip: 200,
  });
  assert.deepEqual(getPagination({ page: "-1", pageSize: "0" }), {
    page: 1,
    pageSize: 1,
    skip: 0,
  });
});

test("search input is escaped before it becomes a regular expression", () => {
  const search = new RegExp(escapeRegex("BSCS (A+)"), "i");

  assert.equal(search.test("BSCS (A+)"), true);
  assert.equal(search.test("BSCS AAA"), false);
});

test("search query is trimmed and capped", () => {
  assert.equal(getSearch({ q: "  sample  " }), "sample");
  assert.equal(getSearch({ q: "x".repeat(150) }).length, 100);
});
