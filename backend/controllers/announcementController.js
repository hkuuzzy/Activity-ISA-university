const { Announcement, Department } = require("../models");
const { recordAudit } = require("../audit/record");

function isVisibleToUser(announcement, user) {
  return user.role === "admin" || !announcement.department || announcement.department === user.department;
}

function announcementData(announcement, user) {
  const data = announcement.toObject ? announcement.toObject() : announcement;
  const readBy = data.readBy || [];
  const readKey = `${user.role}:${user._id}`;
  delete data.readBy;
  return {
    ...data,
    isRead: readBy.includes(readKey),
    ...(user.role === "teacher" || user.role === "admin" ? { readCount: readBy.length } : {}),
  };
}

exports.getAnnouncements = async (req, res) => {
  const filter = req.account.role === "admin"
    ? {}
    : { $or: [{ department: null }, { department: req.account.department }] };
  const announcements = await Announcement.find(filter).sort({ createdAt: -1, _id: -1 }).lean();
  res.json(announcements.map((announcement) => announcementData(announcement, req.account)));
};

exports.createAnnouncement = async (req, res) => {
  const isAdmin = req.account.role === "admin";
  const department = isAdmin ? (req.body.department || null) : req.account.department;
  if (department && !await Department.exists({ name: department })) {
    res.status(400).json({ error: "Choose an existing department." });
    return;
  }
  const announcement = await Announcement.create({
    category: req.body.category,
    title: req.body.title,
    body: req.body.body,
    postedBy: req.account.name,
    postedAt: new Date().toISOString(),
    important: req.body.important === true,
    department,
  });
  await recordAudit(req.account, "created", "announcement", announcement.id, { department });
  res.status(201).json(announcementData(announcement, req.account));
};

exports.updateAnnouncement = async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.account.role === "teacher") filter.department = req.account.department;
  const updates = {
    category: req.body.category,
    title: req.body.title,
    body: req.body.body,
    important: req.body.important === true,
  };
  if (req.account.role === "admin") updates.department = req.body.department || null;
  if (updates.department && !await Department.exists({ name: updates.department })) {
    res.status(400).json({ error: "Choose an existing department." });
    return;
  }
  const announcement = await Announcement.findOneAndUpdate(filter, { ...updates, readBy: [] }, {
    new: true,
    runValidators: true,
  });
  if (!announcement) {
    res.status(404).json({ error: "Announcement not found." });
    return;
  }
  await recordAudit(req.account, "updated", "announcement", announcement.id, {
    department: announcement.department || null,
    fields: Object.keys(updates),
  });
  res.json(announcementData(announcement, req.account));
};

exports.deleteAnnouncement = async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.account.role === "teacher") filter.department = req.account.department;
  const announcement = await Announcement.findOneAndDelete(filter);
  if (!announcement) {
    res.status(404).json({ error: "Announcement not found." });
    return;
  }
  await recordAudit(req.account, "deleted", "announcement", announcement.id, {
    department: announcement.department || null,
  });
  res.status(204).end();
};

exports.markAsRead = async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement || !isVisibleToUser(announcement, req.account)) {
    res.status(404).json({ error: "Announcement not found." });
    return;
  }
  const readKey = `${req.account.role}:${req.account._id}`;
  const result = await Announcement.updateOne(
    { _id: announcement._id },
    { $addToSet: { readBy: readKey } },
  );
  if (result.modifiedCount > 0) {
    await recordAudit(req.account, "read", "announcement", announcement.id, {
      department: announcement.department || null,
    });
  }
  res.json({ isRead: true });
};
