const assert = require("node:assert/strict");
const test = require("node:test");
const { hashPassword, verifyPassword } = require("./password");
const { readSession, setSessionCookie } = require("./session");

test("passwords are stored as verifiable salted hashes", async () => {
  const hash = await hashPassword("correct horse battery staple");

  assert.notEqual(hash, "correct horse battery staple");
  assert.equal(await verifyPassword("correct horse battery staple", hash), true);
  assert.equal(await verifyPassword("incorrect password", hash), false);
});

test("session cookies are signed and reject modified tokens", () => {
  let token;
  let options;
  setSessionCookie(
    {
      cookie(_name, value, cookieOptions) {
        token = value;
        options = cookieOptions;
      },
    },
    { id: "student-id", role: "student" },
  );

  const session = readSession(token);
  assert.equal(session.id, "student-id");
  assert.equal(session.role, "student");
  assert.ok(session.expiresAt > Math.floor(Date.now() / 1000));
  assert.equal(options.httpOnly, true);
  assert.equal(options.sameSite, "lax");
  assert.equal(readSession(`${token}x`), null);
});

test("admin sessions are accepted by the signed-session reader", () => {
  let token;
  setSessionCookie(
    {
      cookie(_name, value) {
        token = value;
      },
    },
    { id: "admin-id", role: "admin" },
  );

  assert.equal(readSession(token)?.role, "admin");
});
