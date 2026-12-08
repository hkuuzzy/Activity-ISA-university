const { Admin, Student, Teacher } = require("../models");
const { createAccount } = require("../auth/accounts");
const { verifyPassword } = require("../auth/password");
const { clearSessionCookie, setSessionCookie } = require("../auth/session");

function publicAccount(account, role) {
  const profile = account.toObject ? account.toObject() : account;
  delete profile.passwordHash;
  return { ...profile, role };
}

exports.register = async (req, res) => {
  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body
    : {};
  const { role } = body;
  if (!["student", "teacher"].includes(role)) {
    res.status(400).json({ error: "Choose whether this is a student or teacher account." });
    return;
  }
  const account = await createAccount(role, body);
  setSessionCookie(res, { id: account.id, role });
  res.status(201).json({ user: publicAccount(account, role) });
};

exports.login = async (req, res) => {
  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body
    : {};
  const identifier = typeof body.identifier === "string"
    ? body.identifier.trim()
    : typeof body.email === "string"
      ? body.email.trim()
      : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!identifier || !password) {
    res.status(400).json({ error: "Email or ID number and password are required." });
    return;
  }

  const isEmail = identifier.includes("@");
  const studentFilter = isEmail
    ? { email: identifier.toLowerCase() }
    : { studentNo: identifier };
  const teacherFilter = isEmail
    ? { email: identifier.toLowerCase() }
    : { teacherNo: identifier };
  const [student, teacher, admin] = await Promise.all([
    Student.findOne(studentFilter).select("+passwordHash"),
    Teacher.findOne(teacherFilter).select("+passwordHash"),
    isEmail ? Admin.findOne({ email: identifier.toLowerCase() }).select("+passwordHash") : null,
  ]);
  const matches = [];
  if (student && await verifyPassword(password, student.passwordHash)) {
    matches.push({ account: student, role: "student" });
  }
  if (teacher && await verifyPassword(password, teacher.passwordHash)) {
    matches.push({ account: teacher, role: "teacher" });
  }
  if (admin && await verifyPassword(password, admin.passwordHash)) {
    matches.push({ account: admin, role: "admin" });
  }
  if (matches.length !== 1) {
    res.status(401).json({ error: "Email/ID number or password is incorrect." });
    return;
  }

  const [{ account, role }] = matches;
  setSessionCookie(res, { id: account.id, role });
  res.json({ user: publicAccount(account, role) });
};

exports.me = (req, res) => {
  res.json({ user: req.account });
};

exports.logout = (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
};
