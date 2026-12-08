const { Admin, Student, Teacher } = require("../models");
const { getSessionToken, readSession } = require("./session");

async function requireAuth(req, res, next) {
  const session = readSession(getSessionToken(req));
  if (!session) {
    res.status(401).json({ error: "Please log in to continue." });
    return;
  }

  const AccountModel = {
    student: Student,
    teacher: Teacher,
    admin: Admin,
  }[session.role];
  if (!AccountModel) {
    res.status(401).json({ error: "Please log in to continue." });
    return;
  }
  const account = await AccountModel.findById(session.id).select("-passwordHash").lean();
  if (!account) {
    res.status(401).json({ error: "This account is no longer available. Please log in again." });
    return;
  }

  req.account = { ...account, role: session.role };
  next();
}

function requireTeacher(req, res, next) {
  if (req.account?.role !== "teacher") {
    res.status(403).json({ error: "Only teacher accounts can manage university records." });
    return;
  }
  next();
}

function requireTeacherOrAdmin(req, res, next) {
  if (!["teacher", "admin"].includes(req.account?.role)) {
    res.status(403).json({ error: "Only teachers or administrators can manage these records." });
    return;
  }
  next();
}

function requireAdmin(req, res, next) {
  if (req.account?.role !== "admin") {
    res.status(403).json({ error: "Only administrators can perform this action." });
    return;
  }
  next();
}

module.exports = { requireAdmin, requireAuth, requireTeacher, requireTeacherOrAdmin };
