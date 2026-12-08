const { createHmac, randomBytes, timingSafeEqual } = require("node:crypto");

const cookieName = "university_session";
const sessionDurationSeconds = 60 * 60 * 8;
const sessionSecret = process.env.SESSION_SECRET || randomBytes(32).toString("hex");

function sign(value) {
  return createHmac("sha256", sessionSecret).update(value).digest("base64url");
}

function createSession(account) {
  const payload = Buffer.from(
    JSON.stringify({
      id: account.id,
      role: account.role,
      expiresAt: Math.floor(Date.now() / 1000) + sessionDurationSeconds,
    }),
  ).toString("base64url");

  return `${payload}.${sign(payload)}`;
}

function readSession(token) {
  if (typeof token !== "string") return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expectedSignature = Buffer.from(sign(payload));
  const receivedSignature = Buffer.from(signature);
  if (
    expectedSignature.length !== receivedSignature.length ||
    !timingSafeEqual(expectedSignature, receivedSignature)
  ) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (
      typeof data.id !== "string" ||
      !["student", "teacher", "admin"].includes(data.role) ||
      !Number.isInteger(data.expiresAt) ||
      data.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function setSessionCookie(res, account) {
  res.cookie(cookieName, createSession(account), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: sessionDurationSeconds * 1000,
    path: "/",
  });
}

function clearSessionCookie(res) {
  res.clearCookie(cookieName, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

function getSessionToken(req) {
  const cookie = req.headers.cookie
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${cookieName}=`));
  return cookie?.slice(cookieName.length + 1);
}

module.exports = {
  clearSessionCookie,
  getSessionToken,
  readSession,
  setSessionCookie,
};
